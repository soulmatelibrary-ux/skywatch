import type { PrBatchListItem } from '../../types/prBatch';
import { V2_PANEL } from '../common/v2Styles';

interface Props {
  batch: PrBatchListItem;
  selected: boolean;
  onClick: () => void;
}

// 선택한 카드: 바탕과 확실히 구분되는 칠 + 왼쪽 굵은 띠 + 진한 테두리(작업 032). 칠이 진해져 흐린 글자는 한 단계 진하게(MUTED_SEL)
const SELECTED = 'border-blue-600 bg-blue-100 shadow-[inset_4px_0_0_#2563eb] dark:border-sky-400 dark:bg-sky-500/25 dark:shadow-[inset_4px_0_0_#38bdf8] v2:rounded-md v2:border-[var(--v2-accent)] v2:bg-[color-mix(in_srgb,var(--v2-accent)_16%,var(--v2-panel))] v2:shadow-[inset_4px_0_0_var(--v2-accent)]';
const MUTED = 'text-slate-500 dark:text-slate-400';
const MUTED_SEL = 'text-slate-700 dark:text-slate-200 v2:text-[var(--v2-text)]';

export function PrBatchCard({ batch, selected, onClick }: Props) {
  // 진행률 = 보고서가 있는 PR / (등록 PR - 제외) (근무자 수와 무관)
  const effective = batch.item_count - (batch.excluded_count ?? 0);
  const pct = effective > 0
    ? Math.round((batch.verified_item_count / effective) * 100)
    : 0;
  const done = Boolean(batch.verified_date) || (batch.item_count > 0 && pct === 100);
  const dotCls = done
    ? 'bg-emerald-500 dark:bg-emerald-400'
    : pct > 0
      ? 'bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]'
      : 'bg-slate-300 dark:bg-slate-600';

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}
      className={`cursor-pointer rounded-xl border p-3.5 transition focus-visible:outline-2 focus-visible:outline-blue-500 ${
        selected
          ? SELECTED
          : `border-slate-200/90 bg-white hover:border-blue-300 hover:bg-slate-50/70 dark:border-slate-700/85 dark:bg-slate-800/60 dark:hover:border-sky-400/40 dark:hover:bg-slate-800 ${V2_PANEL} v2:hover:bg-[var(--v2-hover)]`
      }`}
    >
      {/* 헤더: 상태 점 + 버전 + 수정일자 */}
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className={`h-2 w-2 shrink-0 rounded-full ${dotCls}`} />
          <span className="truncate text-[14.5px] font-bold text-slate-800 dark:text-slate-100 v2:text-[var(--v2-text)]">
            {batch.sw_version}
          </span>
        </div>
        <span className={`shrink-0 font-mono text-[11px] tabular-nums ${selected ? MUTED_SEL : MUTED}`}>
          수정일 {batch.agreed_date}
        </span>
      </div>

      {/* 요약 */}
      {batch.summary && (
        <p className={`mb-2 line-clamp-1 text-[12px] ${selected ? MUTED_SEL : 'text-slate-600 dark:text-slate-400'}`}>
          {batch.summary}
        </p>
      )}

      {/* 검증 진행률 */}
      <div className="mb-2">
        <div className="mb-1 flex items-center gap-2 text-[11.5px] text-slate-600 dark:text-slate-300">
          <span>PR {batch.item_count}건 중 {batch.verified_item_count}건 검증{batch.excluded_count ? ` (${batch.excluded_count}건 제외)` : ''}</span>
          <span className="ml-auto font-semibold tabular-nums">{pct}%</span>
        </div>
        <div className={`h-1.5 w-full overflow-hidden rounded-full ${selected ? 'bg-white/80 dark:bg-slate-900/60' : 'bg-slate-200/85 dark:bg-slate-700'}`}>
          <div
            className={`h-full rounded-full transition-all ${done ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* 이전 버전 + 첨부 */}
      <div className={`flex items-center justify-between gap-2 text-[11.5px] ${selected ? MUTED_SEL : MUTED}`}>
        <span className="truncate">
          {batch.verified_date
            ? <b className="font-semibold text-emerald-700 dark:text-emerald-300">검증완료 {batch.verified_date}</b>
            : <span className="font-medium text-blue-700 dark:text-sky-300 v2:text-[var(--v2-accent)]">검증 중</span>}
          {batch.previous_version && <span className="ml-2">이전 {batch.previous_version}</span>}
        </span>
        {batch.attachment_count > 0 && (
          <span className="flex shrink-0 items-center gap-0.5 font-medium" title="원본 문서">
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
            </svg>
            {batch.attachment_count}
          </span>
        )}
      </div>
    </div>
  );
}
