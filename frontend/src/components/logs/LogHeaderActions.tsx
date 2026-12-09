// 일지 보기 창 머리 막대의 오른쪽 버튼 묶음 — 버튼·이름·권한은 그대로, 새 화면(v2)에서만 색 체계·삭제 분리를 입힌다
import { openShiftRead } from '../../hooks/useLogChannel';
import { V2_OUTLINE } from '../common/v2Styles';

interface Props {
  date: string;
  shiftType: string;
  readCount: number;
  totalActiveUsers?: number;
  referenceOpen: boolean;
  onToggleReadPanel: () => void;
  onToggleReferencePanel?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onClose: () => void;
}

const FOCUS = 'v2:focus-visible:ring-2 v2:focus-visible:ring-[var(--v2-accent)] v2:focus-visible:outline-none';
const OUTLINE = `${V2_OUTLINE} v2:text-[var(--v2-text)] ${FOCUS}`;
const REF_OPEN = `v2:rounded-md v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)] v2:hover:bg-[var(--v2-accent-soft)] ${FOCUS}`;

export function LogHeaderActions({
  date, shiftType, readCount, totalActiveUsers, referenceOpen,
  onToggleReadPanel, onToggleReferencePanel, onEdit, onDelete, onClose,
}: Props) {
  const readLabel = totalActiveUsers ? `${readCount}/${totalActiveUsers}명` : `${readCount}명`;
  const readTitle = `읽은 사람 ${readLabel} — 눌러서 누가 읽었는지 보기`;

  return (
    <div className="flex items-center gap-1.5 shrink-0" onMouseDown={e => e.stopPropagation()}>
      {onDelete && (
        <>
          <button
            onClick={onDelete}
            className={`inline-flex h-[30px] min-w-[54px] items-center justify-center px-2.5 border border-red-200/85 dark:border-red-400/30 bg-white dark:bg-slate-900 text-red-700 dark:text-red-300 rounded-lg text-[12.5px] font-semibold hover:bg-red-50 dark:hover:bg-red-500/15 transition v2:rounded-md v2:border-transparent v2:bg-transparent v2:text-red-600 v2:hover:bg-red-50 v2:dark:text-red-300 v2:dark:hover:bg-red-500/20 ${FOCUS}`}
          >
            삭제
          </button>
          <span aria-hidden="true" className="mx-[2px] h-[18px] w-px bg-slate-200 dark:bg-slate-700 v2:bg-[var(--v2-line)]" />
        </>
      )}

      <button
        onClick={onToggleReadPanel}
        title={readTitle}
        aria-label={readTitle}
        className={`inline-flex h-[30px] min-w-[70px] items-center justify-center gap-1.5 px-2.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 rounded-lg text-[12.5px] font-medium hover:border-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/80 transition ${OUTLINE}`}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        <span className="tabular-nums">{readLabel}</span>
      </button>

      {['주간', '야간', '주야'].includes(shiftType) && (
        <button
          onClick={() => openShiftRead(date, shiftType)}
          title="같은 근무를 신규 근무일지 보기 화면으로 엽니다"
          className={`inline-flex h-[30px] min-w-[74px] items-center justify-center px-2.5 border border-sky-200 dark:border-sky-400/35 bg-sky-50/70 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 rounded-lg text-[12.5px] font-semibold hover:bg-sky-100/80 dark:hover:bg-sky-500/20 transition ${OUTLINE}`}
        >
          신규 화면
        </button>
      )}

      {onToggleReferencePanel && (
        <button
          onClick={onToggleReferencePanel}
          aria-pressed={referenceOpen}
          className={`inline-flex h-[30px] min-w-[74px] items-center justify-center px-2.5 border rounded-lg text-[12.5px] font-semibold transition ${
            referenceOpen
              ? `border-blue-300 bg-blue-50 text-blue-700 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-300 ${REF_OPEN}`
              : `border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100/80 dark:border-emerald-400/35 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20 ${OUTLINE}`
          }`}
        >
          참고일지
        </button>
      )}

      {onEdit && (
        <button
          onClick={onEdit}
          className={`inline-flex h-[30px] min-w-[74px] items-center justify-center px-3 border border-blue-200 dark:border-sky-400/40 bg-blue-50/75 dark:bg-sky-500/15 text-blue-700 dark:text-sky-300 rounded-lg text-[12.5px] font-semibold hover:bg-blue-100/80 dark:hover:bg-sky-500/25 transition ${OUTLINE}`}
        >
          전체수정
        </button>
      )}

      <button
        onClick={onClose}
        aria-label="일지 닫기"
        title="닫기 (Esc)"
        className={`inline-flex h-[30px] w-[30px] items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded-lg transition v2:rounded-md v2:text-[var(--v2-muted)] v2:hover:bg-[var(--v2-hover)] v2:hover:text-[var(--v2-text)] ${FOCUS}`}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
