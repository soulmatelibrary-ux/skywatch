// 묶음 자세히 [고치기] (작업 024 2-4): 같은 자리에서 머리 줄이 입력칸으로 — 적용일 · 종류 · PR 버전/장소 · 적응자료 버전 · 메모 · 취소. 대화상자 아님.
// 작업 036: 메모는 근무일지와 같은 편집기(글자 크기·색·굵게·형광펜·표·그림). 예전 일반 글 메모는 문단으로 바꿔 연다.
import { useId, useState } from 'react';
import type { Editor } from '@tiptap/core';
import type { DeployDetail, DeployKind, DeployOptions, DeploySetUpdateInput } from '../../../types/deploySet';
import { hasHtmlContent } from '../../../utils/changeSetFormat';
import { KIND_LONG } from '../../../utils/deployStatus';
import { memoHtml } from '../../../utils/memoHtml';
import { V2_EDIT_BOX } from '../../common/v2Styles';
import { CardEditor } from '../../logs/CardEditor';
import { CardToolbar } from '../../logs/CardToolbar';
import { BTN, INPUT, LABEL, PRIMARY, SEG_WRAP, SUB_BOX, TEXT, segBtn } from './csStyles';

interface Props {
  d: DeployDetail;
  options: DeployOptions | null;
  onCancel: () => void;
  onSave: (data: DeploySetUpdateInput) => Promise<boolean>;
}

export function DeploySetHeadEdit({ d, options, onCancel, onSave }: Props) {
  const id = useId();
  const [f, setF] = useState({
    applied_date: d.applied_date ?? '', kind: d.kind, pr_batch_id: d.pr_batch_id, place: d.place ?? '',
    adapt_version: d.adapt_version ?? '', memo: d.memo ?? '', cancelled: !!d.cancelled_at,
  });
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [pendingImages, setPendingImages] = useState(0);
  const set = (p: Partial<typeof f>) => setF(x => ({ ...x, ...p }));
  const save = async () => {
    setBusy(true);
    const ok = await onSave({
      applied_date: f.applied_date || null, kind: f.kind, pr_batch_id: f.kind === 'base' ? f.pr_batch_id : null,
      place: f.place.trim() || null, adapt_version: f.adapt_version.trim() || null, memo: hasHtmlContent(f.memo) ? f.memo : null,
      cancelled: f.cancelled, expected_updated_at: d.updated_at,
    });
    setBusy(false);
    if (ok) onCancel();
  };
  return (
    <div className={`grid grid-cols-[96px_1fr] items-center gap-x-3 gap-y-2 px-3.5 py-3 text-[13px] ${SUB_BOX}`}>
      <label htmlFor={`${id}-d`} className={LABEL}>적용일</label>
      <span><input id={`${id}-d`} type="date" value={f.applied_date} onChange={e => set({ applied_date: e.target.value })} className={`${INPUT} tabular-nums`} /></span>
      <span className={LABEL}>종류</span>
      <span role="group" aria-label="종류" className={SEG_WRAP}>
        {(['base', 'adapt', 'non_skyline'] as DeployKind[]).map(k => (
          <button key={k} type="button" aria-pressed={f.kind === k} onClick={() => set({ kind: k })} className={segBtn(f.kind === k)}>{KIND_LONG[k]}</button>
        ))}
      </span>
      {f.kind === 'base' && <>
        <label htmlFor={`${id}-b`} className={LABEL}>PR 버전</label>
        <span><select id={`${id}-b`} value={f.pr_batch_id ?? ''} onChange={e => set({ pr_batch_id: e.target.value ? Number(e.target.value) : null })} className={INPUT}>
          <option value="">PR 버전 고르기</option>
          {(options?.batches ?? []).map(b => <option key={b.id} value={b.id}>{b.sw_version}</option>)}
        </select></span>
      </>}
      <label htmlFor={`${id}-p`} className={LABEL}>장소</label>
      <span><input id={`${id}-p`} list={`${id}-pl`} value={f.place} onChange={e => set({ place: e.target.value })} placeholder="예: 인천ACC" className={`${INPUT} w-[180px]`} />
        <datalist id={`${id}-pl`}>{(options?.places ?? []).map(p => <option key={p} value={p} />)}</datalist></span>
      <label htmlFor={`${id}-v`} className={LABEL}>적응자료 버전</label>
      <span><input id={`${id}-v`} value={f.adapt_version} onChange={e => set({ adapt_version: e.target.value })} placeholder="예: ADP 26.1" className={`${INPUT} w-[180px]`} /></span>
      <span className={`${LABEL} self-start pt-2`}>메모</span>
      <div className={`min-w-0 rounded-xl border border-slate-300 bg-white p-2 dark:border-slate-600 dark:bg-slate-900 ${V2_EDIT_BOX}`}>
        <CardToolbar activeCardIdx={0} editor={editor} />
        <div className="mt-1.5 min-h-[90px]">
          <CardEditor initialContent={memoHtml(d.memo)} onUpdate={html => set({ memo: html })} onFocus={() => {}} onEditor={setEditor}
            onPendingImageCountChange={setPendingImages} />
        </div>
      </div>
      <span />
      <label className={`flex items-center gap-1.5 ${TEXT}`}>
        <input type="checkbox" checked={f.cancelled} onChange={e => set({ cancelled: e.target.checked })} className="h-4 w-4 accent-blue-600" /> 취소됨(배포하지 않음)
      </label>
      <span />
      <span className="flex gap-2">
        <button type="button" disabled={busy || pendingImages > 0 || (f.kind === 'base' && f.pr_batch_id == null)} onClick={() => void save()} className={PRIMARY}>
          {busy ? '저장 중…' : pendingImages > 0 ? '그림 넣는 중…' : '저장'}
        </button>
        <button type="button" onClick={onCancel} className={BTN}>그만두기</button>
      </span>
    </div>
  );
}
