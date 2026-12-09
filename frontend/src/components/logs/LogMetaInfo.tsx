import type { LogDetail } from '../../types/log';
import { WeatherLine } from '../fx/WeatherLine';

const SHIFT_BADGE: Record<string, string> = {
  주간: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  야간: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  주야: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  비번: 'bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-100',
  공휴: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
};
const SHIFT_BADGE_DEFAULT = 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300';
const LABEL = 'text-slate-500 dark:text-slate-400';

interface Props {
  detail: LogDetail;
  onEdit?: () => void;
  isAdmin?: boolean;
}

function fmtDatetime(iso: string): string {
  const d = new Date(iso);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd} ${hh}:${mi}`;
}

export function LogMetaInfo({ detail, onEdit, isAdmin = false }: Props) {
  const teamLabel = detail.team === 'day' ? '주간' : detail.team ? `${detail.team}조` : null;
  const isModified = detail.updated_at !== detail.created_at;

  return (
    <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12px] dark:bg-slate-900 dark:border-slate-700 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
      {/* 새 화면: 날짜·근무·팀은 위 머리 막대에 이미 있어 숨긴다 */}
      <span className="text-slate-500 shrink-0 dark:text-slate-300 v2:hidden">
        <span className={`${LABEL} mr-1`}>날짜</span>
        <span className="font-semibold text-slate-700 dark:text-slate-100">{detail.date}</span>
      </span>

      <span data-shift={detail.shift_type} className={`v2-shift v2:hidden px-2 py-0.5 rounded font-semibold shrink-0 ${SHIFT_BADGE[detail.shift_type] ?? SHIFT_BADGE_DEFAULT}`}>
        {detail.shift_type}
      </span>

      {teamLabel && (
        <span className="font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded shrink-0 dark:bg-slate-800 dark:text-slate-200 v2:hidden">
          {teamLabel}
        </span>
      )}

      <span className="text-slate-500 shrink-0 dark:text-slate-300">
        <span className={`${LABEL} mr-1`}>작성자</span>
        <span className="font-semibold text-slate-700 dark:text-slate-100">{detail.author_name ?? '작성자 없음'}</span>
      </span>

      {(!!detail.weather?.length || !!detail.inherited) && (
        <span className="inline-flex shrink-0 items-center gap-1.5 text-slate-700 dark:text-slate-200">
          <span className={LABEL}>날씨</span>
          <WeatherLine items={detail.weather ?? []} inherited={detail.inherited} />
        </span>
      )}

      {detail.participants.length > 0 && (
        <span className="hidden v2:inline-flex flex-wrap items-center gap-1.5 text-slate-500 dark:text-slate-300">
          <span className={LABEL}>참여</span>
          {detail.participants.map(p => (
            <span
              key={p.user_id}
              className={`rounded px-2 py-0.5 font-medium ${p.role === 'overtime' ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}
            >
              {p.name ?? `#${p.user_id}`}
            </span>
          ))}
        </span>
      )}

      <span className={`${LABEL} shrink-0`}>
        작성<span className="text-slate-500 dark:text-slate-300">{fmtDatetime(detail.created_at as unknown as string)}</span>
      </span>

      {isModified && (
        <span className={`${LABEL} shrink-0`}>
          수정<span className="text-slate-500 dark:text-slate-300">{fmtDatetime(detail.updated_at as unknown as string)}</span>
        </span>
      )}
      {isAdmin && onEdit && (
        <button
          onClick={onEdit}
          className="ml-auto shrink-0 inline-flex h-[28px] min-w-[56px] items-center justify-center text-[12px] font-semibold px-2.5 border border-slate-200 bg-white rounded-md text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-400/45 dark:hover:text-sky-300 transition v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:hover:bg-[var(--v2-hover)]"
        >
          수정
        </button>
      )}
    </div>
  );
}
