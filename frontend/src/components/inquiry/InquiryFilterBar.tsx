import { useEffect, useRef, useState } from 'react';
import { INQUIRY_STATUSES } from '../../constants/inquiryStatus';
import { InquiryCategoryFilter } from './InquiryCategoryFilter';

interface Props {
  year: number | null;
  month: number | null;
  dateFrom: string | null;
  dateTo: string | null;
  category: string | null;
  status: string | null;
  searchQuery: string;
  categories: string[];
  onFilterChange: (filters: {
    year?: number | null;
    month?: number | null;
    date_from?: string | null;
    date_to?: string | null;
    category?: string | null;
    status?: string | null;
    query?: string;
  }) => void;
}

// 로컬 날짜 → 'YYYY-MM-DD' (toISOString 은 UTC 변환으로 하루 밀림)
function toYmd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const SEARCH_DEBOUNCE_MS = 300;

const STATUS_OPTIONS = INQUIRY_STATUSES;

export function InquiryFilterBar({
  year,
  month,
  dateFrom,
  dateTo,
  category,
  status,
  searchQuery,
  categories,
  onFilterChange,
}: Props) {
  const [useRangeFilter, setUseRangeFilter] = useState(!!dateFrom || !!dateTo);
  const [searchInput, setSearchInput] = useState(searchQuery);
  const lastEmitted = useRef(searchQuery);

  // 외부에서 검색어가 바뀐 경우(전체조회 등)에만 입력창 동기화
  useEffect(() => {
    if (searchQuery !== lastEmitted.current) {
      lastEmitted.current = searchQuery;
      setSearchInput(searchQuery);
    }
  }, [searchQuery]);

  // 입력이 멈춘 뒤에만 조회
  useEffect(() => {
    if (searchInput === lastEmitted.current) return;
    const t = setTimeout(() => {
      lastEmitted.current = searchInput;
      onFilterChange({ query: searchInput });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [searchInput, onFilterChange]);

  const handleToggleRange = () => {
    const newUseRangeFilter = !useRangeFilter;
    setUseRangeFilter(newUseRangeFilter);

    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth() + 1;

    if (newUseRangeFilter) {
      // 기간조회로 전환: 현재 월 범위 설정
      const monthIndex = today.getMonth();
      const firstDay = toYmd(new Date(currentYear, monthIndex, 1));
      const lastDay = toYmd(new Date(currentYear, monthIndex + 1, 0));
      onFilterChange({ date_from: firstDay, date_to: lastDay, year: null, month: null });
    } else {
      // 월조회로 전환: 현재 연도/월로 설정
      onFilterChange({ date_from: null, date_to: null, year: currentYear, month: currentMonth });
    }
  };

  const hasActiveFilter = !!(year || month || dateFrom || dateTo || category || status || searchQuery.trim());

  const handleReset = () => {
    setUseRangeFilter(false);
    setSearchInput('');
    lastEmitted.current = '';
    onFilterChange({
      year: null,
      month: null,
      date_from: null,
      date_to: null,
      category: null,
      status: null,
      query: '',
    });
  };

  const inputCls = 'h-[34px] rounded-lg border border-slate-200/90 bg-white px-2.5 text-[12.5px] text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]';
  const labelCls = 'shrink-0 text-[12px] font-semibold text-slate-600 dark:text-slate-300';
  const seg = (on: boolean) => `inline-flex h-[28px] min-w-[46px] items-center justify-center whitespace-nowrap rounded-md px-2 text-[12px] font-semibold transition ${on ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white v2:bg-[var(--v2-accent)] v2:text-[var(--v2-accent-text)]' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'}`;

  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-slate-700/80 dark:bg-slate-900 v2:rounded-lg v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:shadow-none">
      {/* 검색 */}
      <div className="relative min-w-[220px] flex-1">
        <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4 4" strokeLinecap="round" />
        </svg>
        <input
          type="text"
          aria-label="문의사항 검색"
          placeholder="키워드·내용 검색 (A&B 모두, !B 제외)"
          value={searchInput}
          onChange={e => setSearchInput(e.target.value)}
          className={`w-full pl-9 ${searchInput ? 'pr-7' : ''} bg-slate-50/70 focus:bg-white dark:focus:bg-slate-950 ${inputCls}`}
        />
        {searchInput && (
          <button
            type="button"
            onClick={() => { setSearchInput(''); lastEmitted.current = ''; onFilterChange({ query: '' }); }}
            aria-label="검색어 지우기"
            className="absolute right-1.5 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-[11px] text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            ✕
          </button>
        )}
      </div>

      <div className="hidden h-[20px] w-px bg-slate-200 dark:bg-slate-700 xl:block" />

      {/* 기간 */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="inline-flex h-[34px] items-center rounded-lg border border-slate-200/80 bg-slate-100/90 p-0.5 dark:border-slate-700 dark:bg-slate-800 v2:rounded-md" role="group" aria-label="기간 방식">
          <button type="button" onClick={() => useRangeFilter && handleToggleRange()} className={seg(!useRangeFilter)}>월별</button>
          <button type="button" onClick={() => !useRangeFilter && handleToggleRange()} className={seg(useRangeFilter)}>기간</button>
        </div>
        {!useRangeFilter ? (
          <>
            <input
              type="number"
              aria-label="연도"
              placeholder="연도"
              value={year ?? ''}
              onChange={e => onFilterChange({ year: e.target.value === '' ? null : parseInt(e.target.value, 10) })}
              className={`w-[78px] tabular-nums ${inputCls}`}
            />
            <select
              aria-label="월"
              value={month ?? ''}
              onChange={e => onFilterChange({ month: e.target.value === '' ? null : parseInt(e.target.value, 10) })}
              className={`w-[88px] ${inputCls}`}
            >
              <option value="">모든 달</option>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>{i + 1}월</option>
              ))}
            </select>
          </>
        ) : (
          <div className="flex items-center gap-1">
            <input type="date" aria-label="시작일" value={dateFrom || ''} onChange={e => onFilterChange({ date_from: e.target.value || null })} className={`w-[132px] tabular-nums ${inputCls}`} />
            <span className="text-[12px] text-slate-400">~</span>
            <input type="date" aria-label="종료일" value={dateTo || ''} onChange={e => onFilterChange({ date_to: e.target.value || null })} className={`w-[132px] tabular-nums ${inputCls}`} />
          </div>
        )}
      </div>

      <div className="hidden h-[20px] w-px bg-slate-200 dark:bg-slate-700 xl:block" />

      {/* 카테고리 · 상태 · 초기화 */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1.5">
          <span className={labelCls}>카테고리</span>
          <InquiryCategoryFilter value={category} categories={categories} inputCls={inputCls}
            onChange={v => onFilterChange({ category: v })} />
        </label>

        <label className="flex items-center gap-1.5">
          <span className={labelCls}>상태</span>
          <select value={status || ''} onChange={e => onFilterChange({ status: e.target.value || null })} className={`w-[98px] ${inputCls}`}>
            <option value="">전체</option>
            {STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-[34px] items-center gap-1 rounded-lg border border-slate-200/90 bg-slate-50 px-2.5 text-[12px] font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white v2:rounded-md"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            초기화
          </button>
        )}
      </div>
    </div>
  );
}
