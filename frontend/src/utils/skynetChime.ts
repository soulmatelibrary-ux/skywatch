// SkyNet 키워드 문서 알림 소리 (작업 040) — 외부 파일 없이 Web Audio 로 두 음(880Hz → 1175Hz, 약 0.35초)을 만든다.
// 브라우저는 사용자 입력 전 소리를 막으므로, 이 창에서 처음 마우스·키 입력이 있을 때 AudioContext 를 만들어 둔다.
type AudioCtor = typeof AudioContext;
let ctx: AudioContext | null = null;
let armed = false;

function make(): AudioContext | null {
  if (ctx) return ctx;
  const C: AudioCtor | undefined = window.AudioContext
    ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
  if (!C) return null;
  try { ctx = new C(); } catch { ctx = null; }
  return ctx;
}

/** 처음 입력 때 소리 잠금을 푼다(한 번만 건다) */
export function armChime(): void {
  if (armed) return;
  armed = true;
  const unlock = () => {
    const c = make();
    if (c?.state === 'suspended') c.resume().catch(() => {});
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}

/** 이 창에서 소리를 낼 수 있는가(클릭·키 입력으로 소리 잠금이 풀린 창) — 소리 담당 창은 이 중에서만 고른다 */
export function chimeReady(): boolean {
  return ctx?.state === 'running';
}

function tone(c: AudioContext, freq: number, start: number, len: number): void {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(0.18, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + len);
  osc.connect(gain).connect(c.destination);
  osc.start(start);
  osc.stop(start + len + 0.02);
}

/** 두 음을 한 번 울린다. fromClick 이면(소리 들어보기 버튼) 그 누름으로 잠금도 푼다. 막혀 있으면 조용히 건너뜀 */
export function playChime(fromClick = false): void {
  const c = fromClick ? make() : ctx;
  if (!c) return;
  const go = () => {
    const t = c.currentTime + 0.02;
    tone(c, 880, t, 0.12);
    tone(c, 1175, t + 0.15, 0.18);
  };
  if (c.state === 'running') go();
  else if (fromClick) c.resume().then(go).catch(() => {});
}
