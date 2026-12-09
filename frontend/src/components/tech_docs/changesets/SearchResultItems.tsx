// 찾은 결과 한 줄: 대상 / 문서 본문
import type { DocSearchItem, RowAction, TargetSearchItem } from '../../../types/changeSet';
import { dshort, setLabel } from '../../../utils/changeSetFormat';
import { KindChip } from './ChangeSetChips';
import { HighlightText } from './HighlightText';
import { LINK, MUTED, PRIMARY_SM, STRONG } from './csStyles';

const STATE_WORD: Record<RowAction, string> = { add: '추가됨', change: '변경됨', delete: '삭제됨' };
const ROW = 'border-b border-slate-100 px-3.5 py-2.5 transition hover:bg-slate-50/80 dark:border-slate-800/90 dark:hover:bg-slate-800/50 v2:border-[var(--v2-line-soft)]';
const ACTS = 'mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1';

interface TargetProps {
  item: TargetSearchItem;
  q: string;
  onOpenTarget: (kind: string, name: string) => void;
  onOpenSet: (id: number) => void;
}

export function TargetResult({ item: t, q, onOpenTarget, onOpenSet }: TargetProps) {
  const label = setLabel(t.last_set);
  const showValue = t.last_action !== 'delete' && t.last_val_after != null;
  return (
    <div className={ROW}>
      <div className="flex flex-wrap items-center gap-1.5">
        {t.exact && (
          <span className="rounded-md border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:border-sky-400/35 dark:bg-sky-500/15 dark:text-sky-300 v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]">
            이름 일치
          </span>
        )}
        <KindChip text={t.target_kind} />
        <span className={`text-[13.5px] font-semibold ${STRONG}`}><HighlightText text={t.target_name} q={q} /></span>
        {t.system && <span className={`text-[12px] font-semibold ${MUTED}`}>{t.system}</span>}
      </div>
      <div className={`mt-1 text-[12px] leading-[1.5] ${MUTED}`}>
        {t.count}번 기록 · {showValue
          ? <>마지막 기록값 <b className={STRONG}>{t.last_val_after} {t.unit ?? ''}</b></>
          : <>마지막 {STATE_WORD[t.last_action]}</>} ({dshort(t.last_date)}, {label})
      </div>
      <div className={ACTS}>
        <button type="button" onClick={() => onOpenTarget(t.target_kind, t.target_name)} className={PRIMARY_SM}>이력 보기</button>
        <button type="button" onClick={() => onOpenSet(t.last_set.id)} className={LINK}>최근 근거 건 {label}</button>
      </div>
    </div>
  );
}

interface DocProps {
  item: DocSearchItem;
  q: string;
  onOpenDoc: (techDocId: number) => void;
  onOpenSet: (id: number) => void;
}

export function DocResult({ item: d, q, onOpenDoc, onOpenSet }: DocProps) {
  return (
    <div className={ROW}>
      <div className={`text-[13.5px] font-semibold ${STRONG}`}>
        <span className="mr-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-300">TD {d.tech_doc_id}</span>
        <HighlightText text={d.title || '(제목 없음)'} q={q} />
        {d.record_date && <small className={`ml-1.5 text-[11.5px] font-medium tabular-nums ${MUTED}`}>{dshort(d.record_date)}</small>}
      </div>
      {d.excerpt && (
        <div className={`mt-1 break-words text-[12px] leading-[1.55] ${MUTED}`}>
          {d.excerpt_from && d.excerpt_from !== '본문' && <span className="mr-1 font-semibold">{d.excerpt_from}:</span>}
          <HighlightText text={d.excerpt} q={q} />
        </div>
      )}
      <div className={ACTS}>
        <button type="button" onClick={() => onOpenDoc(d.tech_doc_id)} className={LINK}>문서 열기</button>
        {d.linked_sets.map(s => (
          <button key={`${s.id}-${s.role}`} type="button" onClick={() => onOpenSet(s.id)} className={LINK}>묶인 건 {setLabel(s)} ({s.role})</button>
        ))}
        {!d.linked_sets.length && <span className={`text-[11.5px] ${MUTED}`}>묶인 건 없음</span>}
      </div>
    </div>
  );
}
