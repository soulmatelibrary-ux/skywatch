// 1년 보기 줄 펼침 (작업 024 2-1): 근거 문서 카드(역할 + 제목, 누르면 문서) + [자세히] [반쪽 창]
import type { DeployRow } from '../../../types/deploySet';
import { noLabel } from '../../../utils/committeeNo';
import { MUTED, LINK } from './csStyles';

const ROLE_LABEL: Record<string, string> = { plan: '적용 계획', result: '적용 결과', confirm: '2주 확인', other: '기타' };

interface Props {
  row: DeployRow;
  onOpenDoc: (techDocId: number) => void;
  onDetail: () => void;
  onPopup?: () => void;
}

export function DocCard({ role, title, onClick }: { role: string; title: string | null; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className="flex w-full min-w-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left text-[12.5px] transition hover:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-sky-400 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:hover:border-[var(--v2-accent)]">
      <span className="shrink-0 text-[11.5px] font-bold text-blue-700 dark:text-sky-300 v2:text-[var(--v2-accent)]">{role}</span>
      <b className="min-w-0 flex-1 truncate font-semibold text-slate-900 dark:text-slate-100 v2:text-[var(--v2-text)]" title={title ?? ''}>{title || '제목 없음'}</b>
    </button>
  );
}

export function DeployRowDocs({ row, onOpenDoc, onDetail, onPopup }: Props) {
  const cards: { key: string; role: string; id: number; title: string | null }[] = [];
  for (const s of row.items) {
    for (const d of s.result_docs) cards.push({ key: `s${s.id}r${d.tech_doc_id}`, role: `심의 결과 ${noLabel(s.doc_no)}`.trim(), id: d.tech_doc_id, title: d.title });
    for (const d of s.request_docs) cards.push({ key: `s${s.id}q${d.tech_doc_id}`, role: `심의 요청 ${noLabel(s.doc_no)}`.trim(), id: d.tech_doc_id, title: d.title });
  }
  for (const d of row.docs) if (!d.doc_deleted) cards.push({ key: `d${d.tech_doc_id}${d.role}`, role: ROLE_LABEL[d.role] ?? d.role, id: d.tech_doc_id, title: d.title });
  return (
    <div className="border-b border-slate-200 bg-blue-50/85 py-2 pl-[104px] pr-4 dark:border-slate-700 dark:bg-sky-500/15 v2:bg-[var(--v2-sel)] v2:shadow-[inset_3px_0_0_var(--v2-accent)] @max-[900px]:pl-[88px] @max-[520px]:pl-4">
      {cards.length
        ? <div className="grid grid-cols-[repeat(auto-fill,minmax(min(250px,100%),1fr))] gap-1.5">{cards.map(c => <DocCard key={c.key} role={c.role} title={c.title} onClick={() => onOpenDoc(c.id)} />)}</div>
        : <p className={`text-[12.5px] ${MUTED}`}>근거 문서가 없습니다.</p>}
      <div className="mt-2 flex gap-3">
        <button type="button" onClick={onDetail} className={LINK}>자세히</button>
        {onPopup && <button type="button" onClick={onPopup} className={LINK}>반쪽 창</button>}
      </div>
    </div>
  );
}
