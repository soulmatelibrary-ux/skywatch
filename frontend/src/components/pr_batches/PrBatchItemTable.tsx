import { useRef, useState } from 'react';
import { prBatchApi } from '../../services/api/prBatchApi';
import type { PrBatchItem, PrBatchItemCreate, PrBatchItemKind, PrBatchItemStatus } from '../../types/prBatch';
import type { IssueListItem } from '../../types/issue';
import { useUIStore } from '../../store/uiStore';
import { usePrCatalogImport } from '../../hooks/usePrCatalogImport';
import { PR_BTN_SM, PR_CARD, PR_INPUT, PR_PRIMARY_SM } from '../issues/PrSectionBar';
import { PrBatchIssuePicker } from './PrBatchIssuePicker';
import { PrBatchItemActions, PrBatchItemEmpty } from './PrBatchItemActions';
import { PrBatchItemDetail } from './PrBatchItemDetail';

const ITEM_STATUSES: PrBatchItemStatus[] = ['대기', '수정완료', '반환', '보류'];
const ITEM_KINDS: PrBatchItemKind[] = ['기본기능', '수정사항 연동', '개별 PR'];

const STATUS_CLS: Record<PrBatchItemStatus, string> = {
  대기: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/15 dark:bg-slate-700/75 dark:text-slate-300 dark:ring-slate-500/25',
  수정완료: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25',
  반환: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-400/25',
  보류: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25',
};

const EMPTY: PrBatchItemCreate = {
  item_kind: '개별 PR', kac_pr_no: '', lm_pr_no: '', title: '',
  agreed_content: '', actual_fix: '', verify_method: '', item_status: '대기',
};

interface Props {
  batchId: number;
  version: string;
  items: PrBatchItem[];
  verificationCount: (itemId: number) => number;
  onChanged: () => void;
  readOnly?: boolean;
}

export function PrBatchItemTable({ batchId, version, items, verificationCount, onChanged, readOnly = false }: Props) {
  const [newRow, setNewRow] = useState<PrBatchItemCreate | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [editData, setEditData] = useState<Partial<PrBatchItemCreate>>({});
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const catalogInput = useRef<HTMLInputElement>(null);
  const [showPicker, setShowPicker] = useState(false);
  const addToast = useUIStore(s => s.addToast);
  const runCatalogImport = usePrCatalogImport(batchId, onChanged);

  const importing = useRef(false); // 반영이 끝나기 전에 다른 엑셀을 또 올려 두 요청이 겹치지 않게
  const importCatalog = async (file?: File) => {
    if (!file || importing.current) return;
    importing.current = true;
    try { await runCatalogImport(file); }
    finally { importing.current = false; if (catalogInput.current) catalogInput.current.value = ''; }
  };

  const cellInput = `w-full ${PR_INPUT.replace('h-[32px]', 'h-[28px]').replace('px-2.5 ', 'px-2 ').replace('text-[12.5px]', 'text-[12px]')}`;

  const saveNew = async () => {
    if (!newRow?.title) return;
    try {
      await prBatchApi.addItem(batchId, newRow);
      setNewRow(null);
      addToast('PR 항목이 추가되었습니다', 'success');
      onChanged();
    } catch { addToast('저장에 실패했습니다', 'error'); }
  };

  const saveEdit = async (id: number) => {
    try {
      await prBatchApi.updateItem(id, editData);
      setEditId(null);
      setEditData({});
      addToast('수정되었습니다', 'success');
      onChanged();
    } catch { addToast('저장에 실패했습니다', 'error'); }
  };

  const deleteItem = async (id: number) => {
    const records = verificationCount(id);
    const warn = records ? `\n\n이 PR에 검증 기록 ${records}건이 있습니다. 내 기록과 보고서는 함께 영구 삭제되며 되돌릴 수 없습니다. 다른 근무자의 기록이 있으면 삭제되지 않습니다.` : '';
    if (!confirm(`이 PR 항목을 삭제하시겠습니까?${warn}`)) return;
    try {
      await prBatchApi.deleteItem(id);
      addToast('삭제되었습니다', 'success');
      onChanged();
    } catch (err) {
      const detail = (err as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
      addToast(typeof detail === 'string' ? detail : '삭제에 실패했습니다', 'error');
    }
  };

  const addFromIssues = async (issues: IssueListItem[]) => {
    const rows = issues.map((issue, index) => ({
      item_kind: '개별 PR' as PrBatchItemKind, kac_pr_no: issue.kac_pr_no, lm_pr_no: issue.lm_pr_no, title: issue.title,
      issue_id: issue.id, item_status: '대기' as PrBatchItemStatus, sort_order: items.length + index,
    }));
    try {
      await prBatchApi.addItemsBulk(batchId, rows);
      addToast(`PR 항목 ${rows.length}건을 가져왔습니다`, 'success');
      setShowPicker(false); onChanged();
    } catch { addToast('가져오기에 실패했습니다', 'error'); }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
          PR 항목 <span className="font-normal tabular-nums text-slate-500 dark:text-slate-400">({items.length})</span>
        </span>
        {!readOnly && items.length > 0 && (
          <PrBatchItemActions
            onExcel={() => catalogInput.current?.click()}
            onPick={() => setShowPicker(true)}
            onAdd={() => setNewRow({ ...EMPTY })}
          />
        )}
        <input ref={catalogInput} type="file" accept=".xlsx,.xlsm" className="hidden" onChange={e => void importCatalog(e.target.files?.[0])} />
      </div>

      {/* 신규 행 입력 */}
      {newRow && (
        <div className="grid grid-cols-12 items-center gap-1.5 rounded-xl border border-blue-300 bg-blue-50/60 p-2.5 dark:border-sky-400/40 dark:bg-sky-500/10 v2:rounded-md v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)]">
          <div className="col-span-2">
            <select className={cellInput} value={newRow.item_kind} onChange={e => setNewRow(r => ({ ...r!, item_kind: e.target.value as PrBatchItemKind }))}>
              {ITEM_KINDS.map(k => <option key={k}>{k}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <input className={cellInput} placeholder="KAC PR번호" value={newRow.kac_pr_no ?? ''} onChange={e => setNewRow(r => ({ ...r!, kac_pr_no: e.target.value }))} />
          </div>
          <div className="col-span-2">
            <input className={cellInput} placeholder="제작사 PR번호" value={newRow.lm_pr_no ?? ''} onChange={e => setNewRow(r => ({ ...r!, lm_pr_no: e.target.value }))} />
          </div>
          <div className="col-span-3">
            <input className={cellInput} placeholder="제목 *" value={newRow.title} onChange={e => setNewRow(r => ({ ...r!, title: e.target.value }))} />
          </div>
          <div className="col-span-1">
            <select className={cellInput} value={newRow.item_status} onChange={e => setNewRow(r => ({ ...r!, item_status: e.target.value as PrBatchItemStatus }))}>
              {ITEM_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="col-span-2 flex justify-end gap-1">
            <button type="button" onClick={() => setNewRow(null)} className={PR_BTN_SM.replace('px-2.5 ', 'px-2 ')}>취소</button>
            <button type="button" onClick={() => void saveNew()} className={PR_PRIMARY_SM.replace('px-2.5 ', 'px-2 ')}>저장</button>
          </div>
        </div>
      )}

      {items.length === 0 && !newRow && (
        <PrBatchItemEmpty onExcel={() => catalogInput.current?.click()} onPick={() => setShowPicker(true)} onAdd={() => setNewRow({ ...EMPTY })} />
      )}

      {items.length > 0 && (
        <div className={`${PR_CARD} overflow-hidden`}>
          <div className="grid grid-cols-12 gap-2 border-b border-slate-200/90 bg-slate-50/90 px-3.5 py-2 text-[11.5px] font-semibold text-slate-600 dark:border-slate-700/85 dark:bg-slate-800/80 dark:text-slate-300 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
            <div className="col-span-2">KAC PR번호</div>
            <div className="col-span-2">제작사 PR번호</div>
            <div className="col-span-4">제목</div>
            <div className="col-span-2">수정 상태</div>
            <div className="col-span-2 text-right">작업</div>
          </div>

          <div className="divide-y divide-slate-200/75 dark:divide-slate-800 v2:divide-[var(--v2-line-soft)]">
            {items.map((item, idx) => (
              <div key={item.id} className={idx % 2 === 1 ? 'bg-slate-50/40 dark:bg-slate-800/25 v2:bg-transparent' : ''}>
                <div className="grid grid-cols-12 items-center gap-2 px-3.5 py-2 transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/60 v2:hover:bg-[var(--v2-hover)]">
                  <div className="col-span-2 truncate font-mono text-[12px] font-semibold text-blue-700 dark:text-sky-300 v2:text-[var(--v2-accent)]">
                    {editId === item.id
                      ? <input className={cellInput} value={editData.kac_pr_no ?? item.kac_pr_no ?? ''} onChange={e => setEditData(d => ({ ...d, kac_pr_no: e.target.value }))} />
                      : (item.kac_pr_no || (item.item_kind !== '개별 PR' ? <span className="font-sans text-slate-700 dark:text-slate-200">{item.item_kind}</span> : '-'))}
                  </div>
                  <div className="col-span-2 truncate font-mono text-[11.5px] text-slate-600 dark:text-slate-300">
                    {editId === item.id
                      ? <input className={cellInput} value={editData.lm_pr_no ?? item.lm_pr_no ?? ''} onChange={e => setEditData(d => ({ ...d, lm_pr_no: e.target.value }))} />
                      : (item.lm_pr_no || '-')}
                  </div>
                  <div
                    className="col-span-4 cursor-pointer truncate text-[12.5px] font-medium text-slate-800 dark:text-slate-100"
                    role={editId === item.id ? undefined : 'button'}
                    tabIndex={editId === item.id ? undefined : 0}
                    aria-expanded={editId === item.id ? undefined : expandedId === item.id}
                    onKeyDown={e => { if (editId !== item.id && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setExpandedId(expandedId === item.id ? null : item.id); } }}
                    onClick={() => { if (editId !== item.id) setExpandedId(expandedId === item.id ? null : item.id); }}
                  >
                    {editId === item.id
                      ? <input className={cellInput} value={editData.title ?? item.title} onChange={e => setEditData(d => ({ ...d, title: e.target.value }))} />
                      : item.title}
                  </div>
                  <div className="col-span-2">
                    {editId === item.id ? (
                      <select className={cellInput} value={editData.item_status ?? item.item_status}
                        onChange={e => setEditData(d => ({ ...d, item_status: e.target.value as PrBatchItemStatus }))}>
                        {ITEM_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    ) : (
                      <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${STATUS_CLS[item.item_status]}`}>
                        {item.item_status}
                      </span>
                    )}
                  </div>
                  <div className="col-span-2 flex justify-end gap-1.5 whitespace-nowrap text-[12px]">
                    {!readOnly && (editId === item.id ? (
                      <>
                        <button type="button" onClick={() => void saveEdit(item.id)} className="rounded px-1.5 py-0.5 font-semibold text-blue-600 hover:bg-blue-50 dark:text-sky-400 dark:hover:bg-sky-500/15">저장</button>
                        <button type="button" onClick={() => { setEditId(null); setEditData({}); }} className="rounded px-1.5 py-0.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">취소</button>
                      </>
                    ) : (
                      <>
                        <button type="button" onClick={() => { setEditId(item.id); setEditData({}); }} className="rounded px-1.5 py-0.5 text-slate-600 transition hover:bg-slate-100 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-sky-300">편집</button>
                        <button type="button" onClick={() => void deleteItem(item.id)} className="rounded px-1.5 py-0.5 text-slate-500 transition hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-500/15 dark:hover:text-red-300">삭제</button>
                      </>
                    ))}
                  </div>
                </div>

                {/* 확장: 합의내용 / 실제수정 / PR 상세 내용 */}
                {expandedId === item.id && editId !== item.id && <PrBatchItemDetail item={item} />}
              </div>
            ))}
          </div>
        </div>
      )}

      {showPicker && (
        <PrBatchIssuePicker
          version={version}
          excludeIssueIds={items.map(i => i.issue_id).filter((id): id is number => id != null)}
          onAdd={addFromIssues}
          onClose={() => setShowPicker(false)}
        />
      )}
    </div>
  );
}
