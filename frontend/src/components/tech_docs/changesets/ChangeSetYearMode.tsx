// 변경 건 보기 "1년 보기" 몸통 (작업 024): 왼쪽 192(전환 + 거르기 셋 + 대상 이력) | 1년 보기 | 오른쪽 칸(올리기·묶음·심의 건·대상 이력·버전).
// 넓은 창은 1년 보기를 둔 채 오른쪽에 자세히(줄 한 번 누르기, Esc·닫기로 닫음), 960 이하는 한 칸씩 바뀐다(작업 032).
import { useRef, useState, type ReactNode } from 'react';
import type { ChangeSetWorkspace } from '../../../hooks/useChangeSetWorkspace';
import type { UploadPreset } from '../../../hooks/useCommitteeUpload';
import { useUIStore } from '../../../store/uiStore';
import { useDeployYear } from '../../../hooks/useDeployQueries';
import { useRecentTargets } from '../../../hooks/useRecentTargets';
import { useYearRowSelect } from '../../../hooks/useYearRowSelect';
import { NO_YEAR_FILTERS } from '../../../utils/deployStatus';
import { pendingVisible } from '../../../utils/deployPick';
import { pickFiles } from '../../../utils/pickFiles';
import { BundleBar } from './BundleBar';
import { ChangeSetCreateForm } from './ChangeSetCreateForm';
import { ChangeSetDetail } from './ChangeSetDetail';
import { CommitteeUploadSheet } from './CommitteeUploadSheet';
import { DeploySetDetail } from './DeploySetDetail';
import { DetailNav } from './DetailNav';
import { DeployYearFilters } from './DeployYearFilters';
import { DeployYearView } from './DeployYearView';
import type { MissingTarget } from './DeployYearRow';
import { PendingSets } from './PendingSets';
import { CLOSE_LABEL } from './csStyles';
import { TargetHistory } from './TargetHistory';
import { TargetLookup } from './TargetLookup';
import { VersionSummary } from './VersionSummary';

interface Props {
  ws: ChangeSetWorkspace;
  switcher: ReactNode;
  categoryName: (code: string | null) => string;
  onOpenDoc: (techDocId: number) => void;
}

const MISSING_LABEL = { request: '심의 요청', result: '심의 결과', plan: '적용 계획', applied: '적용 결과', confirm: '2주 확인' } as const;

export function ChangeSetYearMode({ ws, switcher, categoryName, onOpenDoc }: Props) {
  const { year, setYear, yearFilters: filters, setYearFilters: setFilters, yearOpenKey: openKey, setYearOpenKey: setOpenKey } = ws;
  const [upload, setUpload] = useState<{ files: File[]; preset?: UploadPreset } | null>(null);
  const [pendingOpen, setPendingOpen] = useState(true);   // "배포일 없음"은 처음부터 펼쳐 둔다(사용자 요청)
  const recent = useRecentTargets();
  const yearQ = useDeployYear(year, true);   // 자세히를 보는 동안에도 읽어 둔다([＋ 담기] 대상 확인)
  const [years, setYears] = useState<number[]>([]);   // 연도를 바꾸는 동안 고르기 목록 유지(리뷰 F17)
  if (yearQ.data && yearQ.data.years.join() !== years.join()) setYears(yearQ.data.years);
  const addToast = useUIStore(s => s.addToast);
  const pushSet = (id: number) => ws.openSet(id, true);
  const back = { label: ws.backLabel ?? (ws.yearNarrow ? '1년 보기' : CLOSE_LABEL), onClick: ws.backLabel ? ws.goBack : ws.toList };   // 넓은 창은 닫기
  const detailRef = useRef<HTMLElement>(null);
  const sel = useYearRowSelect(ws, yearQ.data, !!upload, !upload && (!!ws.pane || !!ws.creating), detailRef);
  /** 쓰던 메모·작업 내용·새 건이 있으면 먼저 묻는다(올리기 표로 바뀌면 사라짐, 작업 036 리뷰) */
  const startUpload = (files: File[], preset?: UploadPreset) => { if (ws.leave()) setUpload({ files, preset }); };

  const onMissing = async (t: MissingTarget) => {
    const files = await pickFiles();
    if (!files.length) return;
    startUpload(files, 'deploySetId' in t
      ? { deploySetId: t.deploySetId, kind: t.kind, label: `${MISSING_LABEL[t.kind]} 문서 — 이 배포 묶음에 붙임` }
      : { changeSetId: t.changeSetId, kind: t.kind, label: `${MISSING_LABEL[t.kind]} 문서 — 이 심의 건에 붙임` });
  };
  /** 묶기 막대 성공(작업 033): 그 묶음을 오른쪽 자세히로(960 이하는 한 칸 자세히) */
  const bundled = (id: number) => { setOpenKey(`d${id}`); ws.openDeploy(id); };

  /** [＋ 담기]: 배포일 없는 건이 없으면 짧게 알리고 그대로(리뷰 F15), 있으면 막대 배포일을 그 묶음으로 미리 고르고 "배포일 없음"을 펼침 */
  const addSets = (id: number) => {
    const d = yearQ.data;
    if (d && d.year === new Date().getFullYear() && !d.pending.length) { addToast('배포일 없는 건이 없습니다.', 'info'); return; }
    setYear(null);
    ws.bundle.setPick({ mode: 'existing', id });
    setPendingOpen(true);
    ws.toList();
  };
  // 접어도 같은 칸 안 건은 "목록 밖"으로 세지 않는다(033 리뷰)
  const shownIds = yearQ.data ? pendingVisible(yearQ.data.pending, ws.bundle.source).map(s => s.id) : [];
  const bar = ws.bundle.size > 0 && <BundleBar bundle={ws.bundle} visibleIds={shownIds} onDone={bundled} />;
  /** 2주 지남 거르기: 지난 묶음이 지금 연도에 없으면 가장 최근 지난 연도로(리뷰 F4) */
  const lateFilter = (lateYears: number[]) => {
    setFilters({ ...NO_YEAR_FILTERS, late: true });
    if (lateYears.length && !lateYears.includes(yearQ.data?.year ?? 0)) setYear(Math.max(...lateYears));
  };

  const listView = (
    <DeployYearView data={yearQ.data} status={yearQ.status} reload={yearQ.reload} onYear={setYear} year={year} years={years}
      filters={filters} onClearFilters={() => setFilters(NO_YEAR_FILTERS)} onLateFilter={lateFilter}
      openKey={openKey} onRow={sel.onRow} isSelected={sel.isSelected} onGroupList={() => ws.setGroup('set')}
      onFiles={files => startUpload(files)} onOpenDoc={onOpenDoc} onOpenDeploy={id => ws.openDeploy(id)} onOpenSet={id => ws.openSet(id)}
      onMissing={t => void onMissing(t)}
      pending={yearQ.data && (yearQ.data.pending.length > 0) && (
        <PendingSets items={yearQ.data.pending} open={pendingOpen} onOpenChange={setPendingOpen}
          bundle={ws.bundle} selectedId={ws.pane?.k === 'set' ? ws.pane.id : null}
          onOpenSet={id => ws.openSet(id)} onOpenDoc={onOpenDoc} onMissing={t => void onMissing(t)} />
      )} />
  );

  let detailPane: ReactNode = null;
  if (upload) {
    detailPane = <CommitteeUploadSheet key={upload.files.map(f => f.name).join('|')} files={upload.files} preset={upload.preset}
      onClose={() => setUpload(null)}
      onDone={ids => {
        setUpload(null);
        if (upload.preset || !ids[0]) return;
        setOpenKey(`d${ids[0]}`);
        if (!ws.yearNarrow) ws.openDeploy(ids[0]);   // 두 칸이면 올린 묶음을 오른쪽에 바로
      }} />;
  } else if (ws.creating) {
    detailPane = <ChangeSetCreateForm key={`new-${ws.creating.docIds.join('-') || 'blank'}`} docIds={ws.creating.docIds} categoryName={categoryName}
      back={{ label: ws.yearNarrow ? '그만두기' : CLOSE_LABEL, onClick: ws.toList }} onDirtyChange={ws.setDirty} onCancel={ws.cancelCreate} onCreated={ws.created} />;
  } else if (ws.pane?.k === 'deploy') {
    detailPane = <DeploySetDetail key={ws.pane.id} id={ws.pane.id} back={back} onOpenDoc={onOpenDoc} onOpenSet={pushSet} onUpload={startUpload}
      onAddSets={addSets}
      onDeleted={ws.toList} />;
  } else if (ws.pane?.k === 'set') {
    detailPane = <ChangeSetDetail key={ws.pane.id} id={ws.pane.id} back={back} setTitle q={ws.list.q || undefined} onOpenDoc={onOpenDoc}
      onOpenSet={pushSet} onOpenTarget={(k, n) => ws.openTarget(k, n, true)} onOpenVersion={v => ws.openVersion(v, true)}
      onOpenDeploy={id => ws.openDeploy(id, true)} onUpload={startUpload}
      onDeleted={ws.toList} onMissing={ws.toList} onDirtyChange={ws.setDirty} />;
  } else if (ws.pane?.k === 'target') {
    detailPane = <TargetHistory key={`${ws.pane.kind}|${ws.pane.name}`} kind={ws.pane.kind} name={ws.pane.name} back={back}
      onOpenSet={pushSet} onOpenDoc={onOpenDoc} onSeen={recent.remember} />;
  } else if (ws.pane?.k === 'version') {
    detailPane = <VersionSummary key={ws.pane.version} version={ws.pane.version} back={back} onOpenSet={pushSet} onOpenTarget={(k, n) => ws.openTarget(k, n, true)} />;
  }
  const detail = detailPane && <>{sel.nav && !upload && !ws.creating && <DetailNav nav={sel.nav} />}{detailPane}</>;

  return (
    <div className="sw-td-body flex min-h-0 flex-1">
      <aside className="sw-print-hide flex w-48 shrink-0 flex-col border-r border-slate-200/90 bg-slate-50/75 dark:border-slate-700/85 dark:bg-[#0f172a] v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
        {switcher}
        <DeployYearFilters value={filters} onChange={setFilters}
          footer={<TargetLookup recent={recent.items} onOpen={(kind, name) => ws.openTarget(kind, name)} />} />
      </aside>
      {ws.yearNarrow ? (
        <main className="@container flex min-w-0 flex-1 flex-col bg-white dark:bg-slate-900 v2:bg-[var(--v2-panel)]" aria-label="배포 1년 보기">
          {detail || <>{listView}{bar}</>}
        </main>
      ) : (
        <div className="flex min-w-0 flex-1 overflow-hidden">
          <section className={`@container flex min-w-0 flex-1 flex-col bg-white dark:bg-slate-900 v2:bg-[var(--v2-panel)] ${detailPane ? 'border-r border-slate-200/90 dark:border-slate-700/85 v2:border-[var(--v2-line)]' : ''}`} aria-label="배포 1년 보기">
            {listView}{bar}
          </section>
          {detailPane && (
            <main ref={detailRef} className="@container flex w-[50%] min-w-[440px] max-w-[760px] shrink-0 flex-col bg-white dark:bg-slate-900 v2:bg-[var(--v2-panel)]" aria-label="선택 항목 상세">
              {detail}
            </main>
          )}
        </div>
      )}
    </div>
  );
}
