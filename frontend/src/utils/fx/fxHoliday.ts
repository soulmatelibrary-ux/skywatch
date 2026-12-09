// 기념일 효과 (작업 018) — 색을 써도 된다(사용자 결정). 현충일은 효과 없음(조기 아이콘만).
import { CHRISTMAS_FX, CHRISTMAS_PRE_FX } from './fxChristmas';
import { R, cloudShape, count, rgba, type FxKind } from './fxCore';
import { flagImage } from './fxFlag';
import { SAEKDONG, drawPouch } from './fxPouch';

const JAMO = 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ';

/** 삼일절·광복절 — 태극기가 바 안에서 펄럭이며 지나간다 */
const FLAG_FX: FxKind = { make(b) {
  const img = flagImage(); let x = -60;
  return (p, a) => {
    const { ctx, w, h } = b; if (!img.complete) return;
    const fh = Math.round(h * 0.56), fw = Math.round(fh * 1.5), y0 = (h - fh) / 2 - 2;
    x += Math.max(40, w / 20) * b.dt;
    ctx.globalAlpha = a; ctx.strokeStyle = rgba(p.ink, 0.55); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - 1, y0 - 3); ctx.lineTo(x - 1, h); ctx.stroke();      // 깃대
    const sw = 3, iw = img.naturalWidth || 120, ih = img.naturalHeight || 80;
    for (let i = 0; i < fw; i += sw) {                                                // 세로 조각마다 물결 — 깃대 쪽은 고정
      const amp = (i / fw) * 2.6, dy = Math.sin(i / 9 - b.t / 260) * amp, sh = 1 + Math.cos(i / 9 - b.t / 260) * 0.06 * (i / fw);
      ctx.drawImage(img, (i / fw) * iw, 0, (sw / fw) * iw, ih, x + i, y0 + dy, sw + 0.6, fh * sh);
    }
    ctx.globalAlpha = 1;
  };
} };

export const HOLIDAY_FX: Record<string, FxKind> = {
  newyear: { make(b, sc) {
    const x0 = b.w * 0.45, sp = Array.from({ length: count(10, sc) }, () => ({ x: R(0, b.w), y: R(4, b.h - 4), ph: R(0, 6.3) }));
    return (p, a) => {
      const { ctx, h } = b; const k = Math.min(1, b.t / 5000), y = h + 14 - k * (h * 0.55);
      const g = ctx.createRadialGradient(x0, y, 4, x0, y, 140); g.addColorStop(0, rgba(p.glow, a * 0.45)); g.addColorStop(1, rgba(p.glow, 0));
      ctx.fillStyle = g; ctx.fillRect(x0 - 140, 0, 280, h); ctx.fillStyle = rgba(p.glow, a * 0.75); ctx.beginPath(); ctx.arc(x0, y, 11, 0, 7); ctx.fill();
      for (const q of sp) { ctx.fillStyle = rgba(p.glow, a * 0.5 * (0.5 + 0.5 * Math.sin(b.t / 500 + q.ph))); ctx.fillRect(q.x, q.y, 1.6, 1.6); }
    };
  } },
  /** 설날 — 색동 띠 + 색동 복주머니 셋 */
  seollal: { make(b) {
    const ps = [0, 1, 2].map(i => ({ x: -40 - i * b.w * 0.22, ph: i * 2.1, sz: b.h * (0.5 + (i % 2) * 0.08) }));
    return (p, a) => {
      const { ctx, w, h } = b; const len = Math.min(1, b.t / 3500) * w;
      SAEKDONG.forEach((c, i) => { ctx.globalAlpha = a * 0.75; ctx.fillStyle = c; ctx.fillRect(0, h - 5 + i, len, 1); });
      ctx.globalAlpha = 1;
      for (const q of ps) {
        q.x += Math.max(60, w / 14) * b.dt;
        drawPouch(ctx, q.x, h * 0.48 + Math.sin(b.t / 650 + q.ph) * 3, q.sz, Math.sin(b.t / 800 + q.ph) * 0.18, a * 0.95, p.ink);
      }
    };
  } },
  samil: FLAG_FX,
  liberation: FLAG_FX,
  children: { make(b, sc) {
    const cols = ['#EF4444', '#F59E0B', '#22C55E', '#3B82F6', '#A855F7'];
    const bl = Array.from({ length: count(9, sc) }, (_, i) => ({ x: R(0.1, 0.9) * b.w, y: b.h + R(10, 120), v: R(10, 18), c: cols[i % 5], ph: R(0, 6.3) }));
    return (p, a) => {
      const { ctx } = b;
      for (const q of bl) {
        q.y -= q.v * b.dt; const x = q.x + Math.sin(b.t / 900 + q.ph) * 4;
        ctx.globalAlpha = a * 0.8; ctx.fillStyle = q.c; ctx.beginPath(); ctx.ellipse(x, q.y, 5.5, 7, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = rgba(p.ink, 0.4); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x, q.y + 7); ctx.lineTo(x - 2, q.y + 20); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };
  } },
  buddha: { make(b, sc) {
    const n = count(8, sc), cols = ['#E11D48', '#F472B6', '#F59E0B', '#16A34A'];
    const ls = Array.from({ length: n }, (_, i) => ({ x: ((i + 0.5) / n) * b.w, c: cols[i % 4], ph: R(0, 6.3) }));
    return (p, a) => {
      const { ctx, w, h } = b; ctx.strokeStyle = rgba(p.ink, a * 0.25); ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(0, 5); ctx.quadraticCurveTo(w / 2, 11, w, 5); ctx.stroke();
      for (const q of ls) {
        const x = q.x + Math.sin(Math.sin(b.t / 800 + q.ph) * 0.12) * 14, y = 10 + h * 0.32;
        const g = ctx.createRadialGradient(x, y, 1, x, y, 20); g.addColorStop(0, rgba(p.glow, a * 0.35)); g.addColorStop(1, rgba(p.glow, 0));
        ctx.fillStyle = g; ctx.fillRect(x - 20, y - 20, 40, 40);
        ctx.globalAlpha = a * 0.85; ctx.fillStyle = q.c; ctx.beginPath(); ctx.ellipse(x, y, 7, 8.5, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = rgba(p.ink, a * 0.3); ctx.beginPath(); ctx.moveTo(q.x, 8); ctx.lineTo(x, y - 8.5); ctx.stroke();
      }
    };
  } },
  gaecheon: { make(b) {
    const x = b.w * 0.5;
    return (p, a) => {
      const { ctx, h } = b; const k = Math.min(1, b.t / 3000);
      for (let i = -6; i <= 6; i++) {
        const an = -Math.PI / 2 + i * 0.22 * k, ex = x + Math.cos(an) * 260, ey = h + Math.sin(an) * 260;
        const g = ctx.createLinearGradient(x, h, ex, ey); g.addColorStop(0, rgba(p.glow, a * 0.3)); g.addColorStop(1, rgba(p.glow, 0));
        ctx.strokeStyle = g; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, h + 4); ctx.lineTo(ex, ey); ctx.stroke();
      }
    };
  } },
  hangul: { make(b, sc) {
    const gs = Array.from({ length: count(22, sc) }, () => ({ x: R(0, b.w), y: R(b.h * 0.4, b.h + 40), v: R(5, 11), ch: JAMO[Math.floor(R(0, 24))], s: R(11, 16) }));
    return (p, a) => {
      const { ctx } = b; ctx.fillStyle = rgba(p.dark ? '91,155,243' : '33,96,214', a * 0.38);
      for (const q of gs) { q.y -= q.v * b.dt; ctx.font = `600 ${q.s}px "Malgun Gothic", sans-serif`; ctx.fillText(q.ch, q.x, q.y); }
    };
  } },
  chuseok: { make(b) {
    const x0 = b.w * 0.62, cs = Array.from({ length: 3 }, () => ({ x: R(-100, b.w * 0.5), y: R(b.h * 0.3, b.h * 0.7), v: R(12, 20) }));
    return (p, a) => {
      const { ctx, h } = b; const k = Math.min(1, b.t / 4000), y = h + 16 - k * (h * 0.62);
      const g = ctx.createRadialGradient(x0, y, 6, x0, y, 90); g.addColorStop(0, rgba(p.moon, a * 0.45)); g.addColorStop(1, rgba(p.moon, 0));
      ctx.fillStyle = g; ctx.fillRect(x0 - 90, 0, 180, h); ctx.fillStyle = rgba(p.moon, a * 0.95); ctx.beginPath(); ctx.arc(x0, y, 13, 0, 7); ctx.fill();
      ctx.fillStyle = rgba(p.cloud, a * 0.32); for (const c of cs) { c.x += c.v * b.dt; cloudShape(ctx, c.x, c.y, 0.8); }
    };
  } },
  christmas: CHRISTMAS_FX,
  christmasPre: CHRISTMAS_PRE_FX,
};
