// 문서 목록 — 메인화면 목록·표 스타일 통일 (무지개 좌측 띠 제거, 분류·첨부 칩 배지 적용)
import type { CSSProperties } from 'react';
import type { CategoryTree, TechDocListItem } from '../../types/techDoc';
import { PageNav } from '../common/PageNav';
import { V2_PANEL_HEAD, V2_ROW } from '../common/v2Styles';

interface Props {
  items: TechDocListItem[];
  total: number;
  page: number;
  pageSize: number;
  selectedId: number | null;
  selectedIds: Set<number>;
  isLoading: boolean;
  categories: CategoryTree[];
  onSelectDoc: (id: number) => void;
  onToggleSelect: (item: TechDocListItem) => void;
  onSelectAll: (items: TechDocListItem[]) => void;
  onPageChange: (page: number) => void;
  /** 작업 033: 고른 문서는 분류·페이지를 바꿔도 남으므로 머리 배지 옆 [선택 해제] */
  onClearSelection: () => void;
}

export function TechDocTable({
  items, total, page, pageSize, selectedId, selectedIds, isLoading, categories,
  onSelectDoc, onToggleSelect, onSelectAll, onPageChange, onClearSelection,
}: Props) {
  const catNameMap = new Map<string, string>();
  for (const tree of categories) for (const cat of tree.categories) catNameMap.set(cat.category_code, cat.name);

  const pageIds = items.map(i => i.id);
  const allChecked = pageIds.length > 0 && pageIds.every(id => selectedIds.has(id));
  const someChecked = !allChecked && pageIds.some(id => selectedIds.has(id));
  const outside = [...selectedIds].filter(id => !pageIds.includes(id)).length;

  return (
    <div className="flex h-full flex-col">
      <div className={`flex h-[44px] shrink-0 items-center justify-between gap-2 border-b border-slate-200/90 bg-slate-50/90 px-3 text-[12px] text-slate-600 dark:border-slate-700/85 dark:bg-slate-800/85 dark:text-slate-300 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] ${V2_PANEL_HEAD}`}>
        <div className="flex items-center gap-3">
          <label className="inline-flex cursor-pointer select-none items-center gap-1.5">
            <input
              type="checkbox"
              checked={allChecked}
              disabled={!pageIds.length}
              ref={el => { if (el) el.indeterminate = someChecked; }}
              onChange={() => onSelectAll(items)}
              className="h-3.5 w-3.5 cursor-pointer accent-blue-600 disabled:opacity-40"
            />
            <span className="text-[11.5px] text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]">전체 선택</span>
          </label>
          <span>
            총 <b className="font-bold tabular-nums text-slate-900 dark:text-slate-100 v2:text-[var(--v2-text)]">{total.toLocaleString()}</b>건
          </span>
        </div>
        {selectedIds.size > 0 && (
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
              선택 {selectedIds.size}건{outside > 0 && `(지금 목록에 없는 ${outside}건 포함)`}
            </span>
            <button type="button" onClick={onClearSelection} className="shrink-0 text-[11.5px] font-semibold text-blue-700 hover:underline dark:text-sky-300 v2:text-[var(--v2-accent)]">선택 해제</button>
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-1 items-center justify-center text-[13px] text-slate-500 dark:text-slate-400">불러오는 중…</div>
      ) : !items.length ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 px-6 text-center">
          <p className="text-[14px] font-semibold text-slate-600 dark:text-slate-300">이 분류에 문서가 없습니다.</p>
          <p className="text-[12px] text-slate-500 dark:text-slate-400">다른 분류를 고르거나 검색 조건을 초기화해 보세요.</p>
        </div>
      ) : (
        <>
          <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800/90">
            {items.map(item => {
              const active = item.id === selectedId;
              const checked = selectedIds.has(item.id);
              const cat = (item.category_code && catNameMap.get(item.category_code)) || item.doc_type || '';
              return (
                <li
                  key={item.id}
                  style={{ '--edge': active ? 'var(--v2-accent)' : 'transparent' } as CSSProperties}
                  className={`flex items-stretch transition-colors ${V2_ROW} ${
                    active
                      ? 'bg-blue-50/80 dark:bg-sky-500/15 v2:bg-[var(--v2-sel)]'
                      : checked
                        ? 'bg-amber-50/55 dark:bg-amber-500/10'
                        : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <label className="flex shrink-0 cursor-pointer items-start pl-3 pr-2 pt-3" onClick={e => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleSelect(item)}
                      aria-label={`${item.title} 선택`}
                      className="h-3.5 w-3.5 cursor-pointer accent-blue-600"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => onSelectDoc(item.id)}
                    className="min-w-0 flex-1 py-2.5 pr-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-400"
                  >
                    <span className={`line-clamp-2 text-[13.5px] font-semibold leading-snug ${active ? 'text-blue-700 dark:text-sky-300 v2:text-[var(--v2-accent)]' : 'text-slate-800 dark:text-slate-100 v2:text-[var(--v2-text)]'}`}>
                      {item.title || '(제목 없음)'}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[11.5px] text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]">
                      <span className="tabular-nums">{item.record_date ? item.record_date.slice(0, 10) : '-'}</span>
                      <span>·</span>
                      <span>{item.author_name || '관리자'}</span>
                      {cat && (
                        <span className="max-w-[140px] truncate rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300 v2:bg-[var(--v2-sub)] v2:text-[var(--v2-muted)]">
                          {cat}
                        </span>
                      )}
                      {item.attachment_count > 0 && (
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-blue-700 dark:bg-sky-500/15 dark:text-sky-300 v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]">
                          첨부 {item.attachment_count}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <PageNav page={page} total={total} pageSize={pageSize} onPageChange={onPageChange} />
        </>
      )}
    </div>
  );
}
