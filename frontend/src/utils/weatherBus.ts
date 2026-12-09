// 날씨 저장 알림 (작업 022) — 저장한 창(근무일지 쓰기·업무일지 작성 새 창)에서 상단 바가 있는 메인 창으로.
// 같은 창은 window 이벤트, 다른 창은 BroadcastChannel(없으면 localStorage storage 이벤트). 알림마다 id 를 붙여 두 번 받지 않는다.
import { WEATHER_SAVED_EVENT } from './weatherCodes';

export interface WeatherSaved {
  id: string;
  date: string;
  shift: string;
  /** 새로 넣은 마지막 날씨 — 있으면 상단 바가 한 번 재생, 없으면(지우기) 아이콘만 갱신 */
  code?: string;
}

const CHANNEL = 'skywatch-weather';
const STORAGE_KEY = 'sw-weather-saved';
const CLAIM_KEY = 'sw-weather-fx-claim';

let channel: BroadcastChannel | null | undefined;
function getChannel(): BroadcastChannel | null {
  if (channel === undefined) {
    try { channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL); } catch { channel = null; }
  }
  return channel;
}

export function announceWeatherSaved(detail: Omit<WeatherSaved, 'id'>): void {
  const msg: WeatherSaved = { ...detail, id: `${Date.now()}-${Math.random().toString(36).slice(2)}` };
  window.dispatchEvent(new CustomEvent<WeatherSaved>(WEATHER_SAVED_EVENT, { detail: msg }));
  const ch = getChannel();
  try {
    if (ch) ch.postMessage(msg);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(msg));
  } catch { /* 다른 창 알림 실패: 그 창은 포커스·5분 주기로 아이콘만 갱신 */ }
}

/** 이 창·다른 창의 날씨 저장 알림을 받는다. 같은 id 는 한 번만. 해제 함수를 돌려준다. */
export function onWeatherSaved(cb: (d: WeatherSaved) => void): () => void {
  const seen = new Set<string>();
  const take = (d: WeatherSaved | null | undefined) => {
    if (!d || typeof d.id !== 'string' || seen.has(d.id)) return;
    seen.add(d.id);
    cb(d);
  };
  const onLocal = (e: Event) => take((e as CustomEvent<WeatherSaved>).detail);
  const onMessage = (e: MessageEvent) => take(e.data as WeatherSaved);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    try { take(JSON.parse(e.newValue) as WeatherSaved); } catch { /* 깨진 값 무시 */ }
  };
  const ch = getChannel();
  window.addEventListener(WEATHER_SAVED_EVENT, onLocal);
  ch?.addEventListener('message', onMessage);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(WEATHER_SAVED_EVENT, onLocal);
    ch?.removeEventListener('message', onMessage);
    window.removeEventListener('storage', onStorage);
  };
}

/** 메인 창이 여러 개여도 한 저장에 효과는 한 창만 — 먼저 가져간 창이 재생한다 (저장 불가 PC 는 각 창 판단) */
export function claimWeatherFx(id: string): boolean {
  try {
    if (localStorage.getItem(CLAIM_KEY) === id) return false;
    localStorage.setItem(CLAIM_KEY, id);
  } catch { /* 저장 불가 */ }
  return true;
}
