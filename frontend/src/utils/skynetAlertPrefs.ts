// SkyNet 키워드 알림 — 이 PC 설정 (작업 040). localStorage 에 두고, 같은 창은 바로·다른 창은 storage 이벤트로 바뀐다.
export const SOUND_OFF_KEY = 'sw-skynet-alert-sound-off';
export const WIN_OFF_KEY = 'sw-skynet-alert-win-off';
export const HINT_OFF_KEY = 'sw-skynet-alert-hint-off';
const KEYS = [SOUND_OFF_KEY, WIN_OFF_KEY, HINT_OFF_KEY];

const listeners = new Set<() => void>();
let version = 0;

export function readFlag(key: string): boolean {
  try { return localStorage.getItem(key) === '1'; } catch { return false; }
}

export function writeFlag(key: string, on: boolean): void {
  try {
    if (on) localStorage.setItem(key, '1');
    else localStorage.removeItem(key);
  } catch { /* 저장 불가 PC: 이번 창에서만 */ }
  bumpPrefs();
}

/** 설정이나 브라우저 알림 권한이 바뀌었다 — 보고 있는 화면을 다시 그린다 */
export function bumpPrefs(): void {
  version += 1;
  listeners.forEach(cb => cb());
}

export function prefsVersion(): number {
  return version;
}

export function subscribePrefs(cb: () => void): () => void {
  const onStorage = (e: StorageEvent) => { if (e.key && KEYS.includes(e.key)) bumpPrefs(); };
  listeners.add(cb);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
}
