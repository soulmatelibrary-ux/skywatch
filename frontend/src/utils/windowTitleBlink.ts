// 창이 숨겨져 있거나 다른 프로그램이 앞에 있을 때 창 제목에 건수를 보인다 (작업 040).
// 1.5초마다 "(3) SkyNet 키워드 문서" ⇄ 원래 제목, 60초 뒤 멈추고 "(3) 원래 제목" 으로 고정. 창을 보면 바로 원래 제목.
const BLINK_MS = 1500;
const STOP_MS = 60_000;

let base: string | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let stopper: ReturnType<typeof setTimeout> | null = null;
let listening = false;

const visible = () => !document.hidden && document.hasFocus();

function stopTimers(): void {
  if (timer) clearInterval(timer);
  if (stopper) clearTimeout(stopper);
  timer = null;
  stopper = null;
}

/** 원래 제목으로 되돌린다 */
export function clearTitleAlert(): void {
  stopTimers();
  if (base !== null) document.title = base;
  base = null;
}

function listen(): void {
  if (listening) return;
  listening = true;
  const onSeen = () => { if (visible()) clearTitleAlert(); };
  document.addEventListener('visibilitychange', onSeen);
  window.addEventListener('focus', onSeen);
}

/** 새 알림이 왔다 — 창을 보고 있으면 아무것도 안 한다(상자가 바로 보이므로) */
export function showTitleAlert(count: number, label: string): void {
  listen();
  if (count <= 0 || visible()) return;
  stopTimers();
  if (base === null) base = document.title;
  const orig = base;
  const alertText = `(${count}) ${label}`;
  let on = true;
  document.title = alertText;
  timer = setInterval(() => {
    on = !on;
    document.title = on ? alertText : orig;
  }, BLINK_MS);
  stopper = setTimeout(() => {
    stopTimers();
    document.title = `(${count}) ${orig}`;
  }, STOP_MS);
}
