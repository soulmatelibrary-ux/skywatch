// [문서 연결] (2-3): 관제시스템 문서를 제목·본문·TD 번호로 찾아 역할과 함께 연결. 문서는 복사되지 않는다.
import { useState } from 'react';
import type { DocRole } from '../../../types/changeSet';
import { DOC_ROLES } from '../../../constants/changeTargets';
import { searchDocCandidates, usePickerSearch, useTechDocCategoryNames } from '../../../hooks/useDocLinkedSets';
import { dshort, setLabel } from '../../../utils/changeSetFormat';
import { DialogShell } from './ChangeSetDialogs';
import { BTN, INPUT, MUTED, PRIMARY, STRONG } from './csStyles';

interface Props {
  defaultRole: DocRole;
  excludeIds: number[];
  onClose: () => void;
  onLink: (techDocId: number, role: DocRole) => Promise<boolean>;
}

export function DocLinkDialog({ defaultRole, excludeIds, onClose, onLink }: Props) {
  const [q, setQ] = useState('');
  const [role, setRole] = useState<DocRole>(defaultRole);
  const [picked, setPicked] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const found = usePickerSearch(q, text => searchDocCandidates(text, setLabel));
  const categoryName = useTechDocCategoryNames();
  const list = (found ?? []).filter(d => !excludeIds.includes(d.id));

  const link = async () => {
    if (picked == null) return;
    setBusy(true);
    const ok = await onLink(picked, role);
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <DialogShell title="문서 연결" onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose} className={BTN}>그만두기</button>
        <button type="button" disabled={picked == null || busy} onClick={() => void link()} className={PRIMARY}>문서 연결</button>
      </>}>
      <p className="mb-2.5">관제시스템 문서에서 고르세요. 문서는 복사되지 않고 연결만 됩니다.</p>
      <div className="flex gap-2">
        <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="제목·본문·TD 번호로 찾기" aria-label="연결할 문서 찾기" className={`${INPUT} min-w-0 flex-1`} />
        <select value={role} onChange={e => setRole(e.target.value as DocRole)} aria-label="역할" className={`${INPUT} w-[110px]`}>
          {DOC_ROLES.map(r => <option key={r}>{r}</option>)}
        </select>
      </div>
      <div role="radiogroup" aria-label="연결할 문서" className="mt-2 max-h-[260px] overflow-auto rounded-lg border border-slate-200 dark:border-slate-700 v2:border-[var(--v2-line)]">
        {found === null && <p className={`px-2.5 py-2 text-[13px] ${MUTED}`}>찾는 중…</p>}
        {found !== null && !list.length && <p className={`px-2.5 py-2 text-[13px] ${MUTED}`}>맞는 문서가 없습니다.</p>}
        {list.map(d => (
          <label key={d.id} className="flex items-start gap-2 border-b border-slate-100 px-2.5 py-1.5 text-[13px] last:border-b-0 dark:border-slate-700/60">
            <input type="radio" name="cs-doc-pick" checked={picked === d.id} onChange={() => setPicked(d.id)} className="mt-1 accent-blue-600" />
            <span>
              <span className={STRONG}>TD {d.id} {d.title || '(제목 없음)'}</span><br />
              <small className={`text-[12px] ${MUTED}`}>
                {categoryName(d.category_code)}{d.record_date ? ` · ${dshort(d.record_date)}` : ''}
                {d.linkedTo.length > 0 && ` · 이미 ${d.linkedTo.join(', ')}에 묶임`}
              </small>
            </span>
          </label>
        ))}
      </div>
    </DialogShell>
  );
}
