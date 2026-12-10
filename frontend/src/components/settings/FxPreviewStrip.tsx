// 관리 → 상단 바 효과 미리 보기 띠 (작업 031) — 누른 줄 바로 아래. 상단 바 모양(52px) / 일지 머리 줄 모양(46px).
// 효과 층(.sw-fx-layer, 첫 자식)과 캔버스는 상단 바와 같은 구조, 글자는 relative 로 위에.
import { FxIcon } from '../fx/FxIcons';

const MUTED = 'text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]';
const BAR = 'relative flex h-[52px] items-center gap-2 overflow-hidden rounded-lg border border-slate-200 bg-white px-3 dark:border-slate-700 dark:bg-[#1e293b] v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]';
const LOG = 'relative flex min-h-[46px] items-center gap-3 overflow-hidden rounded-lg border border-slate-200/90 bg-slate-50/90 px-4 dark:border-slate-700/90 dark:bg-slate-800/85 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]';
/** 상단 바 예고 말풍선 (BarFx.tsx BUBBLE 과 같음) */
const BUBBLE = 'whitespace-nowrap rounded-full border border-slate-200 bg-white px-2 py-px text-[11px] font-semibold text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:text-[var(--v2-text)]';
/** 일지 머리 줄 야간 알약 (LogDetailHeader 와 같은 칠) */
const NIGHT = 'v2-shift inline-flex shrink-0 items-center gap-1.5 rounded-full border border-indigo-200/90 bg-indigo-50 px-2.5 py-0.5 text-[12px] font-bold text-indigo-800 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-300';

interface Props {
  variant: 'bar' | 'log';
  icons: string[];
  name: string;
  /** 예고 말풍선 문구 */
  bubble?: string;
  /** 일지 날짜 (일지 머리 줄 모양) */
  date?: string;
  /** 오른쪽 끝 "상단 바 모양, 9초" */
  hint: string;
  failed: boolean;
  bindCanvas: (el: HTMLCanvasElement | null) => void;
  bindProgress: (el: HTMLElement | null) => void;
}

export function FxPreviewStrip({ variant, icons, name, bubble, date, hint, failed, bindCanvas, bindProgress }: Props) {
  return (
    <div className="px-4 pb-3">
      <div className={variant === 'bar' ? BAR : LOG}>
        <div aria-hidden className="sw-fx-layer pointer-events-none absolute inset-0 overflow-hidden">
          <canvas ref={bindCanvas} className="block h-full w-full" />
        </div>
        {variant === 'log' && date && (
          <span className="relative flex shrink-0 items-center gap-2">
            <span className="text-[13px] font-semibold tabular-nums text-slate-600 dark:text-slate-300 v2:text-[var(--v2-muted)]">{date}</span>
            <span data-shift="야간" className={NIGHT}>
              <span className="h-[6px] w-[6px] shrink-0 rounded-full bg-indigo-500 dark:bg-indigo-400" />야간
            </span>
          </span>
        )}
        <span className="relative flex min-w-0 items-center gap-1.5">
          {icons.map(c => <FxIcon key={c} code={c} />)}
          <span className="truncate text-[13px] font-semibold">{name}</span>
          {bubble && <span className={BUBBLE}>{bubble}</span>}
        </span>
        <span className={`relative ml-auto shrink-0 text-right text-[12px] ${MUTED}`}>
          {failed ? '이 창에서는 움직임을 그릴 수 없습니다.' : hint}
        </span>
        <span ref={bindProgress} style={{ transform: 'scaleX(0)' }}
          className="absolute bottom-0 left-0 right-0 h-[2px] origin-left bg-current opacity-55" />
      </div>
    </div>
  );
}
