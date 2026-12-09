import { useEffect, useState } from 'react';
import type { PrVerificationDetail } from '../../types/prBatch';
import { isRichEmpty } from '../../utils/prRichText';
import { RichContentView } from '../common/RichContentView';
import { PR_BTN_SM } from '../issues/PrSectionBar';
import { PrCoverResultDialog } from './PrCoverResultDialog';
import { COVER_LABEL } from './PrCoverResultField';

interface Props {
  verificationId: number;
  loadDetail: (id: number) => Promise<PrVerificationDetail | null>;
  title: string;
  /** 본인·관리자에게만 넘긴다 — 있으면 '첫 장 검증결과 수정' 버튼이 보인다 */
  onSaveCover?: (id: number, html: string | null) => Promise<boolean>;
}

const when = (value: string | null) => (value ? new Date(value).toLocaleString('ko-KR', { hour12: false }) : null);

// 검증·결과 탭에서 근무자 줄을 눌렀을 때 보이는 '시험 확인서' 내용 (첫 장 검증결과·시험방법·시험결과·비고).
export function PrVerificationReportView({ verificationId, loadDetail, title, onSaveCover }: Props) {
  const [detail, setDetail] = useState<PrVerificationDetail | null | undefined>(undefined);
  const [editingCover, setEditingCover] = useState(false);

  useEffect(() => {
    let alive = true;
    void loadDetail(verificationId).then(d => { if (alive) setDetail(d); });
    return () => { alive = false; };
  }, [verificationId, loadDetail]);

  if (detail === undefined) return <p className="px-3.5 py-2.5 text-[12px] text-slate-500 dark:text-slate-400">시험 확인서를 불러오는 중…</p>;
  if (detail === null) return <p className="px-3.5 py-2.5 text-[12px] text-red-700 dark:text-red-300">시험 확인서를 불러오지 못했습니다.</p>;

  const info = [
    ['판정', detail.result], ['Skyline', detail.skyline_version], ['Adaptation', detail.adaptation_version], ['세그먼트', detail.test_segment],
    ['참석자', detail.attendees], ['시험일자', detail.tested_on], ['시작', when(detail.started_at)], ['종료', when(detail.ended_at)],
  ].filter(([, value]) => value);
  const sections = [[COVER_LABEL, detail.cover_result], ['시험방법', detail.verify_method], ['시험결과', detail.result_summary], ['비고', detail.notes]]
    .filter(([, html]) => !isRichEmpty(html));

  return <div className="space-y-2.5 border-t border-slate-200/75 bg-slate-50/65 px-3.5 py-3 dark:border-slate-700/80 dark:bg-slate-800/45 v2:border-[var(--v2-line-soft)] v2:bg-[var(--v2-bg)]">
    <div className="flex flex-wrap items-center justify-between gap-2">
      {info.length > 0 && <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">
        {info.map(([label, value]) => <span key={label}>{label} <b className="font-semibold text-slate-700 dark:text-slate-200">{value}</b></span>)}
      </p>}
      {onSaveCover && <button type="button" onClick={() => setEditingCover(true)}
        className={PR_BTN_SM.replace('h-[28px]', 'h-[26px]').replace('px-2.5 ', 'px-2 ').replace('text-[12px]', 'text-[11px]')}>{COVER_LABEL} 수정</button>}
    </div>
    {sections.length === 0 && <p className="text-[12px] text-slate-500 dark:text-slate-400">입력된 시험 내용이 없습니다.</p>}
    {sections.map(([label, html]) => <div key={label}>
      <p className="mb-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">{label}</p>
      <RichContentView content={html as string} className="break-words text-[12.5px] text-slate-800 dark:text-slate-200" />
    </div>)}
    {editingCover && onSaveCover && <PrCoverResultDialog title={title} initialHtml={detail.cover_result}
      onSave={async html => {
        const ok = await onSaveCover(verificationId, html);
        const next = ok ? await loadDetail(verificationId) : null;
        if (next) setDetail(next);  // 새 내용으로 다시 보여 준다
        return ok;
      }} onClose={() => setEditingCover(false)} />}
  </div>;
}
