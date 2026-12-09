// 접힘 하나 (작업 024 2-5 "더 적기"): 내용이 있으면 처음부터 펼침, 펼침은 기억하지 않는다.
import { useId, useState, type ReactNode } from 'react';
import { MUTED, STRONG } from './csStyles';

interface Props {
  title: string;
  summary?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function Disclosure({ title, summary, defaultOpen = false, children }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <section className="mt-5 border-t border-slate-200/90 pt-3 dark:border-slate-700/85 v2:border-[var(--v2-line)]">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(v => !v)}
        className={`flex w-full items-center gap-2 rounded-lg border border-slate-200/90 bg-slate-50/80 px-3 py-[7px] text-left text-[13px] font-bold hover:bg-slate-100 dark:border-slate-700/80 dark:bg-slate-800/60 dark:hover:bg-slate-800 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] ${STRONG}`}>
        <span aria-hidden="true" className={`w-3 text-[11px] ${MUTED}`}>{open ? '▼' : '▶'}</span>
        {title}
        {summary && <span className={`text-[12.5px] font-normal ${MUTED}`}>{summary}</span>}
      </button>
      <div id={id} hidden={!open}>{children}</div>
    </section>
  );
}
