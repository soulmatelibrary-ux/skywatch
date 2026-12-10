// 성탄절 효과 (작업 018) — 윗선 눈 덮개 + 빨간 산타 썰매와 빨간 코 순록(단순한 실루엣) + 눈 + 아랫선에 쌓이는 눈.
// 예고 기간(성탄절 예고 일수, 기본 10일)은 약한 눈·눈 덮개 + 산타 썰매 한 번(7초).
import { count, drawFlakes, flakes, rgba, type FxBase, type FxKind, type Pal } from './fxCore';

const RED = '#D62828', DEEP = '#9B1B1B', GOLD = '#D4A017', SKIN = '#F5C9A8', WHITE = '#F8FAFC';
const DEER = '#8B5A2B', ANTLER = '#5C3A1A', NOSE = '#FF2D55';

function snowCap(b: FxBase, top: number[], p: Pal, a: number) {
  const { ctx, w } = b; const k = Math.min(1, b.t / 1500);
  ctx.fillStyle = rgba(p.snow, a * (p.dark ? 0.9 : 0.55) * k); ctx.beginPath(); ctx.moveTo(0, 0);
  top.forEach((t, i) => { const x = i * 6; ctx.quadraticCurveTo(x - 3, t * 1.4, x, t); });
  ctx.lineTo(w, 0); ctx.closePath(); ctx.fill();
}

const capOf = (n: number) => Array.from({ length: n }, (_, i) => 1.5 + Math.abs(Math.sin(i * 0.9) * 2.2) + Math.abs(Math.sin(i * 0.37)) * 1.6);

function reindeer(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, lead: boolean) {
  ctx.fillStyle = DEER; ctx.strokeStyle = DEER; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.ellipse(x, y, 7.5, 3.4, 0, 0, 7); ctx.fill();                       // 몸
  ctx.beginPath(); ctx.moveTo(x + 5, y - 1); ctx.lineTo(x + 8, y - 5); ctx.stroke();         // 목
  ctx.beginPath(); ctx.ellipse(x + 9.5, y - 6, 2.8, 2, -0.3, 0, 7); ctx.fill();            // 머리
  const leg = Math.sin(t / 120 + x) * 2.2;
  ctx.beginPath(); ctx.moveTo(x - 4, y + 2); ctx.lineTo(x - 5 - leg, y + 8); ctx.moveTo(x + 4, y + 2); ctx.lineTo(x + 5 + leg, y + 8); ctx.stroke();
  ctx.strokeStyle = ANTLER; ctx.lineWidth = 1;                                              // 뿔
  ctx.beginPath(); ctx.moveTo(x + 8.5, y - 7.5); ctx.lineTo(x + 6.5, y - 12); ctx.moveTo(x + 7.3, y - 10); ctx.lineTo(x + 5, y - 11);
  ctx.moveTo(x + 10, y - 7.5); ctx.lineTo(x + 11.5, y - 12); ctx.moveTo(x + 10.8, y - 10); ctx.lineTo(x + 13, y - 11); ctx.stroke();
  ctx.fillStyle = lead ? NOSE : ANTLER; ctx.beginPath(); ctx.arc(x + 12.3, y - 5.6, lead ? 1.6 : 0.9, 0, 7); ctx.fill();   // 코
  if (lead) {
    const g = ctx.createRadialGradient(x + 12.3, y - 5.6, 0.5, x + 12.3, y - 5.6, 6);
    g.addColorStop(0, 'rgba(255,45,85,.55)'); g.addColorStop(1, 'rgba(255,45,85,0)'); ctx.fillStyle = g; ctx.fillRect(x + 6, y - 12, 13, 13);
  }
}

function sleigh(ctx: CanvasRenderingContext2D, sx: number, sy: number, t: number, a: number) {
  ctx.save(); ctx.globalAlpha = a;
  reindeer(ctx, sx + 66, sy - 2, t, false);
  reindeer(ctx, sx + 92, sy - 3, t, true);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(sx + 30, sy - 3); ctx.lineTo(sx + 60, sy - 3); ctx.lineTo(sx + 86, sy - 4); ctx.stroke();   // 고삐
  ctx.fillStyle = '#7A4A1E'; ctx.beginPath(); ctx.arc(sx + 5, sy - 8, 5, 0, 7); ctx.fill();                            // 선물 자루
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(sx + 15, sy - 8, 5, Math.PI, 0); ctx.lineTo(sx + 20, sy - 3); ctx.lineTo(sx + 10, sy - 3); ctx.closePath(); ctx.fill();   // 산타 몸
  ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(sx + 15, sy - 15, 3.2, 0, 7); ctx.fill();                               // 얼굴
  ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(sx + 15.6, sy - 12.6, 2.6, 0, Math.PI); ctx.fill();                    // 수염
  ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(sx + 11.6, sy - 17); ctx.lineTo(sx + 18.4, sy - 17); ctx.lineTo(sx + 21, sy - 22); ctx.closePath(); ctx.fill();   // 모자
  ctx.fillStyle = WHITE; ctx.fillRect(sx + 11.4, sy - 17.6, 7.2, 1.6); ctx.beginPath(); ctx.arc(sx + 21.2, sy - 22.2, 1.4, 0, 7); ctx.fill();
  ctx.fillStyle = RED; ctx.strokeStyle = DEEP; ctx.lineWidth = 0.8;                                                      // 썰매 몸
  ctx.beginPath(); ctx.moveTo(sx, sy - 6); ctx.lineTo(sx + 26, sy - 6); ctx.quadraticCurveTo(sx + 31, sy - 6, sx + 30, sy - 10); ctx.lineTo(sx + 31, sy + 2); ctx.lineTo(sx + 2, sy + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.2;                                                                            // 날
  ctx.beginPath(); ctx.moveTo(sx - 2, sy + 5); ctx.lineTo(sx + 31, sy + 5); ctx.quadraticCurveTo(sx + 36, sy + 5, sx + 35, sy + 1); ctx.stroke();
  ctx.restore();
}

export const CHRISTMAS_FX: FxKind = { make(b, sc) {
  const n = Math.ceil(b.w / 6) + 1, top = capOf(n), pile = new Float32Array(n);
  const f = flakes(count(48, sc), b.w, b.h);
  let x = -150;
  const at = (px: number) => Math.max(0, Math.min(n - 1, Math.round(px / 6)));
  const land = (px: number) => { const i = at(px); if (pile[i] < 4) { pile[i] += 0.9; if (i > 0) pile[i - 1] += 0.3; if (i < n - 1) pile[i + 1] += 0.3; } };
  return (p, a) => {
    const { ctx, w, h } = b;
    snowCap(b, top, p, a);
    x += Math.max(120, w / 8) * b.dt;
    sleigh(ctx, x, h * 0.52 + Math.sin(b.t / 500) * 2, b.t, a);
    drawFlakes(b, f, p, a, px => pile[at(px)] || 0, land);
    ctx.fillStyle = rgba(p.snow, a * (p.dark ? 0.85 : 0.5)); ctx.beginPath(); ctx.moveTo(0, h);
    for (let i = 0; i < n; i++) ctx.lineTo(i * 6, h - Math.min(4, pile[i]));
    ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  };
} };

/** 예고(D-n ~ D-1): 눈 덮개 + 약한 눈 + 산타 썰매가 한 번 지나간다(사라지기 전에 바를 다 건너도록 약 5.5초) */
export const CHRISTMAS_PRE_FX: FxKind = { make(b, sc) {
  const top = capOf(Math.ceil(b.w / 6) + 1), f = flakes(count(24, sc), b.w, b.h);
  let x = -150;
  return (p, a) => {
    snowCap(b, top, p, a * 0.8); drawFlakes(b, f, p, a * 0.7);
    x += ((b.w + 260) / 5.5) * b.dt;
    sleigh(b.ctx, x, b.h * 0.52 + Math.sin(b.t / 500) * 2, b.t, a);
  };
} };
