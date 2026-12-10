// 접힘 하나 (작업 024 2-5, 작업 034 이름 "검토·작업 내용 적기"): 내용이 있으면 처음부터 펼침, 펼침은 기억하지 않는다.
// summary = 적힌 내용 요약(있을 때), 없으면 hint = 무엇을 적는 곳인지. note = 펼쳤을 때 맨 위 안내 한 줄.
import { useId, useState, type ReactNode } from 'react';
import { MUTED, STRONG } from './csStyles';

interface Props {
  title: string;
  summary?: string;
  hint?: string;
  note?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function Disclosure({ title, summary, hint, note, defaultOpen = false, children }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  const sub = summary || hint;
  return (
    <section className="mt-5 border-t border-slate-200/90 pt-3 dark:border-slate-700/85 v2:border-[var(--v2-line)]">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(v => !v)}
        className={`flex w-full items-center gap-2 rounded-lg border border-slate-200/90 bg-slate-50/80 px-3 py-[7px] text-left text-[13px] font-bold hover:bg-slate-100 dark:border-slate-700/80 dark:bg-slate-800/60 dark:hover:bg-slate-800 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] ${STRONG}`}>
        <span aria-hidden="true" className={`w-3 shrink-0 text-[11px] ${MUTED}`}>{open ? '▼' : '▶'}</span>
        <span className="shrink-0">{title}</span>
        {sub && <span className={`min-w-0 truncate text-[12.5px] font-normal ${MUTED}`} title={sub}>{sub}</span>}
      </button>
      <div id={id} hidden={!open}>
        {note && <p className={`mt-2 px-1 text-[12.5px] leading-relaxed ${MUTED}`}>{note}</p>}
        {children}
      </div>
    </section>
  );
}
