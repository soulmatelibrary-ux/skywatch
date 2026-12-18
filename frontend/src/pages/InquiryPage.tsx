import { useEffect, useState } from 'react';
import { useInquiryList } from '../hooks/useInquiryList';
import { useInquiryEdit } from '../hooks/useInquiryEdit';
import { useActiveUsers } from '../hooks/useShiftWriteData';
import type { Inquiry } from '../types/inquiry';
import { inquiryApi } from '../services/api/inquiryApi';
import { useUIStore } from '../store/uiStore';
import { InquiryFilterBar } from '../components/inquiry/InquiryFilterBar';
import { InquiryTable } from '../components/inquiry/InquiryTable';
import { InquiryNewRow } from '../components/inquiry/InquiryNewRow';
import { InquiryDetailPanel } from '../components/inquiry/InquiryDetailPanel';
import { readerFeatures } from '../utils/popupGeometry';
import { PageNav } from '../components/common/PageNav';
import { useInquiryExcel } from '../hooks/useInquiryExcel';
import { today as localToday } from '../utils/dateUtils';

const GHOST = 'inline-flex h-[34px] items-center justify-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-3 text-[12.5px] font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-sky-400 hover:bg-sky-50/50 hover:text-sky-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:shadow-none dark:hover:border-sky-400/50 dark:hover:bg-sky-500/10 dark:hover:text-sky-300 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:hover:bg-[var(--v2-hover)]';
const PRIMARY = 'inline-flex h-[34px] items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3.5 text-[12.5px] font-semibold text-white shadow-xs transition hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 v2:rounded-md v2:bg-[var(--v2-accent)] v2:text-[var(--v2-accent-text)]';

export function InquiryPage() {
  const addToast = useUIStore((s) => s.addToast);
  const {
    inquiries, total, page, perPage, isLoading,
    year, month, dateFrom, dateTo, category, status, searchQuery, sort, order,
    setPage, setPerPage, handleFilterChange, toggleSort, replaceItem, refresh, fetchList,
  } = useInquiryList();
  const { data: users } = useActiveUsers();
  const {
    editingCell, editValue, isSaving, startEdit, cancelEdit, setEditValue, saveEdit,
  } = useInquiryEdit(replaceItem);

  const [categories, setCategories] = useState<string[]>([]);
  const [selectedDetailId, setSelectedDetailId] = useState<number | null>(null);
  const [isNewOpen, setIsNewOpen] = useState(false);
  const { excelLabel, exportExcel, importFile, isImporting, fileInputRef } = useInquiryExcel(
    { year, month, dateFrom, dateTo, category, status, searchQuery },
    () => void refresh(),
  );

  useEffect(() => {
    inquiryApi.categories()
      .then(resp => setCategories(resp.data.data || []))
      .catch(error => console.error('Failed to fetch categories', error));
  }, []);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  useEffect(() => {
    const ch = new BroadcastChannel('skywatch-inquiry');
    ch.onmessage = (e) => {
      if (e.data?.type === 'inquiry-saved') void refresh();
    };
    return () => ch.close();
  }, [refresh]);

  function handleOpenPopup(id: number) {
    const features = readerFeatures('popup_inquiry_view', {
      width: 920, height: 720,
      left: Math.round((screen.width - 920) / 2),
      top: Math.round((screen.height - 720) / 2),
    });
    window.open(`/inquiries/view-popup?id=${id}`, `inquiry_view_${id}`, features);
  }

  const handleDeleteInquiry = async (inquiry: Inquiry) => {
    const label = [inquiry.inquiry_no, inquiry.keyword].filter(Boolean).join(' · ');
    if (!window.confirm(`[${label}] 문의사항을 삭제하시겠습니까?`)) return;
    try {
      await inquiryApi.remove(inquiry.id);
      addToast('삭제했습니다.', 'success');
      void refresh();
    } catch {
      addToast('삭제하지 못했습니다.', 'error');
    }
  };

  const selectedInquiry = selectedDetailId ? inquiries.find(i => i.id === selectedDetailId) : null;
  const today = localToday();

  return (
    <div className="min-h-full bg-[#F3F6F9] dark:bg-[#0B1524] v2:bg-[var(--v2-bg)]">
      <div className="mx-auto max-w-[1600px] space-y-3 px-4 py-5 sm:px-6">
        {/* 상단 헤더: 제목 + 총 건수 + 보조 액션(엑셀) + 주요 CTA(새 문의사항) */}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[21px] font-bold tracking-[-0.02em] text-slate-900 dark:text-white">문의사항</h1>
          <span className="inline-flex h-[26px] items-center rounded-full bg-slate-200/75 px-2.5 text-[12px] font-semibold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            총 {total.toLocaleString()}건
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void exportExcel()} className={GHOST}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              {excelLabel}
            </button>
            <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isImporting} className={GHOST}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              {isImporting ? '올리는 중…' : '엑셀 올리기'}
            </button>
            <input ref={fileInputRef} type="file" accept=".csv,.xlsx,.xls" onChange={e => void importFile(e)} className="hidden" />
            <button type="button" onClick={() => setIsNewOpen(v => !v)} className={PRIMARY}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                <path d={isNewOpen ? 'M18 6 6 18M6 6l12 12' : 'M12 5v14M5 12h14'} />
              </svg>
              {isNewOpen ? '입력 닫기' : '새 문의사항'}
            </button>
          </div>
        </div>

        {/* 검색·필터 바 */}
        <InquiryFilterBar
          year={year} month={month} dateFrom={dateFrom} dateTo={dateTo}
          category={category} status={status} searchQuery={searchQuery}
          categories={categories} onFilterChange={handleFilterChange}
        />

        {/* 신규 등록 펼침 카드 (헤더 CTA로 토글) */}
        <InquiryNewRow
          isOpen={isNewOpen}
          onClose={() => setIsNewOpen(false)}
          onSuccess={() => void refresh()}
          currentDate={today}
          categories={categories}
        />

        {/* 목록 안내 + 페이지 크기 선택 */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <span className="text-[12px] text-slate-500 dark:text-slate-400">
            번호·내용 클릭으로 상세 보기 · 칸 더블클릭으로 바로 수정 · 머리글 클릭으로 정렬
          </span>
          <select
            aria-label="한 쪽에 보일 개수"
            value={perPage}
            onChange={e => { setPerPage(Number(e.target.value)); setPage(1); }}
            className="h-[30px] min-w-[82px] rounded-lg border border-slate-200/90 bg-white px-2 text-[12px] font-medium text-slate-700 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]"
          >
            {[30, 50, 100, 150].map(n => <option key={n} value={n}>{n}개씩</option>)}
          </select>
        </div>

        {/* 최초 로딩에만 안내, 재조회 중에는 기존 목록 유지 (깜빡임 방지) */}
        {isLoading && inquiries.length === 0 ? (
          <div className="py-12 text-center text-[13px] text-slate-500 dark:text-slate-400">불러오는 중…</div>
        ) : (
          <div className={`transition-opacity ${isLoading ? 'opacity-60' : ''}`}>
            <InquiryTable
              inquiries={inquiries} editingCell={editingCell} editValue={editValue} isSaving={isSaving}
              users={users} sort={sort} order={order} onSort={toggleSort}
              onStartEdit={startEdit} onEditValueChange={setEditValue} onSaveEdit={saveEdit} onCancelEdit={cancelEdit}
              onDeleteInquiry={handleDeleteInquiry} onClickContent={setSelectedDetailId} onOpenPopup={handleOpenPopup}
            />
          </div>
        )}

        <PageNav page={page} total={total} pageSize={perPage} onPageChange={setPage} bordered={false} />
      </div>

      {selectedDetailId && (
        <InquiryDetailPanel
          inquiry={selectedInquiry || null}
          isOpen={!!selectedDetailId}
          users={users}
          categories={categories}
          onClose={() => setSelectedDetailId(null)}
          onSave={replaceItem}
          onOpenPopup={handleOpenPopup}
        />
      )}
    </div>
  );
}
