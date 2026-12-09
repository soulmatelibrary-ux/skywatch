// 설날 색동 복주머니 (작업 018) — 아이콘 SVG 와 효과(canvas)가 같은 모양을 쓴다. 24 단위 상자 기준.
// 여러 색 줄무늬 몸통 + 위 주름 + 금색 끈 매듭. (흰 바탕에 빨간 원 하나 같은 모양은 쓰지 않는다)

/** 몸통 · 위 주름 · 끈 · 매듭 술 */
export const POUCH_BODY = 'M8.2 8.4C5.5 10 4.3 12.6 4.3 15.2c0 3.4 3.3 5.9 7.7 5.9s7.7-2.5 7.7-5.9c0-2.6-1.2-5.2-3.9-6.8Z';
export const POUCH_FRILL = 'M8.4 8.4 7.1 4.5c1.7.9 3.3 1 4.9 0 1.6 1 3.2.9 4.9 0l-1.3 3.9Z';
const CORD = 'M7.6 8.6h8.8';
const TASSEL = 'M11.3 9.6l-1.2 3.4M12.7 9.6l1.2 3.4';
/** 색동 (빨강·노랑·초록·파랑·분홍) */
export const SAEKDONG = ['#D7263D', '#F2A541', '#3BB273', '#2E86AB', '#EC4899'];
const GOLD = '#D4A017';
const STRIPE = 2.4;

/** 아이콘 SVG 문자열 — 외곽선은 currentColor(라이트·다크 대비 색). id 는 문서 안에서 겹치지 않는 clipPath 이름 */
export function pouchSvg(size: number, id: string): string {
  const stripes = Array.from({ length: 6 }, (_, i) =>
    `<rect x="3" y="${(8 + i * STRIPE).toFixed(1)}" width="18" height="${STRIPE + 0.05}" fill="${SAEKDONG[i % SAEKDONG.length]}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" style="display:block">`
    + `<defs><clipPath id="${id}"><path d="${POUCH_BODY}"/></clipPath></defs>`
    + `<g clip-path="url(#${id})">${stripes}</g>`
    + `<path d="${POUCH_FRILL}" fill="${SAEKDONG[0]}"/>`
    + `<g fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="${POUCH_BODY}"/><path d="${POUCH_FRILL}"/></g>`
    + `<g fill="none" stroke="${GOLD}" stroke-width="1.5" stroke-linecap="round"><path d="${CORD}"/><path d="${TASSEL}"/></g>`
    + `<circle cx="12" cy="8.8" r="1.3" fill="${GOLD}"/>`
    + '</svg>';
}

let paths: { body: Path2D; frill: Path2D; cord: Path2D; tassel: Path2D } | null = null;

/** canvas 에 복주머니 하나 — (x, y) 가운데, size 는 픽셀 높이, ink 는 외곽선 색 'r,g,b' */
export function drawPouch(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, tilt: number, alpha: number, ink: string) {
  paths ??= { body: new Path2D(POUCH_BODY), frill: new Path2D(POUCH_FRILL), cord: new Path2D(CORD), tassel: new Path2D(TASSEL) };
  const s = size / 24;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(s, s);
  ctx.translate(-12, -12);
  ctx.save();
  ctx.clip(paths.body);
  SAEKDONG.concat(SAEKDONG[0]).forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(3, 8 + i * STRIPE, 18, STRIPE + 0.05); });
  ctx.restore();
  ctx.fillStyle = SAEKDONG[0];
  ctx.fill(paths.frill);
  ctx.lineWidth = 1.1;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = `rgba(${ink},0.75)`;
  ctx.stroke(paths.body);
  ctx.stroke(paths.frill);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.stroke(paths.cord);
  ctx.stroke(paths.tassel);
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(12, 8.8, 1.3, 0, 7);
  ctx.fill();
  ctx.restore();
}
