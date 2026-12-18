import { useState } from 'react';
import { prBatchApi } from '../../services/api/prBatchApi';
import type { PrBatchItem, PrVerification, PrVerificationDetail } from '../../types/prBatch';
import { JUDGMENT_CLS } from '../../utils/prBadge';
import { PR_BTN_SM, PR_CARD, PR_DANGER_BTN, PR_PRIMARY_SM } from '../issues/PrSectionBar';
import { PrVerificationReportView } from './PrVerificationReportView';

interface Props {
  item: PrBatchItem;
  rows: PrVerification[];
  meId: number | undefined;
  isAdmin: boolean;
  checked: boolean;
  onCheck: () => void;
  onEdit: () => void;
  onDelete: (v: PrVerification) => void;
  onToggleExclude: (item: PrBatchItem) => void;
  loadDetail: (id: number) => Promise<PrVerificationDetail | null>;
  onSaveCover: (id: number, html: string | null) => Promise<boolean>;
}

export function PrVerificationItem({ item, rows, meId, isAdmin, checked, onCheck, onEdit, onDelete, onToggleExclude, loadDetail, onSaveCover }: Props) {
  const [openId, setOpenId] = useState<number | null>(null);  // 시험 확인서 내용을 펼친 검증 기록
  const hasMine = rows.some(v => v.user_id === meId);
  const excluded = item.exclude_from_rate;
  return <section className={`${PR_CARD} overflow-hidden ${excluded ? 'opacity-60' : ''}`}>
    <div className="flex items-center gap-2 bg-slate-50/85 px-3.5 py-2 dark:bg-slate-800/70 v2:bg-[var(--v2-panel)]">
      <input type="checkbox" checked={checked} onChange={onCheck} title="일괄 다운로드에 포함" aria-label="보고서 묶음에 포함"
        className="h-3.5 w-3.5 shrink-0 cursor-pointer rounded border-slate-300 accent-blue-600 dark:border-slate-600" />
      <span className={`h-2 w-2 shrink-0 rounded-full ${excluded ? 'bg-slate-400 dark:bg-slate-500' : rows.length ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-slate-300 dark:bg-slate-600'}`} />
      <span className={`shrink-0 font-mono text-[12px] font-bold ${excluded ? 'text-slate-500 dark:text-slate-400 line-through' : 'text-blue-700 dark:text-sky-300 v2:text-[var(--v2-accent)]'}`}>{item.item_kind === '개별 PR' ? item.kac_pr_no || item.lm_pr_no || item.item_kind : item.item_kind}</span>
      <span className={`min-w-0 flex-1 truncate text-[12.5px] font-medium ${excluded ? 'text-slate-500 dark:text-slate-400 line-through' : 'text-slate-800 dark:text-slate-100'}`} title={item.title}>{item.title}</span>
      {excluded && (
        <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-inset ring-slate-500/15 dark:bg-slate-700/75 dark:text-slate-300 dark:ring-slate-500/25" title={item.exclude_reason ?? undefined}>
          검증 제외{item.exclude_reason ? ` · ${item.exclude_reason}` : ''}
        </span>
      )}
      {!excluded && <span className={`shrink-0 text-[11.5px] ${rows.length ? 'font-semibold text-emerald-700 dark:text-emerald-300' : 'text-slate-500 dark:text-slate-400'}`}>
        {rows.length ? `${rows.length}명 검증` : '검증 전'}</span>}
      <button type="button" onClick={() => onToggleExclude(item)} className={PR_BTN_SM} title={excluded ? '검증 제외 해제' : '검증률에서 제외'}>
        {excluded ? '제외 해제' : '검증 제외'}</button>
      {!excluded && <button type="button" onClick={onEdit} className={hasMine ? PR_BTN_SM : PR_PRIMARY_SM}>
        {hasMine ? '내 검증 수정' : '내 검증 입력'}</button>}
    </div>
    {rows.length === 0
      ? <p className="border-t border-slate-200/75 px-3.5 py-2 text-[12px] text-slate-500 dark:border-slate-700/80 dark:text-slate-400 v2:border-[var(--v2-line-soft)]">아직 검증한 사람이 없습니다. [내 검증 입력]으로 첫 결과를 남겨 주세요.</p>
      : rows.map(v => {
        const deletable = v.user_id === meId || isAdmin;
        const open = openId === v.id;
        return <div key={v.id} className="border-t border-slate-200/75 dark:border-slate-700/80 v2:border-[var(--v2-line-soft)]">
        <div className="flex flex-wrap items-center gap-2 px-3.5 py-2 text-[12px]">
          <button type="button" onClick={() => setOpenId(open ? null : v.id)} aria-expanded={open} title="시험 확인서 내용 보기"
            className="min-w-16 text-left font-semibold text-slate-700 hover:text-blue-700 dark:text-slate-200 dark:hover:text-sky-300">
            <span className="mr-1 text-[10px] text-slate-500 dark:text-slate-400">{open ? '▾' : '▸'}</span>{v.user_name}</button>
          <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${JUDGMENT_CLS[v.result] ?? JUDGMENT_CLS['미판정']}`}>
            {v.result}</span>
          {v.tested_on && <span className="font-mono text-[11.5px] tabular-nums text-slate-500 dark:text-slate-400">{v.tested_on}</span>}
          {v.source_import_id && <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300" title="엑셀 업로드로 입력">엑셀</span>}
          <span className="flex-1" />
          {v.report_original_name && <>
            <a href={prBatchApi.verificationReportUrl(v.id)} target="_blank" rel="noreferrer" className="font-medium text-blue-700 hover:underline dark:text-sky-300">보고서 보기</a>
            <a href={prBatchApi.verificationReportUrl(v.id, true)} className={PR_BTN_SM.replace('h-[28px]', 'h-[26px]').replace('px-2.5 ', 'px-2 ').replace('text-[12px]', 'text-[11px]')}>PDF 받기</a>
          </>}
          {deletable && <button type="button" onClick={() => { if (confirm(`${v.user_name}의 검증 기록과 보고서를 삭제하시겠습니까?`)) onDelete(v); }}
            className={PR_DANGER_BTN.replace('h-[30px]', 'h-[26px]').replace('px-2.5 ', 'px-2 ').replace('text-[12px]', 'text-[11px]')}>삭제</button>}
        </div>
        {open && <PrVerificationReportView key={`${v.id}:${v.submitted_at ?? ''}`} verificationId={v.id} loadDetail={loadDetail}
          title={`${item.kac_pr_no || item.lm_pr_no || item.item_kind} · ${v.user_name ?? ''}`} onSaveCover={deletable ? onSaveCover : undefined} />}
        </div>;
      })}
  </section>;
}
