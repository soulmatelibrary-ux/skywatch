// PR 검증하기 위 현황 줄 (작업 037): 전체(검증한 PR·보고서) + 로그인한 근무자의 한 건·남은 건.
// [남은 N건]을 누르면 목록을 "내가 안 한 PR"로 거른다(다시 누르면 전체).
interface Props {
  total: number;
  verified: number;
  reports: number;
  /** 로그인한 근무자가 보고서를 남긴 PR 수 (로그인 정보가 없으면 null) */
  mine: number | null;
  myName?: string;
  excludedCount?: number;
  todoActive: boolean;
  onToggleTodo: () => void;
}

const NUM = 'tabular-nums font-bold';

export function PrVerifySummary({ total, verified, reports, mine, myName, excludedCount = 0, todoActive, onToggleTodo }: Props) {
  const left = mine == null ? 0 : Math.max(total - mine, 0);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-slate-700 dark:text-slate-200 v2:text-[var(--v2-text)]">
      <span className="font-semibold">
        전체 PR <span className={NUM}>{total}</span>건 · 검증한 PR <span className={NUM}>{verified}</span>건 · 보고서 <span className={NUM}>{reports}</span>건
        {excludedCount > 0 && <span className="ml-1 font-normal text-slate-500 dark:text-slate-400">({excludedCount}건 제외)</span>}
      </span>
      {mine != null && total > 0 && (
        <span className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-[3px] dark:border-sky-400/40 dark:bg-sky-500/15 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
          <span className="font-semibold text-blue-700 dark:text-sky-300">{myName ? `${myName}(나)` : '나'}</span>
          <span>한 PR <span className={NUM}>{mine}</span>건</span>
          <span aria-hidden="true">·</span>
          {left > 0 ? (
            <button type="button" onClick={onToggleTodo} aria-pressed={todoActive}
              title={todoActive ? '전체 PR 보기' : '내가 아직 검증하지 않은 PR만 보기'}
              className={`rounded px-1.5 font-semibold underline-offset-2 hover:underline ${todoActive
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                : 'text-amber-800 dark:text-amber-300'}`}>
              남은 PR <span className={NUM}>{left}</span>건{todoActive ? ' ✕' : ' 보기'}
            </button>
          ) : (
            <span className="font-semibold text-green-700 dark:text-green-300">모두 검증함</span>
          )}
        </span>
      )}
      <span className="text-[11.5px] font-normal text-slate-500 dark:text-slate-400">검증 결과와 보고서는 모든 근무자가 볼 수 있습니다.</span>
    </div>
  );
}
