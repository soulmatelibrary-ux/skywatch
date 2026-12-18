// 카드 분류·상태 고르기 목록 (작업 042). 저장된 카드는 그대로 두고, 고르는 목록에서만 거른다.
import type { CardCategory, CardStatusItem } from '../types/log';

/** 근무일지 전달·메모 전용 분류 — 서버(card_memo_service.MEMO_CATEGORY)가 이름으로 찾으므로 끄지 않고 목록에서만 뺀다. */
export const MEMO_CATEGORY_NAME = '전달사항';
/** 고르는 목록에서 뺀 상태 — 예전 카드의 이름표 표시는 그대로. */
const HIDDEN_STATUS_KEYS = ['cancelled'];

/** 활성 분류(전달사항 제외). 지금 값이 목록 밖이면 그 분류도 남겨 선택이 풀리지 않게 한다. */
export function pickableCategories(list: CardCategory[], currentId?: number | null): CardCategory[] {
  return list.filter(c => c.id === currentId || (c.is_active && c.name !== MEMO_CATEGORY_NAME));
}

/** 취소를 뺀 상태. 지금 값이 취소면 그대로 남긴다. */
export function pickableStatuses(list: CardStatusItem[], current?: string | null): CardStatusItem[] {
  return list.filter(s => s.key === current || !HIDDEN_STATUS_KEYS.includes(s.key));
}
