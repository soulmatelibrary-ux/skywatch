// 상단 바 효과 설정 (작업 018) — PC별 localStorage. 저장이 막힌 PC 는 이번 창에서만 적용(try/catch).

export const FX_OFF_KEY = 'sw-fx-off';
export const FX_PLAYED_KEY = 'sw-fx-played-day';

function lsGet(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

function lsSet(key: string, value: string | null) {
  try {
    if (value == null) localStorage.removeItem(key); else localStorage.setItem(key, value);
  } catch { /* 저장 불가 PC: 이번 창만 */ }
}

/** 끄기 값을 바꾸면 같은 창(상단 바·일지 창·관리 화면)도 바로 알도록 storage 이벤트를 직접 보낸다 — 다른 창은 브라우저가 보냄 (작업 023) */
function lsSetNotify(key: string, value: string | null) {
  lsSet(key, value);
  try { window.dispatchEvent(new StorageEvent('storage', { key })); } catch { /* 옛 브라우저: 새로 고침 때 반영 */ }
}

/** 끄기 — 이 PC 의 모든 창, 다음 날에도 유지 */
export const isFxOff = () => lsGet(FX_OFF_KEY) === '1';
export const setFxOff = (off: boolean) => lsSetNotify(FX_OFF_KEY, off ? '1' : null);

/** 자동 재생은 PC당 하루(KST) 한 번 — 그날 처음 연 창만 */
export const playedOn = (day: string) => lsGet(FX_PLAYED_KEY) === day;
export const markPlayed = (day: string) => lsSet(FX_PLAYED_KEY, day);

/** 일지 창 효과 끄기 (작업 023) — 관리 → 상단 바 효과 "일지 창에서도 재생"(이 PC, 기본 켜짐). 상단 바 끄기(sw-fx-off)여도 재생 안 함 */
export const LOG_FX_OFF_KEY = 'sw-log-fx-off';
export const isLogFxOff = () => lsGet(LOG_FX_OFF_KEY) === '1';
export const setLogFxOff = (off: boolean) => lsSetNotify(LOG_FX_OFF_KEY, off ? '1' : null);

/** 이 창(탭)에서 마지막으로 자동 재생을 시도한 일지 — 같은 일지가 다시 그려져도(카드 이동·전체수정 뒤·F5) 다시 재생하지 않는다.
 *  보기 새 창은 연 창의 sessionStorage 를 복사해 받으므로 새 창(-popup 주소)·메인 창을 나눠 적는다 */
const LOG_FX_LAST_KEY = 'sw-log-fx-last';
const logFxMark = (id: number) => `${location.pathname.endsWith('-popup') ? 'popup' : 'main'}#${id}`;
export function logFxSeen(id: number): boolean {
  try { return sessionStorage.getItem(LOG_FX_LAST_KEY) === logFxMark(id); } catch { return false; }
}
export function markLogFxSeen(id: number) {
  try { sessionStorage.setItem(LOG_FX_LAST_KEY, logFxMark(id)); } catch { /* 저장 불가: 이 화면이 다시 그려지면 또 재생될 수 있음 */ }
}

export function prefersReducedMotion(): boolean {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

/** 상단 바 header 에 붙이는 클래스 — 효과 층(.sw-fx-layer, 첫 자식)을 뺀 자식을 relative 로 올려 글자·버튼이 효과 위에 오게 한다.
 *  fixed 팝업(비밀번호 변경 등)은 건드리지 않는다. 바에 쌓임 맥락(isolation)을 만들지 않아 팝업 겹침 순서도 그대로다. */
export const BAR_FX_HOST = '[&>*:not(.sw-fx-layer,.fixed)]:relative';

/** 자리 비움 화면 효과 끄기 (작업 031) — 관리 → 상단 바 효과, 이 PC·기본 켜짐. 상단 바 끄기(sw-fx-off)와 서로 영향 없음 */
export const IDLE_FX_OFF_KEY = 'sw-idle-fx-off';
export const isIdleFxOff = () => lsGet(IDLE_FX_OFF_KEY) === '1';
export const setIdleFxOff = (off: boolean) => lsSetNotify(IDLE_FX_OFF_KEY, off ? '1' : null);
