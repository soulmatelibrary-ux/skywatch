import { useLogFx } from '../../hooks/useLogFx';
import type { LogDetail } from '../../types/log';
import { BAR_FX_HOST } from '../../utils/fx/fxPrefs';
import { LogFxIcons, LogFxLayer } from '../fx/LogFx';
import { highlightMentions } from '../../utils/mentionHighlight';
import { LogHeaderActions } from './LogHeaderActions';

const SHIFT_BADGE: Record<string, string> = {
  '주간': 'bg-amber-50 text-amber-800 border-amber-200/90 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/35',
  '야간': 'bg-indigo-50 text-indigo-800 border-indigo-200/90 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/35',
  '주야': 'bg-teal-50 text-teal-800 border-teal-200/90 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-400/35',
  '비번': 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  '휴가': 'bg-emerald-50 text-emerald-800 border-emerald-200/90 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/35',
  '공지': 'bg-rose-50 text-rose-700 border-rose-200/90 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/35',
};

const SHIFT_DOT: Record<string, string> = {
  '주간': 'bg-amber-500 dark:bg-amber-400',
  '야간': 'bg-indigo-500 dark:bg-indigo-400',
  '주야': 'bg-teal-500 dark:bg-teal-400',
  '비번': 'bg-slate-400 dark:bg-slate-500',
  '휴가': 'bg-emerald-500 dark:bg-emerald-400',
  '공지': 'bg-rose-500 dark:bg-rose-400',
};

const ROLE_BADGE: Record<string, string> = {
  primary: 'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-400/30',
  sub: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  support: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  overtime: 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/30',
};

interface Props {
  detail: LogDetail;
  onToggleReadPanel: () => void;
  onToggleReferencePanel?: () => void;
  onClose: () => void;
  onDelete?: () => void;
  onEdit?: () => void;
  readCount: number;
  totalActiveUsers?: number;
  onDragStart?: (e: React.MouseEvent) => void;
  isAdmin?: boolean;
  isEditing?: boolean;
  referenceOpen?: boolean;
}

export function LogDetailHeader({
  detail,
  onToggleReadPanel,
  onToggleReferencePanel,
  onClose,
  onDelete,
  onEdit,
  readCount,
  totalActiveUsers,
  onDragStart,
  isEditing = false,
  referenceOpen = false,
}: Props) {
  const teamLabel = detail.team === 'day' ? '주간' : detail.team ? `${detail.team}팀` : '';
  const shiftCls = SHIFT_BADGE[detail.shift_type] ?? 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700';
  const dotCls = SHIFT_DOT[detail.shift_type] ?? 'bg-slate-400 dark:bg-slate-500';
  const fx = useLogFx(detail);   // 그 일지 날짜 기념일·그 근무 날씨 효과 (작업 023)

  return (
    <div
      onMouseDown={onDragStart}
      className={`px-6 py-2 border-b border-slate-200/90 dark:border-slate-700/90 flex items-center gap-3 shrink-0 select-none bg-slate-50/90 dark:bg-slate-800/85 v2:min-h-[46px] v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] ${onDragStart ? 'cursor-grab' : ''} relative ${BAR_FX_HOST}`}
    >
      <LogFxLayer fx={fx} />
      <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap">
        <span className="text-[13px] font-semibold tabular-nums text-slate-600 dark:text-slate-300 shrink-0 v2:text-[var(--v2-muted)]">{detail.date}</span>
        <span data-shift={detail.shift_type} className={`v2-shift inline-flex items-center gap-1.5 text-[12px] px-2.5 py-0.5 rounded-full border font-bold shrink-0 ${shiftCls}`}>
          <span className={`h-[6px] w-[6px] rounded-full shrink-0 ${dotCls}`} />
          {detail.shift_type}
        </span>
        {teamLabel && (
          <span className="text-[12px] font-bold text-slate-700 dark:text-slate-200 bg-slate-200/70 dark:bg-slate-700/80 px-2 py-0.5 rounded-md shrink-0 v2:bg-[var(--v2-sub)] v2:text-[var(--v2-text)]">
            {teamLabel}
          </span>
        )}
        <LogFxIcons fx={fx} />
        <span className="text-[14px] font-bold text-slate-900 dark:text-slate-100 truncate v2:text-[var(--v2-text)]">
          {highlightMentions(detail.title, 'bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-medium dark:bg-sky-500/20 dark:text-sky-300 v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]')}
        </span>
        {isEditing && (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-sky-500/15 text-blue-700 dark:text-sky-300 border border-blue-200 dark:border-sky-400/35 shrink-0 v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]">
            수정 중
          </span>
        )}
        {detail.participants.length > 0 && (
          <>
            <span className="text-[12px] text-slate-500 dark:text-slate-400 shrink-0 v2:hidden">참여</span>
            {detail.participants.map(p => (
              <span
                key={p.user_id}
                className={`text-[12px] font-semibold px-2 py-0.5 rounded-md border shrink-0 v2:hidden ${ROLE_BADGE[p.role] ?? ROLE_BADGE.sub}`}
              >
                {p.name ?? `#${p.user_id}`}
              </span>
            ))}
          </>
        )}
      </div>

      <LogHeaderActions
        date={detail.date}
        shiftType={detail.shift_type}
        readCount={readCount}
        totalActiveUsers={totalActiveUsers}
        referenceOpen={referenceOpen}
        onToggleReadPanel={onToggleReadPanel}
        onToggleReferencePanel={onToggleReferencePanel}
        onEdit={onEdit}
        onDelete={onDelete}
        onClose={onClose}
      />
    </div>
  );
}
