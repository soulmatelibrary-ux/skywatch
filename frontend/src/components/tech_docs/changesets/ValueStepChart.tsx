// 값 계단선 (2-4 개성 한 곳·2-13 D): 모든 기록이 "값 + 변경"이고 전·후가 숫자일 때만. SVG, 라이브러리 없음.
// x축은 실제 날짜 간격, 선 2.5 currentColor(sky-600/dark sky-400/v2 accent), 마지막 점만 채움, 최소·최대 점선.
// 처음 한 번 0.9초 그리기(prefers-reduced-motion 이면 없음). role="img" + 값 변화 문장.
// x축 날짜 글자는 가까우면 겹치지 않게 일부 생략(마지막 기록 날짜는 항상 보임, 생략돼도 aria-label 문장에는 모두 있음).
import { useEffect, useState } from 'react';
import { dshort } from '../../../utils/changeSetFormat';
import { stepNum as num, type StepPoint } from '../../../utils/stepChart';


const W = 720, H = 150, PL = 44, PR = 56, PT = 22, PB = 26, DAY = 86_400_000, LABEL_GAP = 46;
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function ValueStepChart({ points }: { points: StepPoint[] }) {
  const [drawn, setDrawn] = useState(reducedMotion);
  useEffect(() => {
    if (drawn) return undefined;
    const id = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(id);
  }, [drawn]);

  const ts = points.map(p => Date.parse(p.date));
  const t0 = ts[0] - 60 * DAY;
  const t1 = Math.max(ts[ts.length - 1] + 45 * DAY, t0 + DAY);
  const nums = points.flatMap(p => [num(p.before), num(p.after)]);
  const vmin = Math.min(...nums), vmax = Math.max(...nums), pad = (vmax - vmin || 1) * 0.25;
  const X = (t: number) => PL + ((t - t0) / (t1 - t0)) * (W - PL - PR);
  const Y = (v: number) => PT + (1 - (v - (vmin - pad)) / (vmax + pad - (vmin - pad))) * (H - PT - PB);
  let d = `M${X(t0)},${Y(num(points[0].before))}`;
  points.forEach((p, i) => { d += ` H${X(ts[i])} V${Y(num(p.after))}`; });
  d += ` H${W - PR + 30}`;
  const desc = points.map(p => `${dshort(p.date)} ${p.before}에서 ${p.after}`).join(', ');
  const grid = vmin === vmax ? [vmin] : [vmin, vmax];
  // 날짜 글자: 최근 것부터 앞으로 가며 앞 글자와 LABEL_GAP 이상 떨어진 것만
  const showDate = new Array<boolean>(points.length).fill(false);
  let lastX = Infinity;
  for (let i = points.length - 1; i >= 0; i--) {
    const x = X(ts[i]);
    if (lastX - x >= LABEL_GAP) { showDate[i] = true; lastX = x; }
  }

  return (
    <figure className="my-3.5 rounded-xl border border-slate-200/90 bg-slate-50/80 px-2.5 pb-1 pt-2.5 text-blue-600 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-sky-400 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] v2:text-[var(--v2-accent)]">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`값 변화: ${desc}`} className="block h-auto max-h-[190px] w-full">
        {grid.map(v => (
          <g key={v}>
            <line x1={PL} x2={W - PR + 30} y1={Y(v)} y2={Y(v)} strokeDasharray="3 4" className="stroke-slate-300 dark:stroke-slate-600" />
            <text x={PL - 6} y={Y(v) + 4} textAnchor="end" className="fill-slate-500 text-[11px] dark:fill-slate-400 v2:fill-[var(--v2-muted)]">{v}</text>
          </g>
        ))}
        <path d={d} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinejoin="round" pathLength={1}
          strokeDasharray={1} strokeDashoffset={drawn ? 0 : 1}
          style={{ transition: reducedMotion() ? undefined : 'stroke-dashoffset 0.9s ease-out' }} />
        {points.map((p, i) => {
          const last = i === points.length - 1;
          // 같은 날 기록이 여럿이면 값 글자는 그날 마지막 값만(겹침 방지, 모든 값은 aria-label 문장에 있음)
          const dayLast = last || points[i + 1].date.slice(0, 10) !== p.date.slice(0, 10);
          const x = X(ts[i]), y = Y(num(p.after));
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={last ? 5.5 : 4.5} stroke="currentColor" strokeWidth={2}
                className={last ? 'fill-current' : 'fill-white dark:fill-slate-900 v2:fill-[var(--v2-panel)]'} />
              {dayLast && <text x={x + 8} y={y - 8} className="fill-slate-900 text-[12px] font-bold dark:fill-white v2:fill-[var(--v2-text)]">{p.after}</text>}
              {showDate[i] && <text x={x} y={H - 6} textAnchor="middle" className="fill-slate-500 text-[11px] dark:fill-slate-400 v2:fill-[var(--v2-muted)]">{p.date.slice(2, 7).replace('-', '.')}</text>}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
