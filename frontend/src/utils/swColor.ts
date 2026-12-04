// 본문 글자색 가독성 계산 (작업 010, docs/color-contrast-guide.md B-3·B-4)
// 저장된 색은 그대로 두고, 테마별 바탕에 맞춰 HSL 명도(L)만 옮긴 표시값을 구한다.

export type Rgba = [number, number, number, number];
export type Rgb = [number, number, number] | Rgba;

export const REF_L: Rgb = [250, 250, 248]; // 라이트 기준 바탕 #FAFAF8
export const REF_D: Rgb = [30, 41, 59]; // 다크 기준 바탕 #1E293B (다크 중 밝은 쪽)
export const TARGET = 4.6; // 4.5 + 반올림 여유

const IGNORE = new Set(['', 'inherit', 'initial', 'unset', 'revert', 'currentcolor', 'transparent', 'none']);
const RGB_RE = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/;
let ctx2d: CanvasRenderingContext2D | null | undefined;

function fromHex(h: string): Rgba | null {
  if (!/^[0-9a-f]+$/.test(h)) return null;
  if (h.length === 3 || h.length === 4) h = h.split('').map(x => x + x).join('');
  if (h.length !== 6 && h.length !== 8) return null;
  const v = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  return [v[0], v[1], v[2], h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1];
}

/** CSS 색 문자열 → [r,g,b,a]. 무시할 값(inherit·var() 등)이나 읽을 수 없는 값은 null */
export function parseColor(str: string | null | undefined): Rgba | null {
  const s = String(str ?? '').trim().toLowerCase();
  if (IGNORE.has(s) || s.startsWith('var(')) return null;
  if (s === 'windowtext') return [0, 0, 0, 1];
  if (s.startsWith('#')) return fromHex(s.slice(1));
  const m = s.match(RGB_RE);
  if (m) {
    const a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return [+m[1], +m[2], +m[3], a];
  }
  // 이름색(black, navy …)·hsl() 은 canvas 로 정규화 — 외부 라이브러리 없이
  if (ctx2d === undefined) ctx2d = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
  if (!ctx2d) return null;
  ctx2d.fillStyle = '#010203';
  ctx2d.fillStyle = s;
  const n = String(ctx2d.fillStyle).toLowerCase();
  if (n === '#010203') return null;
  if (n.startsWith('#')) return fromHex(n.slice(1));
  const r = n.match(RGB_RE); // oklch()·color() 처럼 다른 형식으로 돌아오면 무시(되부르지 않는다)
  return r ? [+r[1], +r[2], +r[3], r[4] === undefined ? 1 : parseFloat(r[4])] : null;
}

export const toHex = (c: Rgb) => '#' + c.slice(0, 3)
  .map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();

export function lum(c: Rgb): number {
  const [r, g, b] = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: Rgb, b: Rgb): number {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export const chroma = (c: Rgb) => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);

export function toHsl(c: Rgb): [number, number, number] {
  const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
export function fromHsl(h: number, s: number, l: number): Rgb {
  if (!s) return [l * 255, l * 255, l * 255].map(Math.round) as Rgb;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
  };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map(v => Math.round(v * 255)) as Rgb;
}

const fitCache = new Map<string, string>();
/** H·S 는 두고 L 만 움직여 bg 대비 TARGET 에 처음 닿는 색(#RRGGBB). 이미 넘으면 그대로 */
export function swFit(c: Rgb, bg: Rgb): string {
  const key = toHex(c) + toHex(bg);
  const hit = fitCache.get(key);
  if (hit) return hit;
  let out = toHex(c);
  if (contrast(c, bg) < TARGET) {
    const [h, s, l] = toHsl(c);
    const up = contrast([255, 255, 255], bg) > contrast([0, 0, 0], bg); // 바탕이 어두우면 밝게
    let lo = up ? l : 0, hi = up ? 1 : l;
    for (let i = 0; i < 20; i++) {
      const m = (lo + hi) / 2, ok = contrast(fromHsl(h, s, m), bg) >= TARGET;
      if (up === ok) hi = m; else lo = m;
    }
    out = toHex(fromHsl(h, s, up ? hi : lo));
  }
  fitCache.set(key, out);
  return out;
}

/** 거의 검정·거의 흰 무채색 = 화면 기본 글자(auto) */
export const isAutoFg = (c: Rgb) => chroma(c) < 32 && (lum(c) < 0.08 || lum(c) > 0.75);
