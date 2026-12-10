// 건 상세 머리: 출처·번호·배지 + 제목 + 메타 요약 상자 (메인화면 상세 헤더 스타일 통일)
// 작업 024: 메타에서 적용 버전을 뺐다(배포 절이 대신). 전산개발위 건은 "제N호 · 심의 날짜 · [고치기]" + 제목 21/700.
import type { ChangeSetDetail } from '../../../types/changeSet';
import { dshort, setLabel } from '../../../utils/changeSetFormat';
import { noLabel } from '../../../utils/committeeNo';
import { ReviewBadge, SourceChip, TypeBadge } from './ChangeSetChips';
import { LINK, MUTED, STRONG, SUB_BOX, TEXT } from './csStyles';

export function ChangeSetHead({ d, onEdit }: { d: ChangeSetDetail; onEdit?: () => void }) {
  if (d.source === 'committee') {
    const meta = [
      d.meeting_date && `심의 ${d.meeting_date}`,
      d.submit_dept && `${d.submit_dept}${d.submit_date ? ` (제출 ${d.submit_date})` : ''}`,
    ].filter(Boolean).join(' · ');
    return (
      <header className="pb-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          <SourceChip source={d.source} />
          <span className={`text-[13px] font-bold tabular-nums ${STRONG}`}>{d.doc_no ? noLabel(d.doc_no) : '번호 없음'}</span>
          <ReviewBadge result={d.review_result} />
          <TypeBadge type={d.change_type} />
          {onEdit && <button type="button" onClick={onEdit} className={`${LINK} ml-auto text-[12px]`}>정보 고치기</button>}
        </div>
        <h2 className={`text-[20px] font-bold leading-snug tracking-[-0.015em] ${STRONG}`}>{d.title}</h2>
        {meta && <p className={`mt-1 text-[12.5px] tabular-nums ${MUTED}`}>{meta}</p>}
      </header>
    );
  }
  const label = setLabel(d, d.pr_summary?.previous_version);
  return (
    <header>
      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
        <SourceChip source={d.source} />
        <span className={`text-[12.5px] font-bold tabular-nums ${MUTED}`}>{label === '번호 없음' ? '문서번호 없음' : label}</span>
        <TypeBadge type={d.change_type} />
        <ReviewBadge result={d.review_result} />
      </div>
      <h2 className={`text-[18px] font-bold leading-snug ${STRONG}`}>{d.title}</h2>
      <div className={`mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 px-3.5 py-2 text-[12.5px] ${SUB_BOX} ${MUTED}`}>
        {d.meeting_date && <span>회의일 <b className={`font-medium tabular-nums ${TEXT}`}>{dshort(d.meeting_date)}</b></span>}
        <span>변경 <b className={`font-semibold tabular-nums ${TEXT}`}>{d.rows.length}</b>줄</span>
        <span>문서 <b className={`font-semibold tabular-nums ${TEXT}`}>{d.docs.length}</b></span>
      </div>
    </header>
  );
}
