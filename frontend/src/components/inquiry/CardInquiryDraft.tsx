// 업무일지 작성 창 카드: 문의 분류면 "문의사항에도 등록" 상자 (작업 038 — 근무일지 새 카드와 같은 상자).
// 칸 값은 카드(WriteCard.inquiry)에 실어 일지 저장 때 함께 보낸다.
import { useEffect } from 'react';
import { useInquiryDraft } from '../../hooks/useInquiryDraft';
import type { ShiftInquiryDraft } from '../../types/shiftLog';
import { InquiryDraftBox } from '../shiftlog/InquiryDraftBox';

interface Props {
  /** 카드가 완료가 아니면 문의사항도 진행중 */
  pending: boolean;
  onChange: (draft: ShiftInquiryDraft) => void;
}

export function CardInquiryDraft({ pending, onChange }: Props) {
  const inquiry = useInquiryDraft(true);
  useEffect(() => {
    onChange(inquiry.draft);
    // onChange 는 매 렌더 새 함수 — 칸 값이 바뀔 때만 카드에 싣는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inquiry.draft]);
  return <InquiryDraftBox draft={inquiry.draft} onChange={inquiry.set} categories={inquiry.categories} pending={pending} />;
}
