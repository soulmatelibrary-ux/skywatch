import { useState } from 'react';
import type { SearchParams } from '../../hooks/useTechDocList';
import { SearchIcon } from '../icons';
import { TD_BTN, TD_INPUT, TD_PRIMARY } from './TechDocBars';

interface Props {
  onSearch: (params: SearchParams) => void;
}

const SEG = (on: boolean) => `inline-flex h-[26px] items-center justify-center whitespace-nowrap rounded-md px-2.5 text-[12px] font-semibold transition ${
  on
    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white v2:bg-[var(--v2-accent)] v2:text-[var(--v2-accent-text)]'
    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
}`;

export function TechDocSearchBar({ onSearch }: Props) {
  const [q, setQ] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [semantic, setSemantic] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const active = !!(q || dateFrom || dateTo || semantic);

  const submit = (e: React.FormEvent) => { e.preventDefault(); onSearch({ q: q.trim(), dateFrom, dateTo, semantic }); };
  const reset = () => { setQ(''); setDateFrom(''); setDateTo(''); setSemantic(false); onSearch({}); };
  const setMode = (next: boolean) => { setSemantic(next); onSearch({ q: q.trim(), dateFrom, dateTo, semantic: next }); };

  return (
    <form onSubmit={submit} className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
      <div className="relative min-w-[200px] max-w-[24rem] flex-1">
        <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400">
          <SearchIcon size={14} />
        </span>
        <input
          value={q}
          onChange={e => setQ(e.target.value)}
          onFocus={() => !semantic && setShowHint(true)}
          onBlur={() => setTimeout(() => setShowHint(false), 150)}
          placeholder={semantic ? '문장으로 검색 (예: 장애 처리 절차)' : '제목·본문·첨부 내용 검색'}
          aria-label="문서 검색어"
          className={`${TD_INPUT.replace('bg-white ', 'bg-slate-50/80 ')} w-full pl-8 pr-7 focus:bg-white dark:focus:bg-slate-950 v2:bg-[var(--v2-sub)]`}
        />
        {q && (
          <button
            type="button"
            onClick={() => { setQ(''); onSearch({ q: '', dateFrom, dateTo, semantic }); }}
            aria-label="검색어 지우기"
            className="absolute right-2 top-1/2 flex h-[18px] w-[18px] -translate-y-1/2 items-center justify-center rounded-full text-[13px] leading-none text-slate-500 hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            ×
          </button>
        )}
        {showHint && !semantic && (
          <div className="absolute left-0 top-full z-50 mt-1 rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[12px] text-slate-600 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
            <p><b>AIDC 업무</b> 두 단어 모두 · <b>AIDC OR FDT</b> 하나 이상 · <b>-야간 업무</b> 야간 제외</p>
          </div>
        )}
      </div>
      <div className="inline-flex h-[32px] items-center rounded-lg border border-slate-200/80 bg-slate-100/90 p-0.5 dark:border-slate-700 dark:bg-slate-800 v2:rounded-md" role="group" aria-label="검색 방식">
        <button type="button" onClick={() => setMode(false)} className={SEG(!semantic)}>단어</button>
        <button type="button" onClick={() => setMode(true)} className={SEG(semantic)} title="뜻이 비슷한 문서까지 찾습니다">의미</button>
      </div>
      <div className="flex items-center gap-1">
        <input type="date" aria-label="시작일" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className={`${TD_INPUT} w-[8.6rem] tabular-nums`} />
        <span className="text-[12px] text-slate-500 dark:text-slate-400">~</span>
        <input type="date" aria-label="종료일" value={dateTo} onChange={e => setDateTo(e.target.value)} className={`${TD_INPUT} w-[8.6rem] tabular-nums`} />
      </div>
      <button type="submit" className={TD_PRIMARY}>검색</button>
      {active && (
        <button type="button" onClick={reset} className={TD_BTN.replace('px-3 ', 'px-2.5 ')}>초기화</button>
      )}
    </form>
  );
}
