// SkyNet 키워드 알림 (작업 040) — 받은 알림을 상자로 넘기고, 이 PC 의 SkyWatch 창끼리 "닫음"·"한 번만 울림"을 맞춘다.
// 닫음: BroadcastChannel 'sw-skynet-alert' + localStorage['sw-skynet-alert-closed:<사용자id>'](닫은 최대 알림 번호, 같은 사용자 창끼리만).
// 한 번 울림: localStorage['sw-skynet-alert-ring:<sound|win>:<알림번호>'] 에 창ID 를 쓰고 150ms 뒤 자기 것이 남은 창만.
// 소리는 오디오가 준비된(이 창에서 클릭·키 입력이 있었던) 창만 자리를 다툰다 (utils/fx/idleBus 방식).
import type { SkynetAlert } from '../types/skynet';

const CHANNEL = 'sw-skynet-alert';
const CLOSED_KEY = 'sw-skynet-alert-closed';
const RING_KEY = 'sw-skynet-alert-ring';
const RING_AT_KEY = 'sw-skynet-alert-ring-at';
const WIN_ID = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const incoming = new Set<(a: SkynetAlert) => void>();
let channel: BroadcastChannel | null | undefined;
function getChannel(): BroadcastChannel | null {
  if (channel === undefined) {
    try { channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL); } catch { channel = null; }
  }
  return channel;
}

/** WebSocket 으로 받은 알림을 이 창의 상자에 넘긴다 */
export function pushAlert(a: SkynetAlert): void {
  incoming.forEach(cb => cb(a));
}

export function onAlert(cb: (a: SkynetAlert) => void): () => void {
  incoming.add(cb);
  return () => { incoming.delete(cb); };
}

const closedKey = (userId: number) => `${CLOSED_KEY}:${userId}`;

/** 이 PC 에서 이 사용자가 닫은 최대 알림 번호 — 사용자마다 따로(교대 다음 근무자는 자기 상자를 받는다) */
export function closedMax(userId: number): number {
  try { return Number(localStorage.getItem(closedKey(userId))) || 0; } catch { return 0; }
}

/** 상자를 닫았다 — maxId 이하 알림은 이 PC 의 같은 사용자 창 상자에서도 닫힌다 */
export function postClosed(userId: number, maxId: number): void {
  if (maxId <= closedMax(userId)) return;
  try { localStorage.setItem(closedKey(userId), String(maxId)); } catch { /* 저장 불가 */ }
  try { getChannel()?.postMessage({ closed: maxId, user: userId }); } catch { /* 다른 창은 storage 이벤트로 */ }
}

export function onClosed(userId: number, cb: (maxId: number) => void): () => void {
  const ch = getChannel();
  const onMessage = (e: MessageEvent) => {
    if (typeof e.data?.closed === 'number' && e.data?.user === userId) cb(e.data.closed);
  };
  const onStorage = (e: StorageEvent) => { if (e.key === closedKey(userId)) cb(Number(e.newValue) || 0); };
  ch?.addEventListener('message', onMessage);
  window.addEventListener('storage', onStorage);
  return () => {
    ch?.removeEventListener('message', onMessage);
    window.removeEventListener('storage', onStorage);
  };
}

/** 이 알림의 role(sound|win)을 이 창이 맡는가 — 알림·역할마다 따로 자리를 잡아 같은 PC 창 여럿 중 한 창만 true.
 *  키 sw-skynet-alert-ring:<role>:<알림번호> 에 창 ID 를 쓰고 150ms 뒤 자기 것이 남은 창만. 저장 불가 PC 는 각 창 */
export async function claimRing(alertId: number, role: 'sound' | 'win'): Promise<boolean> {
  const key = `${RING_KEY}:${role}:${alertId}`;
  try {
    const cur = localStorage.getItem(key);
    if (cur && cur !== WIN_ID) return false;
    localStorage.setItem(key, WIN_ID);
  } catch { return true; }
  await new Promise(r => setTimeout(r, 150));
  let won = true;
  try { won = localStorage.getItem(key) === WIN_ID; } catch { /* 저장 불가 */ }
  // 1분 뒤 자리 키를 지운다(같은 알림은 다시 오지 않음, 저장 공간 정리)
  if (won) setTimeout(() => { try { localStorage.removeItem(key); } catch { /* 무시 */ } }, 60_000);
  return won;
}

/** 같은 1분 안에 이미 울렸으면 false, 아니면 지금 울린 것으로 적고 true */
export function takeSoundSlot(): boolean {
  const now = Date.now();
  try {
    if (now - (Number(localStorage.getItem(RING_AT_KEY)) || 0) < 60_000) return false;
    localStorage.setItem(RING_AT_KEY, String(now));
  } catch { /* 저장 불가 */ }
  return true;
}
