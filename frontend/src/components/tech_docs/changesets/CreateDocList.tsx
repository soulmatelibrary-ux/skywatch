// 새 변경 건 "연결할 문서 N" (작업 033 2-7): 줄마다 TD 번호·제목·분류·이미 묶인 건 칩·역할 고르기·[대표로]·[빼기].
// 대표 문서(제목·찾은 값·원본 본문 보기 기준)는 왼쪽 띠 + "대표" 배지. 문서는 연결만 하고 원래 분류에 그대로 둔다.
import type { DocRole } from '../../../types/changeSet';
import type { CreateDocs } from '../../../hooks/useCreateDocs';
import { DOC_ROLES } from '../../../constants/changeTargets';
import { openChangeSetPopup } from '../../../utils/openChangeSetPopup';
import { BOX, BTN_SM, INPUT_SM, MUTED, STRONG } from './csStyles';

interface Props {
  docs: CreateDocs;
  categoryName: (code: string | null) => string;
}

const REP_ROW = 'shadow-[inset_3px_0_0_#2563eb] dark:shadow-[inset_3px_0_0_#38bdf8] v2:shadow-[inset_3px_0_0_var(--v2-accent)]';
const CHIP = 'inline-flex h-[22px] max-w-[240px] items-center gap-1 rounded-md border border-slate-200/90 bg-slate-50 px-1.5 text-[11.5px] font-semibold text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-sky-400/50 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]';

export function CreateDocList({ docs, categoryName }: Props) {
  const rows = docs.rows ?? [];
  return (
    <section aria-label="연결할 문서" className={`${BOX} mb-3 overflow-hidden`}>
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/90 px-3.5 py-2 dark:border-slate-700/85 v2:border-[var(--v2-line-soft)]">
        <h3 className={`text-[13px] font-bold ${STRONG}`}>연결할 문서 <span className={`tabular-nums ${MUTED}`}>{rows.length}</span></h3>
        <span className={`ml-auto text-[12px] ${MUTED}`}>문서는 원래 분류에 그대로 남습니다</span>
      </div>
      {docs.same && (
        <div className="mx-3.5 my-2 flex flex-wrap items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[12.5px] text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200 v2:rounded-md">
          <span className="min-w-0 flex-1">이 문서들은 이미 {docs.same.label} 「{docs.same.title}」 건에 묶여 있습니다. 같은 건을 또 만드는 것이 아닌지 확인하세요.</span>
          <button type="button" onClick={() => openChangeSetPopup(docs.same?.id ?? 0)} className={BTN_SM}>그 건 열기</button>
        </div>
      )}
      <ul>
        {rows.map(r => {
          const isRep = r.id === docs.rep;
          return (
            <li key={r.id} className={`grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 border-b border-slate-100 px-3.5 py-2 last:border-b-0 dark:border-slate-800 v2:border-[var(--v2-line-soft)] @max-[519px]:grid-cols-1 ${isRep ? REP_ROW : ''}`}>
              {r.missing ? (
                <span className="text-[13px] font-semibold text-red-700 dark:text-red-300">TD {r.id} 문서를 찾지 못했습니다(지워졌을 수 있음).</span>
              ) : (
                <span className="min-w-0">
                  <span className="flex items-start gap-1.5">
                    {isRep && <span className="inline-flex h-[20px] shrink-0 items-center rounded-md bg-blue-50 px-1.5 text-[11.5px] font-bold text-blue-700 dark:bg-sky-500/15 dark:text-sky-300 v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]">대표</span>}
                    <span className={`shrink-0 pt-px text-[12px] font-bold tabular-nums ${MUTED}`}>TD {r.id}</span>
                    <span title={r.title ?? undefined} className={`line-clamp-2 text-[13px] font-semibold ${STRONG}`}>{r.title || '제목 없음'}</span>
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className={`text-[12px] ${MUTED}`}>{categoryName(r.category_code)}</span>
                    {r.linked.slice(0, 2).map(s => (
                      <button key={s.id} type="button" onClick={() => openChangeSetPopup(s.id)} title={`${s.label} ${s.title}`} className={CHIP}>
                        <span className="truncate">이미 묶인 건 {s.label} {s.title}</span>
                      </button>
                    ))}
                    {r.linked.length > 2 && <span className={`text-[11.5px] ${MUTED}`}>외 {r.linked.length - 2}건</span>}
                  </span>
                </span>
              )}
              <span className="flex flex-col items-end gap-1.5 @max-[519px]:flex-row @max-[519px]:items-center">
                {!r.missing && (
                  <select aria-label={`${r.title || `TD ${r.id}`} 역할`} value={r.role} onChange={e => docs.setRole(r.id, e.target.value as DocRole)} className={`${INPUT_SM} w-[112px]`}>
                    {DOC_ROLES.map(x => <option key={x} value={x}>{x}</option>)}
                  </select>
                )}
                <span className="flex gap-1.5">
                  {!isRep && !r.missing && <button type="button" onClick={() => docs.setRep(r.id)} className={BTN_SM}>대표로</button>}
                  <button type="button" onClick={() => docs.remove(r.id)} className={BTN_SM}>빼기</button>
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
