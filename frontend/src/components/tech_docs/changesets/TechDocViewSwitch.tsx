// 관제문서 창 왼쪽 칸 맨 위 "문서 | 변경 건" 전환 (2-1). 세 칸 머리 높이(44px)와 수평선을 맞춘다.
import type { TechDocView } from '../../../hooks/useChangeSetWorkspace';
import { V2_PANEL_HEAD } from '../../common/v2Styles';

const BTN = 'h-[28px] rounded-md text-[12.5px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
const ON = 'bg-white font-bold text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white v2:bg-[var(--v2-accent)] v2:text-[var(--v2-accent-text)]';
const OFF = 'font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200';

export function TechDocViewSwitch({ view, onChange }: { view: TechDocView; onChange: (v: TechDocView) => void }) {
  return (
    <div className={`sw-print-hide flex h-[44px] shrink-0 items-center border-b border-slate-200/90 bg-slate-50/90 px-2.5 dark:border-slate-700/85 dark:bg-slate-800/85 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] ${V2_PANEL_HEAD}`}>
      <div
        role="group"
        aria-label="보기 바꾸기"
        className="grid w-full grid-cols-2 gap-0.5 rounded-lg border border-slate-200/80 bg-slate-200/65 p-0.5 dark:border-slate-700 dark:bg-slate-900/90 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]"
      >
        <button type="button" aria-pressed={view === 'docs'} onClick={() => onChange('docs')} className={`${BTN} ${view === 'docs' ? ON : OFF}`}>문서</button>
        <button type="button" aria-pressed={view === 'sets'} onClick={() => onChange('sets')} className={`${BTN} ${view === 'sets' ? ON : OFF}`}>변경 건</button>
      </div>
    </div>
  );
}
