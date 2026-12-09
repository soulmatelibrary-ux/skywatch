import type { IssueListItem, IssueStatus } from '../../types/issue';
import { IssueRow } from './IssueRow';
import { PR_PANE_HEAD, PR_PRIMARY_SM } from './PrSectionBar';

export const ISSUE_STATUSES: IssueStatus[] = ['진행중', '수정완료', '경고', '반환'];

export const STATUS_STYLE: Record<IssueStatus, { badge: string; dot: string }> = {
  진행중: {
    badge: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/20 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25',
    dot: 'bg-blue-500 dark:bg-sky-400',
  },
  수정완료: {
    badge: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
  },
  경고: {
    badge: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
  반환: {
    badge: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-400/25',
    dot: 'bg-red-500 dark:bg-red-400',
  },
};

interface Props {
  items: IssueListItem[];
  total: number;
  loading: boolean;
  selectedId: number | null;
  checkedIds: Set<number>;
  page: number;
  totalPages: number;
  onSelect: (id: number) => void;
  onNew: () => void;
  onCheck: (id: number, checked: boolean) => void;
  onCheckAll: (checked: boolean) => void;
  onPageChange: (page: number) => void;
  onBulkStatusChange: (status: IssueStatus) => void;
  onOpenPopup?: (id: number) => void;
  onStatusChange?: (id: number, status: IssueStatus) => void;
}

const PAGE_BTN = 'min-w-[28px] rounded-md px-2 py-0.5 text-[12px] tabular-nums transition disabled:opacity-35';

export function IssueTable({
  items, total, loading, selectedId, checkedIds, page, totalPages,
  onSelect, onNew, onCheck, onCheckAll, onPageChange, onBulkStatusChange, onOpenPopup, onStatusChange,
}: Props) {
  const allChecked = items.length > 0 && items.every(i => checkedIds.has(i.id));
  const someChecked = !allChecked && items.some(i => checkedIds.has(i.id));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={PR_PANE_HEAD}>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={allChecked}
            aria-label="현재 쪽 전체 선택"
            ref={el => { if (el) el.indeterminate = someChecked; }}
            onChange={e => onCheckAll(e.target.checked)}
            className="h-3.5 w-3.5 cursor-pointer rounded border-slate-300 accent-blue-600 dark:border-slate-600"
          />
          <span className="text-[12.5px] text-slate-600 dark:text-slate-300">
            총 <b className="font-bold tabular-nums text-slate-800 dark:text-slate-100">{total.toLocaleString()}</b>건
          </span>
        </div>
        <button type="button" onClick={onNew} className={PR_PRIMARY_SM}>
          + 이슈 등록
        </button>
      </div>

      {checkedIds.size > 0 && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-blue-200/80 bg-blue-50/70 px-4 py-2 dark:border-sky-400/30 dark:bg-sky-500/10 v2:border-[var(--v2-line)] v2:bg-[var(--v2-accent-soft)]">
          <span className="text-[12px] font-semibold text-blue-700 dark:text-sky-300">{checkedIds.size}건 선택</span>
          <span className="text-[11px] text-slate-300 dark:text-slate-600">|</span>
          <span className="text-[12px] text-slate-600 dark:text-slate-300">일괄 변경:</span>
          {ISSUE_STATUSES.map(s => (
            <button
              key={s}
              type="button"
              onClick={() => onBulkStatusChange(s)}
              className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition hover:brightness-95 ${STATUS_STYLE[s].badge}`}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 divide-y divide-slate-200/75 overflow-y-auto dark:divide-slate-800 v2:divide-[var(--v2-line-soft)]">
        {loading && (
          <div className="flex h-32 items-center justify-center text-[13px] text-slate-500 dark:text-slate-400">로딩 중…</div>
        )}
        {!loading && items.length === 0 && (
          <div className="flex h-32 items-center justify-center text-[13px] text-slate-500 dark:text-slate-400">검색 결과가 없습니다.</div>
        )}
        {!loading && items.map(item => (
          <IssueRow
            key={item.id}
            item={item}
            isSelected={selectedId === item.id}
            isChecked={checkedIds.has(item.id)}
            onSelect={onSelect}
            onCheck={onCheck}
            onOpenPopup={onOpenPopup}
            onStatusChange={onStatusChange}
          />
        ))}
      </div>

      {totalPages > 1 && (
        <nav
          aria-label="쪽 이동"
          className="flex shrink-0 items-center justify-center gap-1 border-t border-slate-200/90 bg-slate-50/50 py-2 dark:border-slate-700/85 dark:bg-slate-900/80 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]"
        >
          <button type="button" onClick={() => onPageChange(1)} disabled={page === 1}
            className={`${PAGE_BTN} text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800`}>«</button>
          <button type="button" onClick={() => onPageChange(page - 1)} disabled={page === 1}
            className={`${PAGE_BTN} text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800`}>‹</button>
          {Array.from({ length: Math.min(7, totalPages) }, (_, i) => {
            const p = Math.max(1, Math.min(page - 3, totalPages - 6)) + i;
            return (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                aria-current={p === page ? 'page' : undefined}
                className={`${PAGE_BTN} ${
                  p === page
                    ? 'bg-blue-600 font-bold text-white shadow-xs dark:bg-sky-500 dark:text-slate-950 v2:bg-[var(--v2-accent)] v2:text-[var(--v2-accent-text)]'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {p}
              </button>
            );
          })}
          <button type="button" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages}
            className={`${PAGE_BTN} text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800`}>›</button>
          <button type="button" onClick={() => onPageChange(totalPages)} disabled={page >= totalPages}
            className={`${PAGE_BTN} text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800`}>»</button>
        </nav>
      )}
    </div>
  );
}
