import { PR_INPUT, PR_PANE_HEAD, PR_PRIMARY_SM, PrSearchIcon } from '../issues/PrSectionBar';

const YEARS = Array.from({ length: 4 }, (_, i) => new Date().getFullYear() - i);

interface Props {
  total: number;
  query: string;
  year?: number;
  onQueryChange: (value: string) => void;
  onYearChange: (year?: number) => void;
  onCreate: () => void;
}

export function PrBatchListHeader({ total, query, year, onQueryChange, onYearChange, onCreate }: Props) {
  return (
    <div className="shrink-0">
      <div className={PR_PANE_HEAD}>
        <span className="text-[12.5px] text-slate-600 dark:text-slate-300">
          버전 <b className="font-bold tabular-nums text-slate-800 dark:text-slate-100">{total.toLocaleString()}</b>건
        </span>
        <button type="button" onClick={onCreate} className={PR_PRIMARY_SM}>
          + 신규 버전
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/90 bg-white px-4 py-2 dark:border-slate-700/85 dark:bg-slate-900 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
        <select
          value={year ?? ''}
          onChange={e => onYearChange(e.target.value ? Number(e.target.value) : undefined)}
          className={PR_INPUT}
          aria-label="연도"
        >
          <option value="">전체 연도</option>
          {YEARS.map(y => <option key={y} value={y}>{y}년</option>)}
        </select>
        <div className="relative min-w-36 flex-1">
          <PrSearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={e => onQueryChange(e.target.value)}
            placeholder="버전 검색"
            className={`w-full pl-8 ${PR_INPUT}`}
          />
        </div>
      </div>
    </div>
  );
}
