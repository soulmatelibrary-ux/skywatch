// 관제문서 창 "변경 건" 보기 몸통: 왼쪽 칸(전환 + 거르기 + 대상 이력) | 목록 400 | 오른쪽 칸.
// 작업 024: [1년 보기](기본)면 ChangeSetYearMode 한 칸. 찾기(q)·[건 목록]은 지금 목록+상세 두 칸 그대로이고,
// 거기서 연 배포 묶음은 오른쪽 칸에 바로 그린다(보기 설정은 바꾸지 않음 — 리뷰 F3·F15).
import { useEffect, useState, type ReactNode } from 'react';
import type { UploadPreset } from '../../../hooks/useCommitteeUpload';
import type { ChangeSetWorkspace } from '../../../hooks/useChangeSetWorkspace';
import { useChangeSetSuggestions } from '../../../hooks/useChangeSetLookups';
import { useRecentTargets } from '../../../hooks/useRecentTargets';
import { useResizableWidth } from '../../../hooks/usePopupLayout';
import { setWindowTitle } from '../../../utils/popupGeometry';
import { ChangeSetFilters } from './ChangeSetFilters';
import { ChangeSetList } from './ChangeSetList';
import { ChangeSetDetail } from './ChangeSetDetail';
import { ChangeSetCreateForm } from './ChangeSetCreateForm';
import { ChangeSetPaneHeader } from './ChangeSetPaneHeader';
import { ChangeSetSearchResults } from './ChangeSetSearchResults';
import { ChangeSetYearMode } from './ChangeSetYearMode';
import { CommitteeUploadSheet } from './CommitteeUploadSheet';
import { DeploySetDetail } from './DeploySetDetail';
import { PaneMessage } from './PaneMessage';
import { TargetHistory } from './TargetHistory';
import { TargetLookup } from './TargetLookup';
import { VersionSummary } from './VersionSummary';

interface Props {
  ws: ChangeSetWorkspace;
  switcher: ReactNode;
  categoryName: (code: string | null) => string;
  onOpenDoc: (techDocId: number) => void;
}

const PANEL = 'flex flex-col bg-white dark:bg-slate-900 v2:bg-[var(--v2-panel)]';

export function ChangeSetsView({ ws, switcher, categoryName, onOpenDoc }: Props) {
  const { width, startDrag } = useResizableWidth('changeSetListWidth', 400, 280, 760);
  const suggestions = useChangeSetSuggestions();
  const recent = useRecentTargets();
  const { list, narrow, pane, creating } = ws;
  const q = list.q;
  /** at = 올리기 표를 띄운 칸(d묶음id / s건id) — 그 칸을 보고 있을 때만 표를 보인다 */
  const [upload, setUpload] = useState<{ files: File[]; preset: UploadPreset; at: string } | null>(null);
  const atPane = pane?.k === 'deploy' ? `d${pane.id}` : pane?.k === 'set' ? `s${pane.id}` : '';
  if (upload && (upload.at !== atPane || creating)) setUpload(null);   // 다른 칸으로 가면 올리기 표는 버린다(돌아와도 다시 뜨지 않게)
  /** 쓰던 검토 메모·작업 내용이 있으면 먼저 묻는다(올리기 표로 바뀌면 사라짐) */
  const startUpload = (files: File[], preset: UploadPreset) => { if (ws.leave()) setUpload({ files, preset, at: atPane }); };
  const uploadSheet = upload && upload.at === atPane && !creating
    ? <CommitteeUploadSheet files={upload.files} preset={upload.preset} onClose={() => setUpload(null)} onDone={() => setUpload(null)} />
    : null;
  const showRight = !!creating || !!pane;

  useEffect(() => {
    if (creating) setWindowTitle('새 변경 건 · 관제시스템 문서');
    else if (!pane) setWindowTitle('관제시스템 문서 · 변경 건');
  }, [creating, pane]);

  if (ws.group === 'year' && !q) return <ChangeSetYearMode ws={ws} switcher={switcher} categoryName={categoryName} onOpenDoc={onOpenDoc} />;

  const listBack = narrow ? { label: q ? '찾은 결과로' : '목록으로', onClick: ws.toList } : null;
  const back = ws.backLabel ? { label: ws.backLabel, onClick: ws.goBack } : listBack;
  const pushSet = (id: number) => ws.openSet(id, true);
  const pushTarget = (kind: string, name: string) => ws.openTarget(kind, name, true);

  let right: ReactNode;
  if (creating) {
    right = (
      <ChangeSetCreateForm key={`new-${creating.docIds.join('-') || 'blank'}`} docIds={creating.docIds} categoryName={categoryName}
        back={narrow ? { label: '그만두기', onClick: ws.toList } : null}
        onDirtyChange={ws.setDirty} onCancel={ws.cancelCreate} onCreated={ws.created} />
    );
  } else if (uploadSheet) {
    right = uploadSheet;
  } else if (pane?.k === 'set') {
    right = (
      <ChangeSetDetail key={pane.id} id={pane.id} back={back} setTitle q={q || undefined} onOpenDoc={onOpenDoc}
        onOpenSet={pushSet} onOpenTarget={pushTarget} onOpenVersion={v => ws.openVersion(v, true)}
        onOpenDeploy={id => ws.openDeploy(id, true)} onUpload={startUpload}
        onDeleted={ws.deleted} onMissing={ws.toList} onDirtyChange={ws.setDirty} />
    );
  } else if (pane?.k === 'target') {
    right = (
      <TargetHistory key={`${pane.kind}|${pane.name}`} kind={pane.kind} name={pane.name} back={back}
        onOpenSet={pushSet} onOpenDoc={onOpenDoc} onSeen={recent.remember} />
    );
  } else if (pane?.k === 'deploy') {
    right = <DeploySetDetail key={pane.id} id={pane.id} back={back} onOpenDoc={onOpenDoc} onOpenSet={pushSet}
      onUpload={startUpload} onDeleted={ws.deleted} />;
  } else if (pane?.k === 'version') {
    right = <VersionSummary key={pane.version} version={pane.version} back={back} onOpenSet={pushSet} onOpenTarget={pushTarget} />;
  } else {
    right = (
      <>
        <ChangeSetPaneHeader title="변경 건 상세" />
        <PaneMessage title="왼쪽 목록에서 변경 건을 선택하세요."
          text={'항로·지점·파라미터가 언제 바뀌었는지는 왼쪽 아래 "대상 이력"이나 상단 검색창에서 볼 수 있습니다.'} />
      </>
    );
  }

  const listCol = q ? (
    <ChangeSetSearchResults key={q} q={q} selectedId={ws.selectedId} onClear={() => ws.search('')}
      onOpenSet={id => ws.openSet(id)} onOpenTarget={(kind, name) => ws.openTarget(kind, name)} onOpenDoc={onOpenDoc}
      bundle={ws.bundle} onBundled={id => ws.openDeploy(id)} />
  ) : (
    <ChangeSetList list={list} group={ws.group} onGroup={ws.setGroup} selectedId={ws.selectedId}
      onOpen={id => ws.openSet(id)}
      onCreate={() => ws.startCreate([])} onGoDocs={() => ws.setView('docs')} bundle={ws.bundle} onBundled={id => ws.openDeploy(id)} />
  );

  return (
    <div className="sw-td-body flex min-h-0 flex-1">
      <aside className="sw-print-hide flex w-48 shrink-0 flex-col border-r border-slate-200/90 bg-slate-50/75 dark:border-slate-700/85 dark:bg-[#0f172a] v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
        {switcher}
        <ChangeSetFilters value={list.filters} onChange={list.setFilters} adaptVersions={suggestions.adapt_versions} sources={suggestions.sources}
          footer={<TargetLookup recent={recent.items} onOpen={(kind, name) => ws.openTarget(kind, name)} />} />
      </aside>
      {narrow ? (
        <section className={`min-w-0 flex-1 ${PANEL}`} aria-label={showRight ? '변경 건 상세' : '변경 건 목록'}>
          {showRight ? right : listCol}
        </section>
      ) : (
        <>
          <section style={{ width }} className={`shrink-0 ${PANEL}`} aria-label={q ? '찾은 결과' : '변경 건 목록'}>{listCol}</section>
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="목록 너비 조절"
            onMouseDown={startDrag}
            className="group relative z-10 -mx-[2px] w-[5px] shrink-0 cursor-col-resize select-none"
          >
            <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-slate-200/90 transition-all group-hover:w-[3px] group-hover:bg-blue-500 dark:bg-slate-700/85 dark:group-hover:bg-sky-400 v2:bg-[var(--v2-line)] v2:group-hover:bg-[var(--v2-accent)]" />
          </div>
          <main className={`min-w-0 flex-1 ${PANEL}`} aria-label="변경 건 상세">{right}</main>
        </>
      )}
    </div>
  );
}
