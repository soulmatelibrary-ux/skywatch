// 단계 네 칸: 상단 3px 굵은 색 띠를 제거하고 메인화면 카드 + 상태 점 스타일로 통일.
import { STAGES, type StageKey, type StageSummary } from '../../../utils/changeSetStages';
import { MUTED, STRONG } from './csStyles';

interface Props {
  summaries: Record<StageKey, StageSummary>;
  onJump: (key: StageKey) => void;
}

const BASE = 'min-h-[56px] rounded-xl border px-3 py-2 text-left transition v2:rounded-md';
const FILLED = 'border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-blue-300 hover:bg-blue-50/30 dark:border-slate-700/85 dark:bg-slate-900 dark:shadow-none dark:hover:border-sky-400/50 dark:hover:bg-slate-800/80 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:shadow-none v2:hover:bg-[var(--v2-hover)]';
const QUIET = 'border-slate-200/90 bg-white hover:bg-slate-50 dark:border-slate-700/85 dark:bg-slate-900 dark:hover:bg-slate-800/80 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]';
const EMPTY = 'border-dashed border-slate-200/90 bg-slate-50/70 hover:bg-slate-100/70 dark:border-slate-700 dark:bg-slate-800/45 dark:hover:bg-slate-800 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]';

export function StageStrip({ summaries, onJump }: Props) {
  return (
    <nav aria-label="단계" className="mb-1 mt-3.5 grid grid-cols-4 gap-2 @max-[760px]:grid-cols-2">
      {STAGES.map(({ key, name }) => {
        const s = summaries[key];
        const cls = !s.filled ? EMPTY : s.quiet ? QUIET : FILLED;
        const dot = !s.filled
          ? 'bg-slate-300 dark:bg-slate-600'
          : s.quiet
            ? 'bg-slate-400 dark:bg-slate-500'
            : 'bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]';
        return (
          <button key={key} type="button" onClick={() => onJump(key)} className={`${BASE} ${cls}`}>
            <span className="flex items-center gap-1.5">
              <span className={`h-[6px] w-[6px] shrink-0 rounded-full ${dot}`} />
              <span className={`text-[12.5px] font-bold ${s.filled ? STRONG : MUTED}`}>{name}</span>
            </span>
            <span className={`mt-0.5 block text-[11.5px] leading-[1.4] ${MUTED}`}>{s.text}</span>
          </button>
        );
      })}
    </nav>
  );
}
