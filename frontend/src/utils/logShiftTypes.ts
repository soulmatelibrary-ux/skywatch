// 업무일지 근무 구분 (작업 042) — 작성 머리 막대·일지 정보 수정 창 공용.
export const LOG_SHIFT_TYPES = ['주간', '야간', '주야', '공지'];

/** 고르는 목록. 예전 값(비번·휴가 등)으로 저장된 일지는 그 값도 남겨 수정할 때 바뀌지 않게 한다. */
export function logShiftOptions(current?: string | null): string[] {
  return current && !LOG_SHIFT_TYPES.includes(current) ? [...LOG_SHIFT_TYPES, current] : LOG_SHIFT_TYPES;
}
