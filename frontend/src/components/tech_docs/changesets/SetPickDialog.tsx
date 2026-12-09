// 문서 상세 [기존 건에 연결] (2-1): 변경 건을 문서번호·제목으로 찾아 이 문서를 역할과 함께 연결.
import { useState } from 'react';
import type { DocRole } from '../../../types/changeSet';
import { DOC_ROLES, sourceOf } from '../../../constants/changeTargets';
import { searchSetCandidates, usePickerSearch } from '../../../hooks/useDocLinkedSets';
import { setLabel } from '../../../utils/changeSetFormat';
import { DialogShell } from './ChangeSetDialogs';
import { BTN, INPUT, MUTED, PRIMARY, STRONG } from './csStyles';

interface Props {
  docId: number;
  docTitle: string;
  excludeIds: number[];
  onClose: () => void;
  onLink: (setId: number, role: DocRole) => Promise<boolean>;
}

export function SetPickDialog({ docId, docTitle, excludeIds, onClose, onLink }: Props) {
  const [q, setQ] = useState('');
  const [role, setRole] = useState<DocRole>('원본');
  const [picked, setPicked] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const found = usePickerSearch(q, searchSetCandidates);
  const list = (found ?? []).filter(s => !excludeIds.includes(s.id));

  const link = async () => {
    if (picked == null) return;
    setBusy(true);
    const ok = await onLink(picked, role);
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <DialogShell title="기존 변경 건에 연결" onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose} className={BTN}>그만두기</button>
        <button type="button" disabled={picked == null || busy} onClick={() => void link()} className={PRIMARY}>이 건에 연결</button>
      </>}>
      <p className="mb-2.5">TD {docId} "{docTitle}" — 문서는 원래 분류에 그대로 남고 연결만 됩니다.</p>
      <div className="flex gap-2">
        <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="문서번호·제목으로 찾기" aria-label="변경 건 찾기" className={`${INPUT} min-w-0 flex-1`} />
        <select value={role} onChange={e => setRole(e.target.value as DocRole)} aria-label="역할" className={`${INPUT} w-[110px]`}>
          {DOC_ROLES.map(r => <option key={r}>{r}</option>)}
        </select>
      </div>
      <div role="radiogroup" aria-label="연결할 변경 건" className="mt-2 max-h-[260px] overflow-auto rounded-lg border border-slate-200 dark:border-slate-700 v2:border-[var(--v2-line)]">
        {found === null && <p className={`px-2.5 py-2 text-[13px] ${MUTED}`}>찾는 중…</p>}
        {found !== null && !list.length && <p className={`px-2.5 py-2 text-[13px] ${MUTED}`}>맞는 변경 건이 없습니다.</p>}
        {list.map(s => (
          <label key={s.id} className="flex items-start gap-2 border-b border-slate-100 px-2.5 py-1.5 text-[13px] last:border-b-0 dark:border-slate-700/60">
            <input type="radio" name="cs-set-pick" checked={picked === s.id} onChange={() => setPicked(s.id)} className="mt-1 accent-blue-600" />
            <span>
              <span className={STRONG}><b>{setLabel(s)}</b> {s.title}</span><br />
              <small className={`text-[12px] ${MUTED}`}>{[sourceOf(s.source).label, s.change_type, s.review_result].filter(Boolean).join(' ')}</small>
            </span>
          </label>
        ))}
      </div>
    </DialogShell>
  );
}
