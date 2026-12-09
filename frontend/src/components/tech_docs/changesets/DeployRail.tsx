// 진행 레일 (작업 024 2-4, 이 화면의 개성 한 곳): 계획 ● ─ 결과 ● ─ 14칸 눈금(7일째 긴 눈금) ─ ○ 2주 확인.
// 오늘 ▼ "오늘 · D-3" / 지나면 빨간 막대 + "+4일" / 배포 아님은 점선 "2주 확인 없음". 상태는 글자(aria-label)로도 말한다.
import type { DeployDetail } from '../../../types/deploySet';
import { elapsedDays, hasRole, statusText } from '../../../utils/deployStatus';
import { MUTED, STRONG } from './csStyles';

type Station = 'on' | 'mark' | 'empty' | 'na';
const STN: Record<Station, string> = {
  on: 'border-2 border-blue-600 bg-blue-600 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-slate-950 v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent)] v2:text-[var(--v2-accent-text)]',
  mark: 'border-2 border-dashed border-blue-600 bg-blue-50 text-blue-700 dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-300 v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]',
  empty: 'border-2 border-slate-500 bg-white dark:border-slate-400 dark:bg-slate-900 v2:border-[var(--v2-muted)] v2:bg-[var(--v2-panel)]',
  na: 'border-2 border-dashed border-slate-500 bg-white dark:border-slate-400 dark:bg-slate-900 v2:border-[var(--v2-muted)] v2:bg-[var(--v2-panel)]',
};
const STATE_TEXT: Record<Station, string> = { on: '문서 있음', mark: '문서 없이 완료', empty: '비어 있음', na: '해당 없음' };

function Stn({ s, name }: { s: Station; name: string }) {
  return (
    <span role="img" aria-label={`${name} ${STATE_TEXT[s]}`} title={`${name} ${STATE_TEXT[s]}`}
      className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full text-[12px] font-extrabold ${STN[s]}`}>
      {s === 'on' || s === 'mark' ? '✓' : ''}
    </span>
  );
}

export function DeployRail({ d }: { d: DeployDetail }) {
  const na = d.kind === 'non_skyline';
  const plan: Station = hasRole(d.docs, 'plan') ? 'on' : 'empty';
  const result: Station = hasRole(d.docs, 'result') ? 'on' : d.applied_mark_at ? 'mark' : 'empty';
  const confirm: Station = na ? 'na' : hasRole(d.docs, 'confirm') ? 'on' : d.confirmed_mark_at ? 'mark' : 'empty';
  const applied = result !== 'empty';
  const el = elapsedDays(d);
  const late = d.status === 'late';
  const pct = d.status === 'done' ? 100 : late ? 100 : applied && el != null ? Math.max(0, Math.min(14, el)) / 14 * 100 : 0;
  const todayText = late ? `오늘 · +${-(d.days_left ?? 0)}일` : d.days_left != null ? `오늘 · D-${d.days_left}` : null;
  const showToday = applied && d.status !== 'done' && d.status !== 'cancelled' && !na && todayText;   // 취소된 묶음은 오늘 표시 없음

  const ruler = na ? (
    <div className="relative h-[30px]" role="img" aria-label="2주 확인 없음">
      <span className="absolute inset-x-0 bottom-[1px] border-t-2 border-dashed border-slate-500 dark:border-slate-400 v2:border-[var(--v2-muted)]" />
      <span className={`absolute bottom-[8px] left-1/2 -translate-x-1/2 whitespace-nowrap text-[12px] font-semibold ${MUTED}`}>2주 확인 없음</span>
    </div>
  ) : (
    <div className="relative grid h-[30px] grid-cols-[repeat(14,minmax(0,1fr))] items-end" role="img" aria-label={`적용 후 2주: ${statusText(d)}`}>
      <span className="absolute inset-x-0 bottom-0 h-[4px] rounded-full bg-slate-200 dark:bg-slate-700 v2:bg-[var(--v2-line)]" />
      <span style={{ width: `${pct}%` }}
        className={`absolute bottom-0 left-0 h-[4px] rounded-full transition-[width] duration-300 motion-reduce:transition-none ${late ? 'bg-red-600 dark:bg-red-400' : 'bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]'}`} />
      {Array.from({ length: 14 }, (_, i) => (
        <i key={i} aria-hidden="true" className={`block border-l border-slate-500 dark:border-slate-400 v2:border-[var(--v2-muted)] ${i === 0 ? 'border-l-0' : ''} ${i === 7 ? 'h-[14px]' : 'h-[8px]'}`} />
      ))}
      {showToday && (
        <span style={{ left: `${pct}%` }}
          className={`absolute bottom-[6px] flex flex-col items-center whitespace-nowrap text-[11.5px] font-bold tabular-nums ${pct > 85 ? '-translate-x-full' : '-translate-x-1/2'} ${STRONG}`}>
          {todayText}
          <span aria-hidden="true" className="mt-px h-0 w-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-slate-900 dark:border-t-slate-100 v2:border-t-[var(--v2-text)]" />
        </span>
      )}
    </div>
  );

  return (
    <div role="group" aria-label="배포 진행" className="grid grid-cols-[auto_minmax(36px,1fr)_auto_minmax(200px,3.2fr)_auto] items-center gap-x-2">
      <Stn s={plan} name="적용 계획" />
      <span className={`h-[4px] rounded-full ${applied ? 'bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]' : 'bg-slate-200 dark:bg-slate-700 v2:bg-[var(--v2-line)]'}`} />
      <Stn s={result} name="적용 결과" />
      {ruler}
      <Stn s={confirm} name="2주 확인" />
    </div>
  );
}
