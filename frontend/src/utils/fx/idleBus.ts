// 자리 비움 화면 효과 (작업 031) — 이 PC 의 SkyWatch 창 사이 "입력 있음" 알림과 재생 자리 잡기.
// 같은 창은 바로 부르고, 다른 창은 BroadcastChannel(없으면 localStorage storage 이벤트)로 5초에 한 번만 알린다.
const CHANNEL = 'sw-activity';
const LAST_KEY = 'sw-last-input';
const OWNER_KEY = 'sw-idle-fx-owner';
const SEND_GAP_MS = 5000;
const OWNER_TTL_MS = 20000;
const WIN_ID = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const local = new Set<() => void>();
let lastSent = 0;
let channel: BroadcastChannel | null | undefined;
function getChannel(): BroadcastChannel | null {
  if (channel === undefined) {
    try { channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL); } catch { channel = null; }
  }
  return channel;
}

/** 이 창에서 마우스·키·휠·스크롤·터치가 있었다 — 같은 창은 바로, 다른 창은 첫 입력을 바로 보내고 그 뒤 5초 동안은 모아서 건너뜀 */
export function noteActivity(): void {
  local.forEach(cb => cb());
  const now = Date.now();
  if (now - lastSent < SEND_GAP_MS) return;
  lastSent = now;
  const ch = getChannel();
  try {
    if (ch) ch.postMessage(now);
    else localStorage.setItem(LAST_KEY, String(now));
  } catch { /* 다른 창 알림 실패: 그 창은 제 입력만 센다 */ }
}

/** 이 창·다른 SkyWatch 창의 입력을 받는다. 해제 함수를 돌려준다 */
export function onActivity(cb: () => void): () => void {
  const ch = getChannel();
  const onMessage = () => cb();
  const onStorage = (e: StorageEvent) => { if (e.key === LAST_KEY) cb(); };
  local.add(cb);
  ch?.addEventListener('message', onMessage);
  window.addEventListener('storage', onStorage);
  return () => {
    local.delete(cb);
    ch?.removeEventListener('message', onMessage);
    window.removeEventListener('storage', onStorage);
  };
}

function readOwner(): { id: string; at: number } | null {
  try { return JSON.parse(localStorage.getItem(OWNER_KEY) ?? 'null'); } catch { return null; }
}

/** 메인 창 둘이 함께 10분을 넘겨도 한 창만 — 먼저 자리를 잡은 창이 재생한다(20초 지나면 만료). 저장 불가 PC 는 각 창 판단 */
export function claimIdleOwner(): boolean {
  const o = readOwner();
  if (o && o.id !== WIN_ID && Date.now() - o.at < OWNER_TTL_MS) return false;
  try { localStorage.setItem(OWNER_KEY, JSON.stringify({ id: WIN_ID, at: Date.now() })); } catch { /* 저장 불가 */ }
  return true;
}

export function releaseIdleOwner(): void {
  if (readOwner()?.id !== WIN_ID) return;
  try { localStorage.removeItem(OWNER_KEY); } catch { /* 저장 불가 */ }
}
