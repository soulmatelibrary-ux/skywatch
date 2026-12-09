import type { PrBatchStatus } from '../types/prBatch';

// PR 버전 검증 화면 공통 배지 색. 진행 단계는 한 가지 색(blue/sky)으로, 주의가 필요한 상태만 구분한다.
export const BATCH_STATUS_CLS: Record<PrBatchStatus, string> = {
  합의중: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/15 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25',
  수정중: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/15 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25',
  납품대기: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/15 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25',
  검증중: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25',
  완료: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25',
  취소: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/15 dark:bg-slate-700/70 dark:text-slate-300 dark:ring-slate-500/25',
};

export const BATCH_STATUS_DOT: Record<PrBatchStatus, string> = {
  합의중: 'bg-blue-500 dark:bg-sky-400',
  수정중: 'bg-blue-500 dark:bg-sky-400',
  납품대기: 'bg-blue-500 dark:bg-sky-400',
  검증중: 'bg-amber-500 dark:bg-amber-400',
  완료: 'bg-emerald-500 dark:bg-emerald-400',
  취소: 'bg-slate-400 dark:bg-slate-500',
};

export const JUDGMENT_CLS: Record<string, string> = {
  미판정: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/15 dark:bg-slate-700/75 dark:text-slate-300 dark:ring-slate-500/25',
  PASS: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25',
  운영검증: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/20 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25',
  REJECT: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-400/25',
  보류: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25',
  제외: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/15 dark:bg-slate-700/70 dark:text-slate-300 dark:ring-slate-500/25',
};

/** 브라우저 시간대 기준 오늘 (toISOString은 UTC라 00~09시에 전날이 된다) */
export function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
