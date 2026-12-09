import { PR_BTN_SM } from '../issues/PrSectionBar';

interface Props {
  total: number;
  limit: number;
  skip: number;
  onChange: (skip: number) => void;
}

const PAGE_BTN = 'min-w-[28px] rounded-md px-2 py-0.5 text-[12px] tabular-nums transition';

export function PrBatchPagination({ total, limit, skip, onChange }: Props) {
  if (total <= limit) return null;
  const totalPages = Math.ceil(total / limit);
  const currentPage = Math.floor(skip / limit) + 1;
  const pages: (number | '…')[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (currentPage > 3) pages.push('…');
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) pages.push(i);
    if (currentPage < totalPages - 2) pages.push('…');
    pages.push(totalPages);
  }

  return (
    <nav aria-label="버전 쪽 이동" className="flex items-center justify-center gap-1 pt-3">
      <button type="button" disabled={skip === 0} onClick={() => onChange(Math.max(0, skip - limit))} className={PR_BTN_SM}>
        이전
      </button>
      {pages.map((page, i) => page === '…'
        ? <span key={`ellipsis-${i}`} className="px-1 text-[12px] text-slate-500 dark:text-slate-400">…</span>
        : (
          <button
            key={page}
            type="button"
            aria-current={page === currentPage ? 'page' : undefined}
            onClick={() => onChange((page - 1) * limit)}
            className={`${PAGE_BTN} ${
              page === currentPage
                ? 'bg-blue-600 font-bold text-white shadow-xs dark:bg-sky-500 dark:text-slate-950 v2:bg-[var(--v2-accent)] v2:text-[var(--v2-accent-text)]'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {page}
          </button>
        ))}
      <button type="button" disabled={skip + limit >= total} onClick={() => onChange(skip + limit)} className={PR_BTN_SM}>
        다음
      </button>
      <span className="ml-1.5 text-[11.5px] tabular-nums text-slate-500 dark:text-slate-400">
        {currentPage}/{totalPages} 페이지
      </span>
    </nav>
  );
}
