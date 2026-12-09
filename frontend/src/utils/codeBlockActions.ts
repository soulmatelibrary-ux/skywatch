// 보기 화면 코드 칸 단추 (작업 028) — [복사]·[줄 번호 끄기/켜기]. 문서 전체 클릭 위임이라 보기 9곳 어디서나 같다.
// 줄 번호 켬/끔은 PC 마다 한 번(localStorage 'sw-code-ln' = 'off'), <html> 클래스 sw-ln-off 하나로 모든 칸이 같이 바뀐다.
const LN_KEY = 'sw-code-ln';
const root = () => document.documentElement;
const lnOff = () => root().classList.contains('sw-ln-off');
export const lnButtonText = () => (lnOff() ? '줄 번호 켜기' : '줄 번호 끄기');

function applyLn(off: boolean): void {
  root().classList.toggle('sw-ln-off', off);
  document.querySelectorAll('.sw-code-ln-btn').forEach(b => { b.textContent = lnButtonText(); });
}
function readLn(): boolean {
  try { return localStorage.getItem(LN_KEY) === 'off'; } catch { return false; }
}

/** 코드 글자만 복사. http 내부망은 clipboard API 가 없으니 숨긴 textarea + execCommand 로 대신한다 */
export async function copyCodeText(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* 아래 방법으로 */ }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
  const prev = document.activeElement as HTMLElement | null;
  document.body.appendChild(ta);
  ta.select();
  let ok: boolean;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  prev?.focus?.();
  return ok;
}

let live: HTMLElement | null = null;
function say(msg: string): void {
  if (!live) {
    live = document.createElement('div');
    live.setAttribute('role', 'status');
    live.setAttribute('aria-live', 'polite');
    live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;';
    document.body.appendChild(live);
  }
  live.textContent = msg;
}

const timers = new WeakMap<HTMLElement, number>();
async function onCopy(btn: HTMLElement): Promise<void> {
  const code = btn.closest('.sw-code')?.querySelector('code');
  const ok = await copyCodeText(code?.textContent ?? '');
  const label = btn.querySelector('span');
  if (!label) return;
  btn.dataset.state = ok ? 'ok' : 'fail';
  label.textContent = ok ? '✓ 복사됨' : '복사 못 함 (끌어서 Ctrl+C)';
  say(ok ? '코드를 복사했습니다' : '복사하지 못했습니다. 칸 안 글자를 끌어 선택해 Ctrl+C 를 누르세요');
  window.clearTimeout(timers.get(btn));
  timers.set(btn, window.setTimeout(() => { delete btn.dataset.state; label.textContent = '복사'; }, ok ? 1500 : 3000));
}

let installed = false;
/** 앱 시작 때 한 번. 캡처 단계에서 받아 카드 펼치기 등 바깥 클릭 처리로 번지지 않게 한다 */
export function installCodeBlockActions(): void {
  if (installed) return;
  installed = true;
  applyLn(readLn());
  document.addEventListener('click', e => {
    const t = e.target as Element | null;
    const btn = t?.closest?.<HTMLElement>('.sw-code-copy, .sw-code-ln-btn');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    if (btn.classList.contains('sw-code-copy')) { void onCopy(btn); return; }
    const off = !lnOff();
    applyLn(off);
    try { localStorage.setItem(LN_KEY, off ? 'off' : 'on'); } catch { /* 이 창에서만 바뀐다 */ }
  }, true);
  // 다른 창에서 바꾸면 열린 창도 따라간다
  window.addEventListener('storage', e => { if (e.key === LN_KEY) applyLn(readLn()); });
}
