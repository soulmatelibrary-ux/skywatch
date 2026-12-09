// 변경 내역 창 아래 "지난 변경 내역" 접힘 목록 — 날짜·제목, 누르면 그날 내용 (작업 020)
import { useState } from 'react';
import type { ReleaseNoteSummary } from '../../types/releaseNote';

interface Props {
  items: ReleaseNoteSummary[];
  current: string | null;
  onSelect: (date: string) => void;
}

export function ReleaseNotesHistory({ items, current, onSelect }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-6 border-t border-slate-200 pt-3 dark:border-slate-700 v2:border-[var(--v2-line-soft)]">
      <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open} aria-controls="sw-release-history"
        className="flex w-full items-center gap-2 rounded-md px-1 py-1 text-left text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60 v2:text-[var(--v2-text)] v2:hover:bg-[var(--v2-hover)]">
        <span aria-hidden className={`inline-block text-[11px] transition-transform ${open ? 'rotate-90' : ''}`}>▶</span>
        지난 변경 내역
        <span className="font-normal text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]">{items.length}건</span>
      </button>
      {open && (
        <ul id="sw-release-history" className="mt-1 space-y-0.5">
          {items.map(n => {
            const on = n.date === current;
            return (
              <li key={n.date}>
                <button type="button" onClick={() => onSelect(n.date)} aria-current={on ? 'true' : undefined}
                  className={`flex w-full items-baseline gap-3 rounded-md px-2 py-1.5 text-left text-[13px] transition ${on
                    ? 'bg-blue-50 text-blue-800 dark:bg-blue-500/15 dark:text-blue-200 v2:bg-[var(--v2-sel)] v2:text-[var(--v2-text)]'
                    : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60 v2:text-[var(--v2-text)] v2:hover:bg-[var(--v2-hover)]'}`}>
                  <time dateTime={n.date} className="shrink-0 tabular-nums text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]">{n.date}</time>
                  <span className={`min-w-0 ${on ? 'font-semibold' : ''}`}>{n.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
