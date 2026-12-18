// 문의사항 테이블 (더블클릭 인라인 편집, 헤더 클릭 정렬) — 왼쪽 띠 = 처리상태, 월이 바뀌면 구분 줄
import { Fragment } from 'react';
import type { Inquiry } from '../../types/inquiry';
import type { UserSimple } from '../../services/api/usersApi';
import { InquiryTableCell } from './InquiryTableCell';
import type { EditingCell } from '../../hooks/useInquiryEdit';
import type { SortOrder } from '../../hooks/useInquiryList';

interface Props {
  inquiries: Inquiry[];
  editingCell: EditingCell | null;
  editValue: string;
  isSaving: boolean;
  users: UserSimple[];
  sort: string | null;
  order: SortOrder;
  onSort: (key: string) => void;
  onStartEdit: (id: number, field: string, value: unknown) => void;
  onEditValueChange: (value: string) => void;
  onSaveEdit: (id: number) => void;
  onCancelEdit: () => void;
  onDeleteInquiry: (inquiry: Inquiry) => void;
  onClickContent: (id: number) => void;
  onOpenPopup?: (id: number) => void;
}

// editKey: 저장 시 사용할 필드 (표시 필드와 다를 때만 지정)
const COLUMNS: Array<{ key: keyof Inquiry; label: string; width: string; editKey?: keyof Inquiry }> = [
  { key: 'inquiry_no', label: '번호', width: 'w-[78px]' },
  { key: 'occurred_date', label: '발생일', width: 'w-[90px]' },
  { key: 'occurred_time', label: '시각(Z)', width: 'w-[54px]' },
  { key: 'controller_sector', label: '관제사(섹터)', width: 'w-[104px]' },
  { key: 'sw_version', label: '버전', width: 'w-[68px]' },
  { key: 'received_by_name', label: '접수자', width: 'w-[68px]', editKey: 'received_by' },
  { key: 'category', label: '카테고리', width: 'w-[82px]' },
  { key: 'keyword', label: '키워드', width: 'w-[112px]' },
  { key: 'content', label: '상세내용', width: '' },
  { key: 'status', label: '상태', width: 'w-[86px]' },
  { key: 'completed_date', label: '완료일', width: 'w-[90px]' },
  { key: 'pr_no', label: 'PR', width: 'w-[68px]' },
];

const STATUS_DOT: Record<string, string> = {
  in_progress: 'bg-sky-500 dark:bg-sky-400',
  pr_registered: 'bg-violet-500 dark:bg-violet-400',
  pr_duplicate: 'bg-orange-500 dark:bg-orange-400',
  tracking: 'bg-amber-500 dark:bg-amber-400',
};

const TH = 'border-b border-slate-200 px-2 py-2 text-left text-[12px] font-semibold whitespace-nowrap dark:border-slate-700';

// 상세내용 HTML → 미리보기 텍스트
function previewText(html: string | null): string {
  if (!html) return '';
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export function InquiryTable({
  inquiries, editingCell, editValue, isSaving, users, sort, order, onSort,
  onStartEdit, onEditValueChange, onSaveEdit, onCancelEdit,
  onDeleteInquiry, onClickContent, onOpenPopup,
}: Props) {
  const colCount = COLUMNS.length + 1;
  // 월 구분 줄은 발생일 순서일 때만 (다른 열로 정렬하면 줄마다 끼어듦)
  const groupByMonth = !sort || sort === 'occurred_date';
  const monthCounts = groupByMonth
    ? inquiries.reduce<Record<string, number>>((acc, item) => {
        const m = item.occurred_date?.slice(0, 7) ?? '';
        if (m) acc[m] = (acc[m] ?? 0) + 1;
        return acc;
      }, {})
    : {};

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-700/80 dark:bg-slate-900 dark:shadow-none v2:rounded-lg v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
      <table className="w-full min-w-[1140px] table-fixed text-xs">
        <thead className="sticky top-0 z-[1] bg-slate-50/95 dark:bg-slate-800/90">
          <tr>
            {COLUMNS.map(col => {
              const sortable = col.key !== 'content';
              const active = sort === col.key;
              return (
                <th key={col.key} scope="col" aria-sort={active ? (order === 'asc' ? 'ascending' : 'descending') : undefined}
                  onClick={sortable ? () => onSort(col.key) : undefined}
                  className={`${col.width} ${TH} ${sortable ? 'cursor-pointer select-none hover:text-slate-900 dark:hover:text-white' : ''} ${active ? 'text-sky-700 dark:text-sky-300' : 'text-slate-500 dark:text-slate-400'}`}>
                  {col.label}
                  {active && <span className="ml-0.5 text-[10px]">{order === 'asc' ? '▲' : '▼'}</span>}
                </th>
              );
            })}
            <th className={`w-[62px] ${TH} text-center text-slate-500 dark:text-slate-400`}><span className="sr-only">작업</span></th>
          </tr>
        </thead>
        <tbody>
          {inquiries.length === 0 ? (
            <tr>
              <td colSpan={colCount} className="px-4 py-14 text-center">
                <p className="text-[14px] font-semibold text-slate-600 dark:text-slate-300">조건에 맞는 문의사항이 없습니다.</p>
                <p className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">기간이나 상태 조건을 바꾸거나 필터 초기화를 눌러 보세요.</p>
              </td>
            </tr>
          ) : inquiries.map((inquiry, idx) => {
            const month = inquiry.occurred_date?.slice(0, 7) ?? '';
            const newMonth = idx === 0 || month !== (inquiries[idx - 1].occurred_date?.slice(0, 7) ?? '');
            const dotCls = STATUS_DOT[inquiry.status];
            return (
              <Fragment key={inquiry.id}>
                {groupByMonth && newMonth && month && (
                  <tr className="bg-slate-50/90 dark:bg-slate-800/50">
                    <td colSpan={colCount} className="border-t border-slate-200 px-3 py-1.5 text-[12px] font-semibold tabular-nums text-slate-600 dark:border-slate-700 dark:text-slate-300">
                      <span>{month.replace('-', '년 ')}월</span>
                      {monthCounts[month] && (
                        <span className="ml-2 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                          {monthCounts[month]}건
                        </span>
                      )}
                    </td>
                  </tr>
                )}
                <tr className="group border-t border-slate-100 align-top transition-colors hover:bg-sky-50/50 dark:border-slate-800 dark:hover:bg-slate-800/60 v2:hover:bg-[var(--v2-hover)]">
                  {COLUMNS.map(col => {
                    if (col.key === 'inquiry_no') {
                      return (
                        <td key={col.key} className="px-2 py-2.5 text-[12px]">
                          <button type="button" onClick={() => onClickContent(inquiry.id)} title="상세 보기"
                            className="inline-flex items-center gap-1.5 font-semibold tabular-nums text-sky-700 hover:underline dark:text-sky-300">
                            {dotCls && <span className={`h-[6px] w-[6px] shrink-0 rounded-full ${dotCls}`} />}
                            {inquiry.inquiry_no}
                          </button>
                        </td>
                      );
                    }
                    if (col.key === 'content') {
                      const text = previewText(inquiry.content);
                      return (
                        <td key={col.key} className="px-2 py-2.5 text-[12px]">
                          <button type="button" onClick={() => onClickContent(inquiry.id)} title={text ? text.slice(0, 300) : undefined}
                            className="block w-full text-left leading-relaxed text-slate-700 hover:text-sky-700 dark:text-slate-300 dark:hover:text-sky-300">
                            <span className="line-clamp-2">
                              {text || <span className="text-slate-400 dark:text-slate-500">(내용 없음)</span>}
                            </span>
                            {inquiry.note && (
                              <span className="mt-1 inline-flex max-w-full items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                <span className="shrink-0 font-semibold text-slate-600 dark:text-slate-300">비고</span>
                                <span className="truncate">{inquiry.note}</span>
                              </span>
                            )}
                          </button>
                        </td>
                      );
                    }
                    const editKey = col.editKey ?? col.key;
                    return (
                      <InquiryTableCell
                        key={`${inquiry.id}-${col.key}`}
                        field={col.key}
                        inquiry={inquiry}
                        isEditing={editingCell?.id === inquiry.id && editingCell?.field === editKey}
                        editValue={editValue}
                        isSaving={isSaving}
                        users={users}
                        onStartEdit={() => onStartEdit(inquiry.id, editKey, inquiry[editKey])}
                        onEditValueChange={onEditValueChange}
                        onSave={() => onSaveEdit(inquiry.id)}
                        onCancel={onCancelEdit}
                      />
                    );
                  })}
                  <td className="px-1 py-2 text-center">
                    {/* 새 창 열기 + 삭제 아이콘을 작업 열로 통합 */}
                    <div className="inline-flex items-center justify-center gap-0.5 transition v2:opacity-0 v2:group-hover:opacity-100 v2:focus-within:opacity-100">
                      {onOpenPopup && (
                        <button type="button" onClick={() => onOpenPopup(inquiry.id)} title="새 창으로 열기" aria-label="새 창으로 열기"
                          className="inline-flex h-[24px] w-[24px] items-center justify-center rounded-md text-slate-500 transition hover:bg-sky-50 hover:text-sky-600 dark:text-slate-400 dark:hover:bg-sky-500/15 dark:hover:text-sky-300">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />
                          </svg>
                        </button>
                      )}
                      <button type="button" onClick={() => onDeleteInquiry(inquiry)} disabled={isSaving} title="삭제" aria-label="삭제"
                        className="inline-flex h-[24px] w-[24px] items-center justify-center rounded-md text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-red-500/15 dark:hover:text-red-300">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                          <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
