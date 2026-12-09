import type { CSSProperties } from 'react';
import { SkywatchBrandIcon } from '../common/SkywatchBrandIcon';
import { RadarClocks } from './RadarClocks';

interface TrackSpec {
  id: string; callsign: string; hdgDeg: number; hdg: string; alt: string; spd: string;
  tone: 'cyan' | 'blue' | 'indigo' | 'mint'; color: string;
  mx: number; my: number; dist: number; offX: number; offY: number; anchor: string; dur: string; delay: string;
}

const TRACK_SPECS: TrackSpec[] = [
  { id: 't1', callsign: 'KAL1234', hdgDeg: 45, hdg: '045°', alt: 'FL330', spd: 'M0.78', tone: 'cyan', color: '#22d3ee',
    mx: 224, my: 214, dist: 102, offX: -24, offY: -12, anchor: 'translate(-100%, -55%)', dur: '54s', delay: '-23s' },
  { id: 't2', callsign: 'CPA456', hdgDeg: 90, hdg: '090°', alt: 'FL360', spd: 'M0.81', tone: 'blue', color: '#60a5fa',
    mx: 400, my: 148, dist: 124, offX: 14, offY: -22, anchor: 'translate(-22%, -102%)', dur: '60s', delay: '-28s' },
  { id: 't3', callsign: 'HVN321', hdgDeg: 155, hdg: '155°', alt: 'FL280', spd: 'M0.74', tone: 'indigo', color: '#818cf8',
    mx: 500, my: 336, dist: 108, offX: -26, offY: 8, anchor: 'translate(-100%, -50%)', dur: '56s', delay: '-29s' },
  { id: 't4', callsign: 'AAR789', hdgDeg: 290, hdg: '290°', alt: 'FL290', spd: 'M0.76', tone: 'mint', color: '#2dd4bf',
    mx: 382, my: 484, dist: 118, offX: 14, offY: 24, anchor: 'translate(-45%, 2%)', dur: '64s', delay: '-31s' },
  { id: 't5', callsign: 'CES987', hdgDeg: 15, hdg: '015°', alt: 'FL310', spd: 'M0.80', tone: 'cyan', color: '#38bdf8',
    mx: 160, my: 434, dist: 112, offX: 24, offY: -12, anchor: 'translate(2%, -50%)', dur: '58s', delay: '-25s' },
];

const TRACKS = TRACK_SPECS.map(s => {
  const rad = (s.hdgDeg * Math.PI) / 180;
  const ux = Math.sin(rad), uy = -Math.cos(rad);
  const x0 = s.mx - ux * (s.dist / 2), y0 = s.my - uy * (s.dist / 2);
  const dx = ux * s.dist, dy = uy * s.dist;
  return {
    ...s, ux, uy, x0, y0,
    corridor: `M${(x0 - ux * 30).toFixed(1)},${(y0 - uy * 30).toFixed(1)} L${(x0 + dx + ux * 38).toFixed(1)},${(y0 + dy + uy * 38).toFixed(1)}`,
    svgVars: { '--dx': `${dx.toFixed(2)}px`, '--dy': `${dy.toFixed(2)}px`, '--dur': s.dur, '--delay': s.delay } as CSSProperties,
    hudVars: { '--dxp': `${((dx / 640) * 100).toFixed(3)}%`, '--dyp': `${((dy / 640) * 100).toFixed(3)}%`, '--dur': s.dur, '--delay': s.delay } as CSSProperties,
    labelPos: { left: `${(((x0 + s.offX) / 640) * 100).toFixed(2)}%`, top: `${(((y0 + s.offY) / 640) * 100).toFixed(2)}%`, transform: s.anchor } as CSSProperties,
  };
});

const FIXES = [{ name: 'SEL', x: 268, y: 244 }, { name: 'KAE', x: 392, y: 248 }, { name: 'PUS', x: 436, y: 424 }, { name: 'CJU', x: 266, y: 468 }];
const TICKS = Array.from({ length: 36 }, (_, i) => i * 10);

export function RadarShowcase() {
  return (
    <div aria-hidden="true" className="relative hidden lg:flex flex-col justify-between overflow-hidden border-r border-slate-800/90 bg-[#040b16] px-[38px] py-[28px] text-slate-100 select-none">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(14,165,233,0.09)_0%,rgba(8,22,40,0.42)_48%,transparent_76%),radial-gradient(circle_at_14%_12%,rgba(37,99,235,0.12),transparent_34%),linear-gradient(160deg,#030913_0%,#061324_52%,#030912_100%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-35 [mask-image:radial-gradient(ellipse_at_center,black_32%,transparent_80%)] bg-[linear-gradient(rgba(148,163,184,0.07)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.07)_1px,transparent_1px)] bg-[size:48px_48px]" />

      <header className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-[12px]">
          <SkywatchBrandIcon size={38} className="shadow-[0_0_24px_rgba(14,165,233,0.2)]" />
          <div>
            <div className="text-[15px] font-extrabold tracking-[0.22em] text-white leading-tight">SKYWATCH</div>
            <div className="text-[10.5px] font-medium tracking-[0.14em] text-sky-300/80 leading-tight mt-[2px]">KOREA AIRPORTS CORPORATION</div>
          </div>
        </div>
        <div className="flex items-center gap-[8px] rounded-full border border-slate-700/80 bg-slate-900/75 px-[12px] py-[5px] backdrop-blur-md">
          <span className="h-[6px] w-[6px] rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]" />
          <span className="font-mono text-[10.5px] font-semibold tracking-[0.12em] text-slate-300">RKRR FIR · INTRANET</span>
        </div>
      </header>

      <div className="relative z-10 mx-auto my-auto aspect-square w-full max-w-[530px] [@media(max-height:830px)]:max-w-[440px]">
        <div className="radar-cone pointer-events-none absolute inset-[5.6%] rounded-full" />
        <div className="radar-sweep pointer-events-none absolute inset-[5.6%] rounded-full">
          <div className="absolute left-1/2 top-1/2 h-1/2 w-[1.5px] -translate-x-1/2 -translate-y-full origin-bottom bg-gradient-to-t from-sky-300/10 via-sky-300/55 to-sky-200/95 shadow-[0_0_14px_rgba(125,211,252,0.75)]" />
        </div>

        <svg aria-hidden="true" className="absolute inset-0 h-full w-full" viewBox="0 0 640 640">
          <defs>
            <filter id="blipGlow" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="2.4" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          {[71, 142, 213, 284].map((r, i) => (
            <circle key={r} cx="320" cy="320" r={r} fill="none" stroke="rgba(125,211,252,0.16)"
              strokeWidth={i === 3 ? '1.2' : '0.9'} strokeDasharray={i === 0 ? '3 4' : undefined} />
          ))}
          <line x1="48" y1="320" x2="304" y2="320" stroke="rgba(125,211,252,0.11)" strokeWidth="0.8" />
          <line x1="336" y1="320" x2="592" y2="320" stroke="rgba(125,211,252,0.11)" strokeWidth="0.8" />
          <line x1="320" y1="48" x2="320" y2="304" stroke="rgba(125,211,252,0.11)" strokeWidth="0.8" />
          <line x1="320" y1="336" x2="320" y2="592" stroke="rgba(125,211,252,0.11)" strokeWidth="0.8" />
          <path d="M135,190 L268,244 L392,248 L515,205 M268,244 L266,468 L436,424 L392,248" fill="none" stroke="rgba(148,163,184,0.1)" strokeWidth="0.8" strokeDasharray="2 5" />

          {TICKS.map(deg => {
            const rad = ((deg - 90) * Math.PI) / 180, major = deg % 30 === 0, r1 = major ? 276 : 280;
            return <line key={deg} x1={320 + r1 * Math.cos(rad)} y1={320 + r1 * Math.sin(rad)}
              x2={320 + 284 * Math.cos(rad)} y2={320 + 284 * Math.sin(rad)}
              stroke={major ? 'rgba(125,211,252,0.38)' : 'rgba(125,211,252,0.18)'} strokeWidth={major ? '1.1' : '0.8'} />;
          })}
          {[{ t: '000°', x: 320, y: 23 }, { t: '090°', x: 620, y: 323 }, { t: '180°', x: 320, y: 623 }, { t: '270°', x: 20, y: 323 }].map(c => (
            <text key={c.t} x={c.x} y={c.y} textAnchor="middle" fill="rgba(148,163,184,0.62)" fontSize="9.5" fontFamily="ui-monospace,monospace" letterSpacing="1">{c.t}</text>
          ))}
          {[{ t: '20NM', y: 253 }, { t: '40NM', y: 182 }, { t: '60NM', y: 111 }, { t: '80NM', y: 48 }].map(m => (
            <text key={m.t} x="326" y={m.y} fill="rgba(125,211,252,0.38)" fontSize="8.5" fontFamily="ui-monospace,monospace">{m.t}</text>
          ))}
          {FIXES.map(f => (
            <g key={f.name} opacity="0.65">
              <polygon points={`${f.x},${f.y - 4} ${f.x - 3.8},${f.y + 3} ${f.x + 3.8},${f.y + 3}`} fill="none" stroke="#7dd3fc" strokeWidth="1" />
              <text x={f.x + 6} y={f.y + 3} fill="rgba(148,163,184,0.75)" fontSize="8.5" fontFamily="ui-monospace,monospace">{f.name}</text>
            </g>
          ))}
          <circle cx="320" cy="320" r="10" fill="rgba(56,189,248,0.08)" stroke="rgba(125,211,252,0.55)" strokeWidth="1.1" />
          <circle cx="320" cy="320" r="2.6" fill="#bae6fd" filter="url(#blipGlow)" />

          {TRACKS.map(tr => (
            <g key={tr.id}>
              <path d={tr.corridor} stroke={tr.color} strokeOpacity="0.2" strokeWidth="1" fill="none" strokeDasharray="4 6" />
              <g className="track-svg-mover" style={tr.svgVars}>
                {[11, 22, 33, 44].map((step, idx) => (
                  <circle key={step} cx={tr.x0 - tr.ux * step} cy={tr.y0 - tr.uy * step} r={2.1 - idx * 0.35} fill={tr.color} fillOpacity={0.55 - idx * 0.12} />
                ))}
                <line x1={tr.x0} y1={tr.y0} x2={tr.x0 + tr.offX} y2={tr.y0 + tr.offY} stroke={tr.color} strokeOpacity="0.48" strokeWidth="0.95" />
                <line x1={tr.x0} y1={tr.y0} x2={tr.x0 + tr.ux * 30} y2={tr.y0 + tr.uy * 30} stroke={tr.color} strokeOpacity="0.92" strokeWidth="1.6" />
                <circle cx={tr.x0} cy={tr.y0} r="7.5" fill="none" stroke={tr.color} strokeOpacity="0.25" strokeWidth="0.9" className="radar-blip" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
                {/* 움직이는 그룹에는 blur 필터 대신 옅은 굵은 테두리로 빛 번짐을 흉내 낸다(매 프레임 필터 계산 비용) */}
                <rect x={tr.x0 - 3.6} y={tr.y0 - 3.6} width="7.2" height="7.2" rx="1.2" transform={`rotate(45 ${tr.x0} ${tr.y0})`} fill="none" stroke={tr.color} strokeOpacity="0.28" strokeWidth="4.5" />
                <rect x={tr.x0 - 3.6} y={tr.y0 - 3.6} width="7.2" height="7.2" rx="1.2" transform={`rotate(45 ${tr.x0} ${tr.y0})`} fill="#04101f" stroke={tr.color} strokeWidth="1.5" />
              </g>
            </g>
          ))}
        </svg>

        {TRACKS.map(tr => (
          <div key={tr.id} className="track-hud-mover" style={tr.hudVars}>
            <div className={`track-label track-label-${tr.tone}`} style={tr.labelPos}>
              <div className="track-label-title"><span>{tr.callsign}</span><span className="opacity-70">{tr.alt}</span></div>
              <div className="track-label-heading">HDG {tr.hdg} · {tr.spd}</div>
            </div>
          </div>
        ))}
      </div>

      <footer className="relative z-10 flex items-end justify-between gap-[16px] border-t border-slate-800/80 pt-[16px]">
        <RadarClocks />
        <div className="flex flex-wrap justify-end gap-[6px]">
          {['근무·업무일지', 'PR 버전 검증', '관제시스템 문서', '통합검색'].map(tag => (
            <span key={tag} className="rounded-[6px] border border-slate-800 bg-slate-900/80 px-[9px] py-[3px] text-[11px] font-medium text-slate-300">{tag}</span>
          ))}
        </div>
      </footer>
    </div>
  );
}
