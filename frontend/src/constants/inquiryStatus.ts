// 문의사항 진행상태 (작업 042) — 거르기·표 안 바로 고치기 공용. 서버 core/constants.INQUIRY_STATUS_LABELS 와 같은 목록.
export const INQUIRY_STATUSES = [
  { value: 'completed', label: '완료', color: 'green' },
  { value: 'in_progress', label: '진행중', color: 'blue' },
  { value: 'pr_registered', label: 'PR등록', color: 'purple' },
  { value: 'tracking', label: '추적관찰', color: 'yellow' },
];

/** 예전 기록 표시용 (고르는 목록에는 없음). */
const LEGACY = [{ value: 'pr_duplicate', label: 'PR중복', color: 'orange' }];

const ALL = [...INQUIRY_STATUSES, ...LEGACY];

export function inquiryStatusLabel(value: string): string {
  return ALL.find(s => s.value === value)?.label ?? value;
}

export function inquiryStatusColor(value: string): string {
  return ALL.find(s => s.value === value)?.color ?? 'gray';
}

/** 고르는 목록. 지금 값이 예전 상태면 그 값도 남긴다. */
export function inquiryStatusOptions(current?: string | null) {
  const legacy = LEGACY.find(s => s.value === current);
  return legacy ? [...INQUIRY_STATUSES, legacy] : INQUIRY_STATUSES;
}
