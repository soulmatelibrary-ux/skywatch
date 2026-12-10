// 1년 보기 자세히 위 이전/다음 줄 (작업 032): 목록 화면 순서(거르기 반영)로 옆 줄의 자세히를 연다.
import type { RowNav } from '../../../hooks/useYearRowSelect';
import { BTN_SM, MUTED } from './csStyles';

const NAV_BTN = BTN_SM.replace('px-2.5 ', 'px-2 ');

export function DetailNav({ nav }: { nav: RowNav }) {
  return (
    <nav aria-label="1년 보기 목록 이동"
      className="sw-print-hide flex h-[36px] shrink-0 items-center gap-2 border-b border-slate-200/90 bg-slate-50/60 px-5 dark:border-slate-700/85 dark:bg-slate-800/40 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
      <button type="button" onClick={nav.prev} disabled={!nav.prev} title="목록의 앞 줄" className={NAV_BTN}>‹ 이전</button>
      <span className={`min-w-[52px] text-center text-[12px] font-semibold tabular-nums ${MUTED}`} aria-live="polite">
        {nav.pos} / {nav.total}
      </span>
      <button type="button" onClick={nav.next} disabled={!nav.next} title="목록의 다음 줄" className={NAV_BTN}>다음 ›</button>
      <span className={`ml-auto truncate text-[12px] ${MUTED}`}>목록 순서 · 거르기 반영</span>
    </nav>
  );
}
