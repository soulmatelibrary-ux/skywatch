// 건 상세 칸 머리 (44px): 돌아가기 버튼 + 제목 + [반쪽 창으로 열기][건 삭제]
import type { ReactNode } from 'react';
import { openChangeSetPopup } from '../../../utils/openChangeSetPopup';
import { V2_PANEL_HEAD } from '../../common/v2Styles';
import { BTN_SM, CLOSE_LABEL, DANGER_SM } from './csStyles';

interface Props {
  title?: string;
  back?: { label: string; onClick: () => void } | null;
  setId?: number | null;
  showPopupButton?: boolean;
  onDelete?: () => void;
  children?: ReactNode;
}

export function ChangeSetPaneHeader({ title, back, setId, showPopupButton = true, onDelete, children }: Props) {
  const close = back?.label === CLOSE_LABEL ? back : null;   // 닫기는 오른쪽 끝, 돌아가기는 왼쪽
  const ret = close ? null : back;
  return (
    <div className={`sw-print-hide flex h-[44px] shrink-0 items-center gap-2 border-b border-slate-200/90 bg-slate-50/90 px-5 dark:border-slate-700/85 dark:bg-slate-800/85 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] ${V2_PANEL_HEAD}`}>
      {ret && (
        <button type="button" onClick={ret.onClick} className={BTN_SM.replace('px-2.5 ', 'px-2 ')}>
          ‹ {ret.label}
        </button>
      )}
      {(title || (!ret && setId)) && (
        <span className="flex items-center gap-2 text-[13px] font-semibold text-slate-600 dark:text-slate-300 v2:text-[var(--v2-muted)]">
          <span className="h-[7px] w-[7px] shrink-0 rounded-xs bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]" />
          {title ?? '변경 건 상세'}
        </span>
      )}
      <span className="flex-1" />
      {children}
      {setId && showPopupButton && (
        <button type="button" onClick={() => openChangeSetPopup(setId)} className={BTN_SM}>반쪽 창으로 열기</button>
      )}
      {setId && onDelete && (
        <>
          {showPopupButton && <span aria-hidden="true" className="mx-0.5 h-[16px] w-px bg-slate-200 dark:bg-slate-700 v2:bg-[var(--v2-line)]" />}
          <button type="button" onClick={onDelete} className={DANGER_SM}>건 삭제</button>
        </>
      )}
      {close && (
        <button type="button" onClick={close.onClick} title="오른쪽 칸 닫기 (Esc)" aria-label="오른쪽 칸 닫기" className={BTN_SM.replace('px-2.5 ', 'px-2 ')}>
          ✕ {CLOSE_LABEL}
        </button>
      )}
    </div>
  );
}
