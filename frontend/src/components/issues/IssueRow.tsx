import { useEffect, useState } from 'react';
import type { IssueListItem, IssueStatus } from '../../types/issue';
import { ISSUE_STATUSES, STATUS_STYLE } from './IssueTable';

interface Props {
  item: IssueListItem;
  isSelected: boolean;
  isChecked: boolean;
  onSelect: (id: number) => void;
  onCheck: (id: number, checked: boolean) => void;
  onOpenPopup?: (id: number) => void;
  onStatusChange?: (id: number, status: IssueStatus) => void;
}

export function IssueRow({ item, isSelected, isChecked, onSelect, onCheck, onOpenPopup, onStatusChange }: Props) {
  const [pendingStatus, setPendingStatus] = useState<IssueStatus | null>(null);

  useEffect(() => { setPendingStatus(null); }, [item.status]);

  const displayStatus = pendingStatus ?? item.status;
  const style = STATUS_STYLE[displayStatus] ?? STATUS_STYLE['진행중'];
  const creatorName = item.created_by_name?.trim() || '관리자';

  return (
    <div
      className={`group relative transition-colors ${
        isSelected
          ? 'bg-blue-50/75 dark:bg-sky-500/15 v2:bg-[var(--v2-accent-soft)]'
          : 'bg-white hover:bg-slate-50/90 dark:bg-slate-900 dark:hover:bg-slate-800/65 v2:bg-[var(--v2-panel)] v2:hover:bg-[var(--v2-hover)]'
      }`}
    >
      <div className="flex items-center gap-2 px-4 pb-1 pt-2.5">
        <input
          type="checkbox"
          checked={isChecked}
          onChange={e => onCheck(item.id, e.target.checked)}
          onClick={e => e.stopPropagation()}
          className="h-3.5 w-3.5 shrink-0 cursor-pointer rounded border-slate-300 accent-blue-600 dark:border-slate-600"
        />
        <select
          value={displayStatus}
          onChange={e => {
            const next = e.target.value as IssueStatus;
            setPendingStatus(next);
            onStatusChange?.(item.id, next);
          }}
          onClick={e => e.stopPropagation()}
          aria-label="상태 변경"
          className={`cursor-pointer rounded-md border-0 px-1.5 py-0.5 text-[11px] font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:[color-scheme:dark] ${style.badge}`}
        >
          {ISSUE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        {item.kac_pr_no && (
          <span className="shrink-0 font-mono text-[12px] font-bold text-blue-700 dark:text-sky-300 v2:text-[var(--v2-accent)]">
            {item.kac_pr_no}
          </span>
        )}
        {item.lm_pr_no && (
          <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {item.lm_pr_no}
          </span>
        )}
        <span className="ml-auto shrink-0 font-mono text-[11.5px] tabular-nums text-slate-500 dark:text-slate-400">
          {item.reg_date}
        </span>
        {onOpenPopup && (
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onOpenPopup(item.id);
            }}
            title="팝업으로 열기"
            aria-label="팝업으로 열기"
            className="shrink-0 rounded-md p-1 text-slate-500 opacity-0 transition hover:bg-slate-200/70 hover:text-blue-600 focus:opacity-100 group-hover:opacity-100 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-sky-300"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </button>
        )}
      </div>

      <button type="button" onClick={() => onSelect(item.id)} className="w-full px-4 pb-2.5 text-left">
        <div className={`mb-1.5 line-clamp-2 text-[13px] font-semibold leading-snug ${
          isSelected
            ? 'text-blue-900 dark:text-white v2:text-[var(--v2-text)]'
            : 'text-slate-800 dark:text-slate-100 v2:text-[var(--v2-text)]'
        }`}>
          {item.title}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(item.version || item.mod_version) && (
            <div className="flex shrink-0 items-center gap-1">
              {item.version && (
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {item.version}
                </span>
              )}
              {item.version && item.mod_version && <span className="text-[11px] text-slate-500 dark:text-slate-400">/</span>}
              {item.mod_version && (
                <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  {item.mod_version}
                </span>
              )}
            </div>
          )}
          {item.action_date && item.action_date !== item.reg_date && (
            <span className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">조치 {item.action_date}</span>
          )}
          <div className="ml-auto flex shrink-0 items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-slate-50 px-2 py-0.5 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <span className="text-slate-500 dark:text-slate-400">작성자</span>
              <b className="font-semibold text-slate-700 dark:text-slate-200">{creatorName}</b>
            </span>
            {item.comment_count > 0 && <span>댓글 {item.comment_count}</span>}
            {item.attachment_count > 0 && <span>첨부 {item.attachment_count}</span>}
            {item.assigned_to_name && <span className="font-medium text-slate-600 dark:text-slate-300">{item.assigned_to_name}</span>}
          </div>
        </div>
      </button>
    </div>
  );
}
