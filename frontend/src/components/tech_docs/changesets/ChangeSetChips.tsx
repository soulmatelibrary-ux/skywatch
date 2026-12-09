// 변경 건 칩·배지·단계 막대 — 메인화면 배지·칩 디자인과 통일 (과한 짙은 테두리 제거)
import type { ChangeSetSource, ChangeSetStages, ChangeType, ReviewResult, RowAction } from '../../../types/changeSet';
import { ACTIONS, sourceOf } from '../../../constants/changeTargets';

const BADGE = 'inline-flex h-[20px] shrink-0 items-center whitespace-nowrap rounded-md px-1.5 text-[11.5px] font-semibold';
const PLAIN = `${BADGE} bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 v2:bg-[var(--v2-sub)] v2:text-[var(--v2-text)]`;
const OUTLINE = `${BADGE} border border-slate-200/90 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]`;

/** 출처: 메인화면 분류 칩과 통일 */
export function SourceChip({ source }: { source: ChangeSetSource }) {
  const s = sourceOf(source);
  return (
    <span title={`출처: ${s.label}`} className={`${BADGE} border border-slate-200/90 bg-slate-100/90 font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]`}>
      {s.chip}
    </span>
  );
}

export function TypeBadge({ type }: { type: ChangeType | null }) {
  if (!type) return null;
  return type === '긴급변경'
    ? <span className={`${BADGE} bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300`}>{type}</span>
    : <span className={PLAIN}>{type}</span>;
}

const REVIEW_CLS: Record<ReviewResult, string> = {
  승인: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  반려: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  보류: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
};
export function ReviewBadge({ result }: { result: ReviewResult | null }) {
  if (!result) return null;
  return <span className={`${BADGE} ${REVIEW_CLS[result]}`}>{result}</span>;
}

export function VersionChip({ version }: { version: string | null }) {
  if (!version) return null;
  return <span className={`${BADGE} bg-blue-50 text-blue-700 tabular-nums dark:bg-sky-500/15 dark:text-sky-300 v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]`}>{version}</span>;
}

export function ActionChip({ action }: { action: RowAction }) {
  const a = ACTIONS[action];
  return (
    <span className={`inline-flex h-[20px] shrink-0 items-center gap-[3px] whitespace-nowrap rounded-md px-1.5 text-[11.5px] font-bold ${a.cls}`}>
      <span aria-hidden="true" className="font-mono">{a.sign}</span>{a.label}
    </span>
  );
}

export function KindChip({ text }: { text: string }) {
  return <span className={OUTLINE}>{text}</span>;
}

const STAGE_NAMES: [keyof ChangeSetStages, string][] = [['intake', '접수'], ['review', '검토'], ['work', '수정'], ['release', '결과배포']];

/** 단계 막대: 4칸 알약 막대 (과한 검정 테두리 제거) */
export function StageMeter({ stages }: { stages: ChangeSetStages }) {
  const label = STAGE_NAMES.map(([k, n]) => `${n} ${stages[k] || (k === 'intake' && stages.intake_self) ? '있음' : '비어 있음'}`).join(', ');
  return (
    <span className="inline-flex items-center gap-[3px]" title={label}>
      {STAGE_NAMES.map(([k]) => {
        const on = stages[k] || (k === 'intake' && stages.intake_self);
        return (
          <i key={k} aria-hidden="true" className={`block h-[5px] w-[14px] rounded-full ${on
            ? 'bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]'
            : 'bg-slate-200 dark:bg-slate-700 v2:bg-[var(--v2-line)]'}`} />
        );
      })}
      <span className="sr-only">{label}</span>
    </span>
  );
}
