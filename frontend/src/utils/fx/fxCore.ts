// 상단 바 효과 공통 (작업 018) — 색표, 효과 종류 틀, 눈·비 입자. 목업 weather-holiday-effects.html 에서 옮김.

/** 효과 층 하나의 공용 값 — 엔진이 매 프레임 t(ms)·dt(초)를 갱신한다 */
export interface FxBase {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  t: number;
  dt: number;
  dur: number;
}

export interface Pal {
  dark: boolean;
  snow: string; rain: string; cloud: string; ink: string; dust: string; glow: string; moon: string;
  wash: number;
}

/** 효과 종류 — make 가 입자를 만들고 그리기 함수를 돌려준다. scale 은 입자 수 배율(함께 그릴 때 줄임) */
export interface FxKind {
  make(base: FxBase, scale: number): (p: Pal, a: number) => void;
}

export const R = (a: number, b: number) => a + Math.random() * (b - a);
export const count = (n: number, scale: number) => Math.max(1, Math.round(n * scale));
export const rgba = (c: string, a: number) => `rgba(${c},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
/** 끝나기 1.6초 전부터는 입자를 다시 채우지 않는다 */
export const refill = (b: FxBase) => b.t < b.dur - 1600;

export function palette(): Pal {
  const dark = document.documentElement.classList.contains('dark');
  return dark
    ? { dark, snow: '238,243,250', rain: '150,190,245', cloud: '138,150,166', ink: '227,232,239', dust: '217,178,122', glow: '255,200,90', moon: '246,220,140', wash: 0.10 }
    : { dark, snow: '130,145,165', rain: '33,96,214', cloud: '148,163,184', ink: '27,36,48', dust: '176,136,80', glow: '245,160,30', moon: '233,185,73', wash: 0.07 };
}

export function cloudShape(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.arc(x, y, 7 * s, 0, 7); ctx.arc(x + 9 * s, y - 4 * s, 9 * s, 0, 7); ctx.arc(x + 19 * s, y, 7 * s, 0, 7);
  ctx.rect(x, y - 1 * s, 19 * s, 8 * s);
  ctx.fill();
}

export interface Flake { x: number; y: number; r: number; vy: number; ph: number; sw: number }

export const flakes = (n: number, w: number, h: number): Flake[] =>
  Array.from({ length: n }, () => ({ x: R(0, w), y: R(-h, h), r: R(0.8, 2.1), vy: R(9, 20), ph: R(0, 6.3), sw: R(4, 10) }));

/** 눈송이 — landing(x) 가 있으면 그 높이에 닿을 때 land(x) 를 부른다(아랫선에 쌓임) */
export function drawFlakes(b: FxBase, list: Flake[], p: Pal, a: number, landing?: (x: number) => number, land?: (x: number) => void) {
  const { ctx, w, h } = b;
  ctx.fillStyle = rgba(p.snow, a * (p.dark ? 0.85 : 0.75));
  for (const f of list) {
    f.y += f.vy * b.dt;
    const x = f.x + Math.sin((b.t / 1000) * 1.3 + f.ph) * f.sw;
    if (f.y > h - (landing ? landing(x) : 0)) {
      land?.(x);
      if (refill(b)) { f.y = R(-10, -2); f.x = R(0, w); } else f.y = 1e4;
    }
    ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 7); ctx.fill();
  }
}

export interface Drop { x: number; y: number; l: number; v: number }

export const rainDrops = (n: number, w: number, h: number): Drop[] =>
  Array.from({ length: n }, () => ({ x: R(0, w + 40), y: R(-h, h), l: R(6, 11), v: R(150, 220) }));

export function drawRain(b: FxBase, list: Drop[], p: Pal, a: number, alpha = 0.45) {
  const { ctx, w, h } = b;
  ctx.strokeStyle = rgba(p.rain, a * alpha); ctx.lineWidth = 1; ctx.beginPath();
  for (const d of list) {
    d.y += d.v * b.dt; d.x -= d.v * 0.25 * b.dt;
    if (d.y > h) { if (refill(b)) { d.y = R(-12, 0); d.x = R(0, w + 40); } else d.y = 1e4; }
    ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.l * 0.25, d.y + d.l);
  }
  ctx.stroke();
}
