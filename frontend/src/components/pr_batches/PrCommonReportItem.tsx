import { useRef, useState } from 'react';
import { prBatchApi } from '../../services/api/prBatchApi';
import type { PrBatchItem, PrVerification, PrVerificationDetail } from '../../types/prBatch';
import { PR_BTN_SM, PR_CARD, PR_DANGER_BTN, PR_PRIMARY_SM } from '../issues/PrSectionBar';
import { PrVerificationReportView } from './PrVerificationReportView';

const SMALL_BTN = PR_BTN_SM.replace('h-[28px]', 'h-[26px]').replace('px-2.5 ', 'px-2 ').replace('text-[12px]', 'text-[11px]');
const SMALL_DANGER = PR_DANGER_BTN.replace('h-[30px]', 'h-[26px]').replace('px-2.5 ', 'px-2 ').replace('text-[12px]', 'text-[11px]');
const TAG = 'rounded-md bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300';

interface Props {
  label: string;
  item: PrBatchItem | undefined;  // 아직 아무도 안 올렸으면 항목이 없다 (처음 올릴 때 만들어짐)
  rows: PrVerification[];
  meId: number | undefined;
  isAdmin: boolean;
  checked: boolean;
  onCheck: () => void;
  working: boolean;
  onUpload: (file: File) => void;
  onDelete: (v: PrVerification) => void;
  loadDetail: (id: number) => Promise<PrVerificationDetail | null>;
}

// 기본기능·수정사항 연동: 근무자마다 자기 결과서 PDF 를 올린다. PDF 한 파일로 받기에 같이 묶인다.
export function PrCommonReportItem({ label, item, rows, meId, isAdmin, checked, onCheck, working, onUpload, onDelete, loadDetail }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const hasMine = rows.some(v => v.user_id === meId);
  return <section className={`${PR_CARD} overflow-hidden`}>
    <div className="flex items-center gap-2 bg-slate-50/85 px-3.5 py-2 dark:bg-slate-800/70 v2:bg-[var(--v2-panel)]">
      {item
        ? <input type="checkbox" checked={checked} onChange={onCheck} title="일괄 다운로드에 포함" aria-label="보고서 묶음에 포함"
            className="h-3.5 w-3.5 shrink-0 cursor-pointer rounded border-slate-300 accent-blue-600 dark:border-slate-600" />
        : <span className="w-3.5 shrink-0" />}
      <span className={`h-2 w-2 shrink-0 rounded-full ${rows.length ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-slate-300 dark:bg-slate-600'}`} />
      <span className="min-w-0 flex-1 truncate text-[12.5px] font-bold text-blue-700 dark:text-sky-300 v2:text-[var(--v2-accent)]">{label}</span>
      <span className={`shrink-0 text-[11.5px] ${rows.length ? 'font-semibold text-emerald-700 dark:text-emerald-300' : 'text-slate-500 dark:text-slate-400'}`}>
        {rows.length ? `${rows.length}명 제출` : '제출 전'}</span>
      <button type="button" disabled={working} onClick={() => fileInput.current?.click()} className={hasMine ? PR_BTN_SM : PR_PRIMARY_SM}
        title="내가 작성한 결과서 PDF를 올립니다. 다시 올리면 내 것만 바뀝니다.">
        {hasMine ? '내 PDF 다시 올리기' : '내 결과서 PDF 올리기'}</button>
      <input ref={fileInput} type="file" accept=".pdf,application/pdf" className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) onUpload(f); e.target.value = ''; }} />
    </div>
    {rows.length === 0
      ? <p className="border-t border-slate-200/75 px-3.5 py-2 text-[12px] text-slate-500 dark:border-slate-700/80 dark:text-slate-400 v2:border-[var(--v2-line-soft)]">
          아직 올린 결과서가 없습니다. 각자 작성한 {label} 결과서 PDF를 올려 주세요.</p>
      : rows.map(v => {
        const deletable = v.user_id === meId || isAdmin;
        const canOpen = !v.report_uploaded;  // 화면·엑셀로 만든 예전 기록만 내용 펼치기
        const open = canOpen && openId === v.id;
        return <div key={v.id} className="border-t border-slate-200/75 dark:border-slate-700/80 v2:border-[var(--v2-line-soft)]">
          <div className="flex flex-wrap items-center gap-2 px-3.5 py-2 text-[12px]">
            {canOpen
              ? <button type="button" onClick={() => setOpenId(open ? null : v.id)} aria-expanded={open} title="시험 확인서 내용 보기"
                  className="min-w-16 text-left font-semibold text-slate-700 hover:text-blue-700 dark:text-slate-200 dark:hover:text-sky-300">
                  <span className="mr-1 text-[10px] text-slate-500 dark:text-slate-400">{open ? '▾' : '▸'}</span>{v.user_name}</button>
              : <span className="min-w-16 font-semibold text-slate-700 dark:text-slate-200">{v.user_name}</span>}
            {v.report_uploaded
              ? <span className={TAG} title="근무자가 직접 올린 PDF">PDF</span>
              : v.source_import_id && <span className={TAG} title="엑셀 업로드로 입력">엑셀</span>}
            {v.report_uploaded && <span className="min-w-0 max-w-[22rem] truncate text-[11.5px] text-slate-600 dark:text-slate-300" title={v.report_original_name ?? ''}>
              {v.report_original_name}</span>}
            {v.report_uploaded_at && <span className="font-mono text-[11.5px] tabular-nums text-slate-500 dark:text-slate-400">
              {new Date(v.report_uploaded_at).toLocaleDateString()}</span>}
            <span className="flex-1" />
            {v.report_original_name && <>
              <a href={prBatchApi.verificationReportUrl(v.id)} target="_blank" rel="noreferrer" className="font-medium text-blue-700 hover:underline dark:text-sky-300">보고서 보기</a>
              <a href={prBatchApi.verificationReportUrl(v.id, true)} className={SMALL_BTN}>PDF 받기</a>
            </>}
            {deletable && <button type="button" onClick={() => { if (confirm(`${v.user_name}의 ${label} 결과서를 삭제하시겠습니까?`)) onDelete(v); }}
              className={SMALL_DANGER}>삭제</button>}
          </div>
          {open && <PrVerificationReportView key={`${v.id}:${v.submitted_at ?? ''}`} verificationId={v.id} loadDetail={loadDetail}
            title={`${label} · ${v.user_name ?? ''}`} />}
        </div>;
      })}
  </section>;
}
