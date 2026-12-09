import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LogRow } from '../components/logs/LogRow';
import { LogWriteModal } from '../components/logs/LogWriteModal';
import { LogDetailModal } from '../components/logs/LogDetailModal';
import { AttachSearchModal } from '../components/logs/AttachSearchModal';
import { SearchIcon } from '../components/icons';
import { useLogsList } from '../hooks/useLogsList';
import { useCategories } from '../hooks/useCategories';
import { readerFeatures } from '../utils/popupGeometry';

const TABLE_HEADERS = ['일자 및 근무','작성자 및 부서','일지 요약 및 키워드','일지 현황','상태','최종 수정','진행중'];
const CENTER_COLS = new Set(['일지 현황','상태','최종 수정','진행중']);

export function LogsListTab() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') ?? '';
  const openLogIdParam = searchParams.get('openLogId') ?? '';
  const isSearchMode = !!searchQuery;

  const useListHook = useLogsList();
  const { logs, pagination, isLoading, error, filter, markAsRead, setPage, setPerPage, reload, setTeam, setCategoryId, hideNotice, setHideNotice, newNoticeIds } = useListHook;

  const { categories } = useCategories();

  const [localQuery, setLocalQuery] = useState(searchQuery ?? '');

  const [viewLogId, setViewLogId] = useState<number | null>(null);
  const [editLogId, setEditLogId] = useState<number | null>(null);
  const [attachSearchOpen, setAttachSearchOpen] = useState(false);
  const [pageSizeOpt, setPageSizeOpt] = useState('50');
  const [customSize, setCustomSize] = useState('');

  useEffect(() => {
    setLocalQuery(searchQuery ?? '');
  }, [searchQuery]);

  useEffect(() => {
    if (openLogIdParam) {
      const logId = parseInt(openLogIdParam, 10);
      if (logId > 0) {
        markAsRead(logId);
        setViewLogId(logId);
        setSearchParams(params => {
          const next = new URLSearchParams(params);
          next.delete('openLogId');
          return next;
        }, { replace: true });
      }
    }
  }, [openLogIdParam, markAsRead, setSearchParams]);

  function handleSearchSubmit(e: React.KeyboardEvent) {
    if (e.key === 'Enter') {
      const trimmed = localQuery.trim();
      setSearchParams(trimmed ? { q: trimmed } : {});
    }
  }

  function handlePerPageChange(val: string) {
    setPageSizeOpt(val);
    if (val !== 'custom') setPerPage(Number(val));
  }

  function handleCustomSize() {
    const n = parseInt(customSize, 10);
    if (n > 0 && n <= 200) setPerPage(n);
  }

  function handleRowClick(log: { id: number }) {
    markAsRead(log.id);
    handleOpenPopup(log);
  }

  function handleOpenPopup(log: { id: number }) {
    const features = readerFeatures('popup_log_view', {
      width: 1240, height: 860,
      left: Math.round((screen.width - 1240) / 2),
      top: Math.round((screen.height - 860) / 2),
    });
    window.open(`/logs/view-popup?id=${log.id}`, `log_view_${log.id}`, features);
  }

  const total = pagination?.total ?? 0;
  const totalPages = pagination?.total_pages ?? 1;
  const currentPage = filter.page;

  return (
    <>
    {viewLogId !== null && (
      <LogDetailModal
        logId={viewLogId}
        onClose={() => { setViewLogId(null); if (!isSearchMode) reload?.(); }}
        onEdit={() => { setEditLogId(viewLogId); setViewLogId(null); }}
        onDeleted={() => { setViewLogId(null); reload?.(); }}
      />
    )}
    {editLogId !== null && (
      <LogWriteModal
        logId={editLogId}
        onClose={() => setEditLogId(null)}
        onSaved={() => { setEditLogId(null); reload?.(); }}
        onDeleted={() => { setEditLogId(null); reload?.(); }}
      />
    )}
    {attachSearchOpen && (
      <AttachSearchModal
        onClose={() => setAttachSearchOpen(false)}
        onSelectLog={(logId) => { markAsRead(logId); setViewLogId(logId); }}
      />
    )}
    <div className="h-full overflow-hidden flex flex-col px-6 pt-3 pb-4">
      {error && (
        <div className="mb-2 px-4 py-2 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/40 rounded-lg text-[13px] text-red-700 dark:text-red-300 shrink-0">
          {error}
        </div>
      )}

      <div className="mb-3 shrink-0 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-slate-700/80 dark:bg-slate-900/90 v2:rounded-lg v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:shadow-none">
        <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-0">
          <div className="relative flex-1 min-w-[220px] max-w-[26rem]">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 pointer-events-none">
              <SearchIcon size={14} />
            </span>
            <input
              type="text"
              value={localQuery}
              onChange={e => setLocalQuery(e.target.value)}
              onKeyDown={handleSearchSubmit}
              placeholder="일지·카드·댓글 검색 (Enter)"
              className="w-full h-[34px] border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-8 text-[13px] bg-slate-50/80 text-slate-800 placeholder:text-slate-500 dark:bg-slate-950/70 dark:text-slate-200 dark:placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]"
            />
            {isSearchMode && (
              <button
                onClick={() => { setLocalQuery(''); setSearchParams({}); }}
                aria-label="검색어 지우기"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 h-[20px] w-[20px] rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 text-[14px] leading-none"
              >×</button>
            )}
          </div>

          <div className="h-[18px] w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />

          <div className="flex items-center gap-1.5">
            <label className="text-[12px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">근무조</label>
            <select
              value={filter.team || ''}
              onChange={(e) => setTeam(e.target.value || undefined)}
              className="h-[34px] min-w-[90px] px-2.5 text-[13px] border border-slate-200 dark:border-slate-700 rounded-lg bg-white text-slate-700 dark:bg-slate-950/70 dark:text-slate-200 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]"
            >
              <option value="">전체조</option>
              <option value="A">A조</option>
              <option value="B">B조</option>
              <option value="C">C조</option>
              <option value="D">D조</option>
              <option value="day">일근</option>
            </select>
          </div>

          {categories.length > 0 && (
            <div className="flex items-center gap-1.5">
              <label className="text-[12px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">분류</label>
              <select
                value={filter.category_id ?? ''}
                onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : undefined)}
                className="h-[34px] min-w-[132px] px-2.5 text-[13px] border border-slate-200 dark:border-slate-700 rounded-lg bg-white text-slate-700 dark:bg-slate-950/70 dark:text-slate-200 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]"
              >
                <option value="">전체 분류</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
          )}

          <label className="inline-flex h-[34px] items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 text-[12px] font-medium text-slate-600 hover:bg-slate-100/80 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap select-none transition v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
            <input
              type="checkbox"
              checked={hideNotice}
              onChange={e => setHideNotice(e.target.checked)}
              className="w-3.5 h-3.5 accent-blue-600 cursor-pointer"
            />
            공지 숨기기
          </label>
        </div>

        <div className="ml-auto flex items-center gap-2 shrink-0">
          <span className="inline-flex h-[34px] min-w-[92px] items-center justify-center gap-1 rounded-lg border border-slate-200/70 bg-slate-50 px-3 text-[12px] text-slate-600 tabular-nums dark:border-slate-700/70 dark:bg-slate-800/70 dark:text-slate-300 v2:rounded-md v2:border-[var(--v2-line-soft)] v2:bg-[var(--v2-sub)] v2:text-[var(--v2-muted)]">
            총 <b className="font-bold text-slate-900 dark:text-slate-100 v2:text-[var(--v2-text)]">{total.toLocaleString()}</b>건
            {isLoading && <span className="ml-1 text-blue-700 dark:text-blue-300">· 조회 중</span>}
          </span>
          <button
            onClick={() => setAttachSearchOpen(true)}
            title="첨부파일명으로 검색"
            className="inline-flex h-[34px] min-w-[122px] items-center justify-center gap-1.5 px-3.5 text-[12.5px] font-semibold border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950/70 text-slate-700 dark:text-slate-200 hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-700 dark:hover:border-sky-500/40 dark:hover:bg-sky-500/10 dark:hover:text-sky-300 whitespace-nowrap transition v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:hover:bg-[var(--v2-hover)]"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12.5l-8.9 8.9a5 5 0 0 1-7.1-7.1l9.2-9.2a3.5 3.5 0 1 1 5 5l-9.2 9.2a2 2 0 1 1-2.8-2.8l8.5-8.5" />
            </svg>
            첨부파일 검색
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto rounded-xl border border-slate-200/90 dark:border-slate-700/85 bg-white dark:bg-[#151e2e] shadow-[0_1px_3px_rgba(15,23,42,0.05)] v2:rounded-lg v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:shadow-none">
        <table className="w-full text-[15px] border-collapse">
          <thead className="bg-slate-50/95 dark:bg-slate-900/95 border-b border-slate-200/90 dark:border-slate-700/90 sticky top-0 z-10 backdrop-blur-xs v2:bg-[var(--v2-sub)] v2:border-[var(--v2-line)]">
            <tr>
              {TABLE_HEADERS.map(h => (
                <th key={h} className={`px-3 py-3 font-semibold tracking-tight text-slate-600 dark:text-slate-300 text-[12px] whitespace-nowrap v2:px-3 v2:py-2.5 v2:text-[var(--v2-muted)] ${CENTER_COLS.has(h) ? 'text-center' : 'text-left'}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/90">
            {logs.map(log => (
              <LogRow
                key={log.id}
                log={log}
                onClick={handleRowClick}
                onOpenPopup={handleOpenPopup}
                searchQuery={isSearchMode ? searchQuery : undefined}
                isNewNotice={newNoticeIds.has(log.id)}
              />
            ))}
            {!isLoading && !error && logs.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-14 text-slate-500 dark:text-slate-400">
                  <div className="text-[14px] font-medium">조건에 맞는 업무일지가 없습니다.</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="shrink-0 pt-3 flex items-center justify-center gap-3 flex-wrap">
        <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200/80 bg-white px-1.5 py-1 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-700/80 dark:bg-slate-900 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:shadow-none">
          <button onClick={() => setPage(1)} disabled={currentPage === 1}
            className="rounded-md px-2 py-1 text-[12.5px] text-slate-600 hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800">«</button>
          <button onClick={() => setPage(currentPage - 1)} disabled={currentPage === 1}
            className="rounded-md px-2 py-1 text-[12.5px] text-slate-600 hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800">‹</button>
          {Array.from({ length: Math.min(9, totalPages) }, (_, i) => {
            const p = Math.max(1, Math.min(currentPage - 4, totalPages - 8)) + i;
            return (
              <button key={p} onClick={() => setPage(p)}
                className={`min-w-[30px] rounded-md px-2.5 py-1 text-[12.5px] tabular-nums transition ${p === currentPage ? 'bg-blue-600 font-bold text-white shadow-xs dark:bg-blue-500 v2:bg-[var(--v2-accent)] v2:text-[var(--v2-accent-text)]' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}>
                {p}
              </button>
            );
          })}
          <button onClick={() => setPage(currentPage + 1)} disabled={currentPage >= totalPages}
            className="rounded-md px-2 py-1 text-[12.5px] text-slate-600 hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800">›</button>
          <button onClick={() => setPage(totalPages)} disabled={currentPage >= totalPages}
            className="rounded-md px-2 py-1 text-[12.5px] text-slate-600 hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800">»</button>
        </div>
        <select value={pageSizeOpt} onChange={e => handlePerPageChange(e.target.value)}
          className="h-[32px] border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 text-[12px] text-slate-700 focus:outline-none bg-white dark:bg-slate-900 dark:text-slate-200 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
          {['50','100','150','200'].map(v => <option key={v} value={v}>{v}건</option>)}
          <option value="custom">직접입력</option>
        </select>
        {pageSizeOpt === 'custom' && (
          <input type="number" value={customSize} onChange={e => setCustomSize(e.target.value)}
            onBlur={handleCustomSize} onKeyDown={e => e.key === 'Enter' && handleCustomSize()}
            min="1" max="200" placeholder="건"
            className="w-20 h-[32px] border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 text-[12px] text-slate-700 focus:outline-none bg-white dark:bg-slate-900 dark:text-slate-200" />
        )}
      </div>
    </div>
    </>
  );
}
