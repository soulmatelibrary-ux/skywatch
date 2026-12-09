// ③ 배포일 줄 (작업 024 2-2, 올리기 표 아래 고정): 문서에서 찾은 날짜 칩(눌러야 들어감, 24:00 이후면 두 날짜·기본 선택 없음 — 결정 5)
// · [배포일 고르기 ▾] · [그만두기][N개 올리기]. 묶음이 정해진 채 열렸으면 "… 묶음에 붙임" 한 줄.
import type { DeployOptions } from '../../../types/deploySet';
import type { DatePick } from '../../../utils/deployPick';
import { DeployDatePicker } from './DeployDatePicker';
import { BTN, MUTED, PRIMARY, STRONG } from './csStyles';

export interface DateChip { key: string; place: string; date: string | null; label: string }

interface Props {
  presetLabel?: string;
  chips: { place: string; items: DateChip[] }[];
  chosen: Set<string>;
  onChip: (key: string) => void;
  options: DeployOptions | null;
  pick: DatePick;
  onPick: (p: DatePick) => void;
  decisionText: string | null;
  warn: string | null;
  count: number;
  canSubmit: boolean;
  busy: boolean;
  onCancel: () => void;
  onSubmit: () => void;
}

const CHIP = 'h-[28px] whitespace-nowrap rounded-full border px-2.5 text-[12.5px] font-bold tabular-nums transition';
const chipCls = (on: boolean) => `${CHIP} ${on
  ? 'border-blue-600 bg-blue-600 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-slate-950 v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent)] v2:text-[var(--v2-accent-text)]'
  : 'border-dashed border-blue-600 bg-white text-blue-700 hover:bg-blue-50 dark:border-sky-400 dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-sky-500/15 v2:border-[var(--v2-accent)] v2:bg-[var(--v2-panel)] v2:text-[var(--v2-accent)]'}`;

export function UploadDeployLine(p: Props) {
  return (
    <div className="sw-print-hide flex shrink-0 flex-wrap items-center gap-x-2.5 gap-y-2 border-t border-slate-200 bg-slate-50 px-4 py-3 text-[13px] dark:border-slate-700 dark:bg-slate-800/60 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
      <span className={`font-bold ${STRONG}`}>배포일</span>
      {p.presetLabel ? <span className={`font-semibold ${STRONG}`}>{p.presetLabel}</span> : <>
        {p.chips.map(g => (
          <span key={g.place} className="inline-flex flex-wrap items-center gap-1.5">
            {p.chips.length > 1 && <span className={`text-[12.5px] font-semibold ${MUTED}`}>{g.place}</span>}
            {g.items.map(c => (
              <button key={c.key} type="button" aria-pressed={p.chosen.has(c.key)} onClick={() => p.onChip(c.key)} className={chipCls(p.chosen.has(c.key))}>{c.label}</button>
            ))}
          </span>
        ))}
        <DeployDatePicker options={p.options} value={p.pick} onChange={p.onPick} />
      </>}
      <span className="flex-1" />
      {p.warn && <span role="alert" className="text-[12.5px] font-semibold text-amber-700 dark:text-amber-300">{p.warn}</span>}
      <button type="button" onClick={p.onCancel} className={BTN}>그만두기</button>
      <button type="button" disabled={!p.canSubmit || p.busy} onClick={p.onSubmit} className={PRIMARY}>{p.busy ? '올리는 중…' : `${p.count}개 올리기`}</button>
      {p.decisionText && !p.presetLabel && (
        <span className="basis-full text-[12px] font-semibold text-amber-700 dark:text-amber-300">
          문서: "{p.decisionText}"{p.chips.some(g => g.items.some(c => c.label.includes('0시'))) && ' · 24:00 이후는 다음날 0시'}
        </span>
      )}
    </div>
  );
}
