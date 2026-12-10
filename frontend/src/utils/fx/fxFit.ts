// 효과 캔버스 크기 맞추기 (작업 031) — 확대 배율(zoom)·화면 배율 상한(dprMax). 상단 바·일지 창은 zoom 1·상한 없음.

/** cw·ch = host CSS 크기(px), w·h = 효과가 그리는 논리 크기(= cw / zoom) */
export function fitCanvas(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, host: HTMLElement, zoom = 1, dprMax = Infinity) {
  const dpr = Math.min(window.devicePixelRatio || 1, dprMax);
  const cw = host.clientWidth, ch = host.clientHeight;
  canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
  ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, 0, 0);
  return { cw, ch, w: cw / zoom, h: ch / zoom };
}
