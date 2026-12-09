// 변경 건 보기에서 상단 막대 검색창.
import { useState } from 'react';
import { SearchIcon } from '../../icons';
import { BTN, INPUT, PRIMARY } from './csStyles';

interface Props {
  value: string;
  onSearch: (q: string) => void;
}

export function ChangeSetSearchBar({ value, onSearch }: Props) {
  const [q, setQ] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) { setPrev(value); setQ(value); }

  const clear = () => { setQ(''); onSearch(''); };

  return (
    <form onSubmit={e => { e.preventDefault(); onSearch(q.trim()); }} className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
      <div className="relative min-w-[220px] max-w-[28rem] flex-1">
        <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400">
          <SearchIcon size={14} />
        </span>
        <input
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="번호·제목·본문·대상 찾기 (예: 기종 추가, 2026-3호, Z901)"
          aria-label="변경 건 찾기"
          className={`${INPUT.replace('bg-white ', 'bg-slate-50/80 ')} w-full pl-8 pr-7 focus:bg-white dark:focus:bg-slate-950 v2:bg-[var(--v2-sub)]`}
        />
        {q && (
          <button
            type="button"
            onClick={clear}
            aria-label="검색어 지우기"
            className="absolute right-2 top-1/2 flex h-[18px] w-[18px] -translate-y-1/2 items-center justify-center rounded-full text-[13px] leading-none text-slate-500 hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            ×
          </button>
        )}
      </div>
      <button type="submit" className={PRIMARY}>검색</button>
      {value && <button type="button" onClick={clear} className={BTN.replace('px-3 ', 'px-2.5 ')}>초기화</button>}
    </form>
  );
}
