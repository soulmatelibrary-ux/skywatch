// 근무일지 공통 디자인 토큰 — 업무일지·PR관리(PrSectionBar)와 동일한 색·테두리·버튼 규격 + v2 변형 유지
import { V2_INPUT, V2_OUTLINE, V2_PANEL, V2_PANEL_HEAD, V2_PRIMARY, V2_SEG_OFF, V2_SEG_ON } from '../common/v2Styles';

export const SL_PAGE_BG = 'bg-[#F3F6F9] dark:bg-[#0B1524] v2:bg-[var(--v2-bg)]';

export const SL_CARD = `rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-slate-700/85 dark:bg-slate-900 dark:shadow-none ${V2_PANEL}`;

export const SL_PANEL_HEAD = `flex min-h-[42px] items-center gap-2 border-b border-slate-200/90 bg-slate-50/90 px-4 py-2 text-[13.5px] font-bold text-slate-800 dark:border-slate-700/85 dark:bg-slate-800/85 dark:text-slate-100 v2:border-[var(--v2-line-soft)] v2:bg-[var(--v2-panel)] ${V2_PANEL_HEAD}`;

export const SL_BTN = `inline-flex h-[32px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200/90 bg-white px-3 text-[12.5px] font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:shadow-none dark:hover:border-sky-400/50 dark:hover:bg-sky-500/10 dark:hover:text-sky-300 ${V2_OUTLINE} v2:shadow-none`;

export const SL_BTN_SM = `inline-flex h-[28px] items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-slate-200/90 bg-white px-2.5 text-[12px] font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-sky-400/50 dark:hover:bg-sky-500/10 dark:hover:text-sky-300 ${V2_OUTLINE} v2:shadow-none`;

export const SL_SOFT_BTN = `inline-flex h-[30px] items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50/75 px-3 text-[12px] font-semibold text-blue-700 transition hover:bg-blue-100/80 disabled:cursor-not-allowed disabled:opacity-40 dark:border-sky-400/40 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25 ${V2_OUTLINE} v2:text-[var(--v2-text)]`;

export const SL_PRIMARY = `inline-flex h-[32px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-3.5 text-[12.5px] font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 ${V2_PRIMARY} v2:shadow-none`;

export const SL_PRIMARY_SM = `inline-flex h-[28px] items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-blue-600 px-2.5 text-[12px] font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 ${V2_PRIMARY} v2:shadow-none`;

export const SL_INPUT = `h-[32px] rounded-lg border border-slate-200/90 bg-white px-2.5 text-[12.5px] text-slate-800 outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder:text-slate-400 dark:[color-scheme:dark] ${V2_INPUT} aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-red-500/20 dark:aria-[invalid=true]:border-red-400 dark:aria-[invalid=true]:ring-red-400/25 v2:aria-[invalid=true]:border-red-500`;

export const SL_SEG_WRAP = 'inline-flex h-[32px] overflow-hidden rounded-lg border border-slate-200/90 dark:border-slate-700 v2:rounded-md v2:border-[var(--v2-line)]';

export const SL_SEG_ON = `bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950 ${V2_SEG_ON}`;

export const SL_SEG_OFF = `bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 ${V2_SEG_OFF}`;
