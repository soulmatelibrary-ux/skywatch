// PR관리(개별 PR 목록 · 버전별 검증·보고) 공통 상단 탭 막대 및 메인화면 통일 CSS 토큰
import { useNavigate } from 'react-router-dom';
import { V2_INPUT, V2_OUTLINE, V2_PANEL, V2_PANEL_HEAD, V2_PRIMARY } from '../common/v2Styles';

export const PR_BTN = `inline-flex h-[32px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200/90 bg-white px-3 text-[12.5px] font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 disabled:pointer-events-none disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:shadow-none dark:hover:border-sky-400/50 dark:hover:bg-sky-500/10 dark:hover:text-sky-300 ${V2_OUTLINE} v2:shadow-none`;

export const PR_BTN_SM = `inline-flex h-[28px] items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-slate-200/90 bg-white px-2.5 text-[12px] font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 disabled:pointer-events-none disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-sky-400/50 dark:hover:bg-sky-500/10 dark:hover:text-sky-300 ${V2_OUTLINE} v2:shadow-none`;

export const PR_PRIMARY = `inline-flex h-[32px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-3.5 text-[12.5px] font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:pointer-events-none disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 ${V2_PRIMARY} v2:shadow-none`;

export const PR_PRIMARY_SM = `inline-flex h-[28px] items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-blue-600 px-2.5 text-[12px] font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:pointer-events-none disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 ${V2_PRIMARY} v2:shadow-none`;

export const PR_SOFT_BTN = `inline-flex h-[30px] items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50/75 px-2.5 text-[12px] font-semibold text-blue-700 transition hover:bg-blue-100/80 disabled:pointer-events-none disabled:opacity-40 dark:border-sky-400/40 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25 ${V2_OUTLINE} v2:text-[var(--v2-text)]`;

export const PR_DANGER_BTN = 'inline-flex h-[30px] items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-red-200/85 bg-white px-2.5 text-[12px] font-semibold text-red-700 transition hover:bg-red-50 disabled:pointer-events-none disabled:opacity-40 dark:border-red-400/35 dark:bg-slate-900 dark:text-red-300 dark:hover:bg-red-500/15 v2:rounded-md';

export const PR_INPUT = `h-[32px] rounded-lg border border-slate-200/90 bg-white px-2.5 text-[12.5px] font-normal text-slate-800 outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder:text-slate-400 dark:[color-scheme:dark] ${V2_INPUT}`;

export const PR_CARD = `rounded-xl border border-slate-200/90 bg-white dark:border-slate-700/85 dark:bg-slate-900 ${V2_PANEL}`;

export const PR_SUB_BOX = `rounded-xl border border-slate-200/80 bg-slate-50/80 dark:border-slate-700/80 dark:bg-slate-800/55 ${V2_PANEL}`;

export const PR_PANE_HEAD = `flex min-h-[44px] shrink-0 items-center justify-between gap-2 border-b border-slate-200/90 bg-slate-50/90 px-4 py-2 dark:border-slate-700/85 dark:bg-slate-800/85 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] ${V2_PANEL_HEAD}`;

export const PR_MODAL_BACKDROP = 'fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]';

export const PR_MODAL_PANEL = `flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xl dark:border-slate-700/85 dark:bg-slate-900 ${V2_PANEL}`;

export const PR_LABEL = 'mb-1 block text-[12px] font-semibold text-slate-700 dark:text-slate-300';

export function PrSearchIcon({ className = '' }: { className?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true"
      className={`pointer-events-none text-slate-500 dark:text-slate-400 ${className}`}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

const TABS = [
  { id: 'issues', label: '개별 PR 목록', path: '/issues' },
  { id: 'batches', label: '버전별 검증·보고', path: '/pr-batches' },
] as const;

export function PrSectionBar({ active }: { active: 'issues' | 'batches' }) {
  const navigate = useNavigate();
  return (
    <div className="flex shrink-0 items-end gap-0 border-b border-slate-200/90 bg-white px-5 pt-1.5 dark:border-slate-700/85 dark:bg-[#0f172a] v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:px-4 v2:pt-0">
      <h1 className="mr-4 self-center pb-1 text-[15px] font-bold tracking-[-0.01em] text-slate-800 dark:text-slate-100 v2:hidden">
        PR관리
      </h1>
      {TABS.map(tab => {
        const on = tab.id === active;
        return (
          <button
            key={tab.id}
            type="button"
            aria-current={on ? 'page' : undefined}
            onClick={() => { if (!on) navigate(tab.path); }}
            className={`whitespace-nowrap border-b-2 px-4 py-2 text-[13px] font-semibold transition v2:px-3.5 v2:pb-2.5 v2:pt-3 ${
              on
                ? 'border-blue-600 text-blue-600 dark:border-sky-400 dark:text-sky-400 v2:border-[var(--v2-accent)] v2:text-[var(--v2-accent)]'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 v2:font-medium v2:text-[var(--v2-muted)]'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
