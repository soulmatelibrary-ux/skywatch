// 왼쪽 칸 맨 아래 "대상 이력": 대상 이름 입력(자동완성) + 최근 본 대상 4개.
import { useState } from 'react';
import type { TargetSuggestion } from '../../../types/changeSet';
import type { RecentTarget } from '../../../hooks/useRecentTargets';
import { findTarget, useTargetSuggest } from '../../../hooks/useChangeSetLookups';
import { normName } from '../../../utils/targetName';
import { INPUT_SM, MUTED, TEXT } from './csStyles';

interface Props {
  recent: RecentTarget[];
  onOpen: (kind: string, name: string) => void;
}

export function TargetLookup({ recent, onOpen }: Props) {
  const [q, setQ] = useState('');
  const [focus, setFocus] = useState(false);
  const [active, setActive] = useState(-1);
  const { items, ready } = useTargetSuggest('', q, true);
  const open = focus && items.length > 0;

  const pick = (s: Pick<TargetSuggestion, 'target_kind' | 'target_name'>) => {
    onOpen(s.target_kind, s.target_name);
    setQ(''); setFocus(false); setActive(-1);
  };
  const enter = async () => {
    const name = normName(q);
    if (!name) return;
    if (open && active >= 0 && items[active]) { pick(items[active]); return; }
    const found = (ready ? items.find(s => s.target_name === name) : undefined) ?? await findTarget(name);
    pick(found?.target_name === name ? found : { target_kind: '기타', target_name: name });
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' && open) { e.preventDefault(); setActive(a => Math.min(items.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp' && open) { e.preventDefault(); setActive(a => Math.max(0, a - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); void enter(); }
    else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); setFocus(false); }
  };

  return (
    <div className="mt-3 border-t border-slate-200/90 pt-2.5 dark:border-slate-700/85 v2:border-[var(--v2-line)]">
      <label htmlFor="cs-target-q" className={`mb-1 block px-0.5 text-[11.5px] font-bold ${MUTED}`}>대상 이력</label>
      <div className="relative">
        <input id="cs-target-q" value={q} autoComplete="off" aria-autocomplete="list" aria-expanded={open}
          placeholder="대상 이름 (예: Z901)" aria-label="대상 이름으로 이력 보기"
          onChange={e => { setQ(e.target.value); setActive(-1); }} onKeyDown={onKey}
          onFocus={() => setFocus(true)} onBlur={() => window.setTimeout(() => setFocus(false), 150)}
          className={`${INPUT_SM} w-full uppercase placeholder:normal-case`} />
        {open && (
          <ul role="listbox" className="absolute left-0 right-0 top-full z-20 mt-0.5 max-h-[220px] overflow-auto rounded-lg border border-slate-200/90 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
            {items.map((s, i) => (
              <li key={`${s.target_kind}|${s.target_name}`} role="option" aria-selected={i === active}>
                <button type="button" onMouseDown={e => { e.preventDefault(); pick(s); }}
                  className={`flex w-full items-center gap-1.5 px-2.5 py-1.5 text-left text-[12.5px] hover:bg-slate-100 dark:hover:bg-slate-700 ${i === active ? 'bg-slate-100 dark:bg-slate-700' : ''} ${TEXT}`}>
                  <span className={`text-[11.5px] ${MUTED}`}>{s.target_kind}</span>
                  <b className="min-w-0 truncate">{s.target_name}</b>
                  <small className={`ml-auto pl-2 text-[11.5px] ${MUTED}`}>기록 {s.count}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {recent.length > 0 && (
        <div className="mt-1.5 flex flex-col gap-0.5" aria-label="최근 본 대상">
          {recent.map(r => (
            <button key={`${r.kind}|${r.name}`} type="button" onClick={() => onOpen(r.kind, r.name)}
              className="truncate rounded-md px-1.5 py-0.5 text-left text-[12px] font-medium text-blue-700 hover:bg-slate-200/60 dark:text-sky-300 dark:hover:bg-slate-800/80 v2:text-[var(--v2-accent)]">
              {r.kind} · {r.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
