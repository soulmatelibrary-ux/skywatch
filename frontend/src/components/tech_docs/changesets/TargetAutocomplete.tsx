// 대상 이름 자동완성 (2-13 H): 고른 종류 안에서 서버 `targets` 로 찾고, 고르면 전 값 등을 채운다(onPick).
// 입력은 대문자로 보이고(uppercase), 저장은 normName 규칙. 정확히 같은 이름이 없으면 onNewChange(true).
import { useEffect, useState } from 'react';
import type { TargetSuggestion } from '../../../types/changeSet';
import { useTargetSuggest } from '../../../hooks/useChangeSetLookups';
import { normName } from '../../../utils/targetName';
import { dshort } from '../../../utils/changeSetFormat';
import { INPUT, MUTED, TEXT } from './csStyles';

interface Props {
  kind: string;
  value: string;
  onChange: (name: string) => void;
  onPick: (s: TargetSuggestion) => void;
  onNewChange: (isNew: boolean) => void;
  id?: string;
}

function lastText(s: TargetSuggestion) {
  if (s.last_action === 'delete') return `${dshort(s.last_date)} 삭제됨`;
  if (s.last_val_after != null) return `${s.last_val_after} ${s.unit ?? ''}`.trim();
  return s.last_def_after ? s.last_def_after.split('\n')[0].slice(0, 30) : '';
}

export function TargetAutocomplete({ kind, value, onChange, onPick, onNewChange, id }: Props) {
  const [focus, setFocus] = useState(false);
  const [active, setActive] = useState(-1);
  const { items, ready } = useTargetSuggest(kind, value, true);
  const wantKind = kind.trim() || '기타';
  const isNew = ready && !items.some(s => s.target_name === normName(value) && s.target_kind === wantKind);

  useEffect(() => { onNewChange(isNew); }, [isNew, onNewChange]);

  const open = focus && items.length > 0;
  const pick = (s: TargetSuggestion) => { onPick(s); setFocus(false); setActive(-1); };
  const onKey = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(items.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(0, a - 1)); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); pick(items[active]); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setFocus(false); }  // 목록만 닫고 대화상자는 그대로
  };

  return (
    <div className="relative min-w-[180px] flex-1">
      <input id={id} value={value} autoComplete="off" aria-label="대상 이름" aria-autocomplete="list" aria-expanded={open}
        placeholder="대상 이름 (예: Z901, AMVEX1X, STCA 수평 분리 임계치)"
        onChange={e => { onChange(e.target.value); setActive(-1); }}
        onFocus={() => setFocus(true)} onBlur={() => window.setTimeout(() => setFocus(false), 150)} onKeyDown={onKey}
        className={`${INPUT} w-full uppercase placeholder:normal-case`} />
      {open && (
        <ul role="listbox" className="absolute left-0 right-0 top-full z-20 mt-0.5 max-h-[220px] min-w-[240px] overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
          {items.map((s, i) => (
            <li key={`${s.target_kind}|${s.target_name}`} role="option" aria-selected={i === active}>
              <button type="button" onMouseDown={e => { e.preventDefault(); pick(s); }}
                className={`flex w-full items-center gap-1.5 px-2.5 py-1.5 text-left text-[13px] hover:bg-slate-100 dark:hover:bg-slate-700 ${i === active ? 'bg-slate-100 dark:bg-slate-700' : ''} ${TEXT}`}>
                <b>{s.target_name}</b>
                {s.system && <span className={MUTED}>· {s.system}</span>}
                <small className={`ml-auto pl-2 text-[12px] ${MUTED}`}>{s.target_kind} · {lastText(s)}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
