// 날씨 효과 9종 (작업 018) — 맑음·구름·흐림·비·눈·안개·황사/연무·강풍·뇌우. 입자 수는 기본 60개 이하.
import {
  R, cloudShape, count, drawFlakes, drawRain, flakes, rainDrops, refill, rgba, type FxKind,
} from './fxCore';

const clouds = (n: number, w: number, h: number, y0: number, y1: number, s0: number, s1: number, v0: number, v1: number) =>
  Array.from({ length: n }, () => ({ x: R(-60, w), y: R(h * y0, h * y1), s: R(s0, s1), v: R(v0, v1) }));

export const WEATHER_FX: Record<string, FxKind> = {
  clear: { make(b) {
    const x0 = b.w * 0.42;
    return (p, a) => {
      const { ctx, h } = b; const x = x0 + (b.t / 1000) * 6, y = h * 0.5;
      const g = ctx.createRadialGradient(x, y, 2, x, y, 120); g.addColorStop(0, rgba(p.glow, a * 0.3)); g.addColorStop(1, rgba(p.glow, 0));
      ctx.fillStyle = g; ctx.fillRect(x - 120, 0, 240, h);
      ctx.strokeStyle = rgba(p.glow, a * 0.35); ctx.lineWidth = 1.2; ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const an = (i / 12) * 6.283 + b.t / 4000;
        ctx.moveTo(x + Math.cos(an) * 14, y + Math.sin(an) * 14); ctx.lineTo(x + Math.cos(an) * 30, y + Math.sin(an) * 30);
      }
      ctx.stroke();
    };
  } },
  clouds: { make(b, sc) {
    const c = clouds(count(5, sc), b.w, b.h, 0.3, 0.75, 0.8, 1.3, 8, 16);
    return (p, a) => { b.ctx.fillStyle = rgba(p.cloud, a * 0.3); for (const q of c) { q.x += q.v * b.dt; cloudShape(b.ctx, q.x, q.y, q.s); } };
  } },
  overcast: { make(b, sc) {
    const c = clouds(count(9, sc), b.w, b.h, 0.2, 0.8, 1, 1.7, 5, 10);
    return (p, a) => {
      const { ctx, w, h } = b; const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, rgba(p.cloud, a * p.wash * 1.6)); g.addColorStop(1, rgba(p.cloud, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.fillStyle = rgba(p.cloud, a * 0.34);
      for (const q of c) { q.x += q.v * b.dt; cloudShape(ctx, q.x, q.y, q.s); }
    };
  } },
  rain: { make(b, sc) { const r = rainDrops(count(55, sc), b.w, b.h); return (p, a) => drawRain(b, r, p, a); } },
  snow: { make(b, sc) { const f = flakes(count(50, sc), b.w, b.h); return (p, a) => drawFlakes(b, f, p, a); } },
  fog: { make(b, sc) {
    const bands = Array.from({ length: count(6, sc) }, () => ({ x: R(-200, b.w), y: R(4, b.h - 4), l: R(160, 320), v: R(6, 14) }));
    return (p, a) => {
      const { ctx } = b;
      for (const q of bands) {
        q.x += q.v * b.dt; const g = ctx.createLinearGradient(q.x, 0, q.x + q.l, 0);
        g.addColorStop(0, rgba(p.cloud, 0)); g.addColorStop(0.5, rgba(p.cloud, a * 0.28)); g.addColorStop(1, rgba(p.cloud, 0));
        ctx.fillStyle = g; ctx.fillRect(q.x, q.y - 4, q.l, 8);
      }
    };
  } },
  dust: { make(b, sc) {
    const d = Array.from({ length: count(60, sc) }, () => ({ x: R(0, b.w), y: R(0, b.h), r: R(0.6, 1.5), v: R(18, 40), ph: R(0, 6.3) }));
    return (p, a) => {
      const { ctx, w, h } = b; ctx.fillStyle = rgba(p.dust, a * p.wash); ctx.fillRect(0, 0, w, h); ctx.fillStyle = rgba(p.dust, a * 0.55);
      for (const q of d) { q.x += q.v * b.dt; if (q.x > w) q.x = -4; ctx.beginPath(); ctx.arc(q.x, q.y + Math.sin(b.t / 600 + q.ph) * 2, q.r, 0, 7); ctx.fill(); }
    };
  } },
  wind: { make(b, sc) {
    const l = Array.from({ length: count(12, sc) }, () => ({ x: R(-300, b.w), y: R(6, b.h - 6), len: R(60, 130), v: R(160, 260), ph: R(0, 6.3) }));
    return (p, a) => {
      const { ctx, w } = b; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      for (const q of l) {
        q.x += q.v * b.dt; if (q.x > w + 20 && refill(b)) q.x = -q.len - R(0, 200);
        const g = ctx.createLinearGradient(q.x, 0, q.x + q.len, 0); g.addColorStop(0, rgba(p.cloud, 0)); g.addColorStop(1, rgba(p.cloud, a * 0.6));
        ctx.strokeStyle = g; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.quadraticCurveTo(q.x + q.len / 2, q.y - 4 * Math.sin(q.ph), q.x + q.len, q.y); ctx.stroke();
      }
    };
  } },
  storm: { make(b, sc) {
    const r = rainDrops(count(44, sc), b.w, b.h);
    const bolts = [2200, 5600].map(t => ({ t, x: R(b.w * 0.3, b.w * 0.7) }));
    return (p, a) => {
      const { ctx, w, h } = b; drawRain(b, r, p, a, 0.4);
      for (const q of bolts) {   // 두 번만, 부드럽게 (깜빡임 금지)
        const dt = b.t - q.t; if (dt < 0 || dt > 350) continue; const k = 1 - dt / 350;
        if (p.wash > 0) { ctx.fillStyle = rgba(p.ink, a * 0.07 * k); ctx.fillRect(0, 0, w, h); }   // 번쩍임 면 칠 — 자리 비움(noWash)은 생략
        ctx.strokeStyle = rgba(p.dark ? '255,236,170' : '120,90,10', a * 0.7 * k); ctx.lineWidth = 1.4; ctx.beginPath();
        ctx.moveTo(q.x, 0); ctx.lineTo(q.x - 6, h * 0.4); ctx.lineTo(q.x + 3, h * 0.45); ctx.lineTo(q.x - 4, h); ctx.stroke();
      }
    };
  } },
};
