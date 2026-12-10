// 배포 묶음 자세히 (작업 024 2-4): 머리 [‹ 1년 보기] [반쪽 창][고치기][삭제] → 종류·이름·상태 → "YYYY-MM-DD (요일) 배포"
// → 진행 레일 + 세 칸(계획·결과·2주) → 심의 건 → 기록 한 줄. 관제문서 창·반쪽 창 공용. 확인창은 삭제 하나만(결정 7).
import { useEffect, useState } from 'react';
import { useDeployActions } from '../../../hooks/useDeployActions';
import { useDeployOptions, useDeploySetDetail } from '../../../hooks/useDeployQueries';
import { useFileDrop } from '../../../hooks/useFileDrop';
import { useUndoNotice } from '../../../hooks/useUndoNotice';
import type { UploadPreset } from '../../../hooks/useCommitteeUpload';
import type { DeployDocRole, UploadKind } from '../../../types/deploySet';
import { hasHtmlContent } from '../../../utils/changeSetFormat';
import { addDays, md, weekday } from '../../../utils/deployStatus';
import { memoHtml } from '../../../utils/memoHtml';
import { RichContentView } from '../../common/RichContentView';
import { targetOf, type DatePick } from '../../../utils/deployPick';
import { openDeploySetPopup, openPrBatch } from '../../../utils/openChangeSetPopup';
import { setWindowTitle } from '../../../utils/popupGeometry';
import { ChangeSetPaneHeader } from './ChangeSetPaneHeader';
import { DialogShell } from './ChangeSetDialogs';
import { DeployDocSlot } from './DeployDocSlot';
import { DeployKindChip, DeployStatusBadge } from './DeployChips';
import { VersionChip } from './ChangeSetChips';
import { DeployRail } from './DeployRail';
import { DeploySetHeadEdit } from './DeploySetHeadEdit';
import { DeploySetItems } from './DeploySetItems';
import { PaneMessage } from './PaneMessage';
import { StageSection } from './StageSection';
import { UndoToast } from './UndoToast';
import { BOX, BTN, BTN_SM, DANGER_SM, LINK, MUTED, NOTE_VIEW, STRONG, TEXT } from './csStyles';

interface Props {
  id: number;
  back: { label: string; onClick: () => void } | null;
  popup?: boolean;
  onOpenDoc: (techDocId: number) => void;
  onOpenSet: (id: number) => void;
  onUpload: (files: File[], preset: UploadPreset) => void;
  /** [＋ 담기] → 1년 보기 "배포일 없음"을 이 묶음이 배포일로 정해진 채 */
  onAddSets?: (deployId: number) => void;
  onDeleted: () => void;
}

const ROLE_KIND: Record<DeployDocRole, UploadKind> = { plan: 'plan', result: 'applied', confirm: 'confirm', other: 'applied' };

export function DeploySetDetail({ id, back, popup, onOpenDoc, onOpenSet, onUpload, onAddSets, onDeleted }: Props) {
  const { data: d, status, reload } = useDeploySetDetail(id);
  const { data: options } = useDeployOptions();
  const undo = useUndoNotice();
  const act = useDeployActions(undo);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const label = d ? [d.applied_date ? md(d.applied_date) : '미정', d.name].filter(Boolean).join(' ') : '';
  const upload = (files: File[], kind?: UploadKind) => onUpload(files, { deploySetId: id, kind, label: `${label} 묶음에 붙임` });
  const drop = useFileDrop(files => upload(files));
  useEffect(() => { if (popup && d) setWindowTitle(`${d.applied_date ?? '배포일 미정'} ${d.name} 배포`.replace(/\s+/g, ' ')); }, [popup, d]);

  let body;
  if (status === 'missing') body = <PaneMessage title="찾을 수 없습니다. 지워졌을 수 있습니다." action={back ? { label: back.label, onClick: back.onClick } : undefined} />;
  else if (status === 'error' && !d) body = <PaneMessage error title="불러오지 못했습니다." text="서버 연결을 확인하세요. 문서 보기는 그대로 됩니다." action={{ label: '다시 불러오기', onClick: reload }} />;
  else if (!d) body = <PaneMessage title="불러오는 중…" />;
  else {
    const docs = (role: DeployDocRole) => d.docs.filter(x => x.role === role);
    const slot = (role: DeployDocRole) => ({
      docs: docs(role), onOpenDoc, onUnlink: (doc: number) => void act.unlinkDoc(id, doc), onFiles: (f: File[]) => upload(f, ROLE_KIND[role]),
    });
    const move = async (s: { id: number }, pick: DatePick) => {
      const t = targetOf([pick]);
      const to = t.ids[0] ?? (t.creates[0] ? (await act.create(t.creates[0]))?.id : undefined);
      return !!to && !!(await act.moveItem(id, s.id, to));
    };
    const log = [`${d.created_at.slice(5, 10)} ${d.created_by_name ?? ''} 만듦`,
      d.applied_mark_at && `${d.applied_mark_at.slice(5, 10)} ${d.applied_mark_name ?? ''} 결과 문서 없이 완료`,
      d.confirmed_mark_at && `${d.confirmed_mark_at.slice(5, 10)} ${d.confirmed_mark_name ?? ''} 2주 확인 문서 없이 완료`,
      d.cancelled_at && `${d.cancelled_at.slice(5, 10)} ${d.cancelled_by_name ?? ''} 취소`].filter(Boolean).join(' · ');
    body = (
      <div {...drop.props} className={`@container min-h-0 flex-1 overflow-y-auto px-5 pb-10 pt-3.5 text-[14px] ${drop.over ? 'outline-2 -outline-offset-4 outline-dashed outline-blue-600 dark:outline-sky-400' : ''}`}>
        {editing ? <DeploySetHeadEdit d={d} options={options} onCancel={() => setEditing(false)} onSave={async x => !!(await act.update(id, x, () => setEditing(false)))} /> : <>
          <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-semibold ${MUTED}`}>
            <DeployKindChip kind={d.kind} long />
            {d.name && <span className={TEXT}>{d.name}</span>}
            {d.adapt_version && d.adapt_version !== d.name && <VersionChip version={d.adapt_version} />}
            <DeployStatusBadge s={d} />
            {d.kind === 'base' && d.pr_batch_id != null && <button type="button" onClick={() => openPrBatch(d.pr_batch_id ?? 0)} className={LINK}>PR 버전 검증</button>}
          </div>
          <h2 className={`my-1 text-[21px] font-bold leading-snug tabular-nums ${STRONG}`}>{d.applied_date ? `${d.applied_date} (${weekday(d.applied_date)}) 배포` : '배포일 미정'}</h2>
          {hasHtmlContent(d.memo) && <RichContentView content={memoHtml(d.memo)} className={`mt-1 ${NOTE_VIEW}`} />}
        </>}
        <div className={`mt-3 px-4 pb-3 pt-3.5 ${BOX}`}>
          <DeployRail d={d} />
          <div className="mt-2.5 grid grid-cols-3 gap-2.5 @max-[640px]:grid-cols-1">
            <DeployDocSlot title="계획" {...slot('plan')} />
            <DeployDocSlot title="결과" sub={md(d.applied_date)} {...slot('result')}
              mark={d.applied_mark_at ? { at: d.applied_mark_at, name: d.applied_mark_name ?? null } : null}
              onMark={() => void act.mark(id, 'applied')} onUnmark={() => void act.mark(id, 'applied', false)} />
            <DeployDocSlot title="2주 확인" sub={d.kind === 'non_skyline' || !d.applied_date ? undefined : md(addDays(d.applied_date, 14))} {...slot('confirm')}
              na={d.kind === 'non_skyline'} mark={d.confirmed_mark_at ? { at: d.confirmed_mark_at, name: d.confirmed_mark_name ?? null } : null}
              onMark={() => void act.mark(id, 'confirmed')} onUnmark={() => void act.mark(id, 'confirmed', false)} />
          </div>
        </div>
        <StageSection title={`심의 건 ${d.items.length}`} actions={onAddSets && <button type="button" onClick={() => onAddSets(id)} className={BTN_SM}>＋ 담기</button>}>
          <DeploySetItems deployId={id} items={d.items} options={options} onOpenSet={onOpenSet} onOpenDoc={onOpenDoc}
            onRemove={s => void act.removeItem(id, s.id, s.doc_no)} onMove={move} />
        </StageSection>
        <p className={`mt-3.5 text-[12px] tabular-nums ${MUTED}`}>{log}</p>
      </div>
    );
  }

  return (
    <>
      <ChangeSetPaneHeader back={back} title="배포 묶음">
        {d && !popup && <button type="button" onClick={() => openDeploySetPopup(id)} className={BTN_SM}>반쪽 창</button>}
        {d && <button type="button" aria-pressed={editing} onClick={() => setEditing(v => !v)} className={BTN_SM}>고치기</button>}
        {d && <button type="button" onClick={() => setDeleting(true)} className={DANGER_SM}>삭제</button>}
      </ChangeSetPaneHeader>
      {body}
      {deleting && (
        <DialogShell title="배포 묶음 삭제" onClose={() => { if (!busy) setDeleting(false); }} footer={<>
          <button type="button" onClick={() => setDeleting(false)} className={BTN}>그만두기</button>
          <button type="button" disabled={busy}
            onClick={async () => { setBusy(true); const ok = await act.remove(id); setBusy(false); if (ok) { setDeleting(false); onDeleted(); } }}
            className="inline-flex h-[32px] items-center rounded-lg bg-red-700 px-3.5 text-[12.5px] font-semibold text-white hover:bg-red-800 disabled:opacity-50 v2:rounded-md">{busy ? '지우는 중…' : '묶음 삭제'}</button>
        </>}>
          <p className={`text-[13.5px] ${TEXT}`}>배포 묶음을 지웁니다. 심의 건과 문서는 남고, 건은 "배포일 없음"으로 돌아갑니다.</p>
        </DialogShell>
      )}
      <UndoToast api={undo} />
    </>
  );
}
