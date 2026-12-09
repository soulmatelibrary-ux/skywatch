// 정의(텍스트) 전·후 비교 (2-13 B): 고정폭 12.5px, max-h 220, 줄 앞 +/− 굵게(낭독 이름), 바뀐 낱말 del(취소선)/ins(밑줄) 굵게.
// 추가 줄 green·지운 줄 red 바탕 + 글자 slate-900/white — 색만으로 구분하지 않는다.
import { useMemo } from 'react';
import { collapseSame, diffDefinition } from '../../../utils/lineDiff';

const SIGN_LABEL = { '+': '추가된 줄', '-': '지운 줄', ' ': '같은 줄' } as const;

/** context 를 주면 바뀐 줄 앞뒤 그만큼만 보이고 나머지 같은 줄은 접는다(파일 바뀐 줄 보기) */
export function DefinitionDiff({ before, after, context }: { before: string | null; after: string | null; context?: number }) {
  const lines = useMemo(() => {
    const all = diffDefinition(before, after);
    return context == null ? all : collapseSame(all, context);
  }, [before, after, context]);
  if (!lines.length) return null;
  return (
    <div role="list" className="max-h-[220px] max-w-[640px] overflow-auto rounded-lg border border-slate-200 bg-white [font-family:Consolas,D2Coding,'Malgun_Gothic',monospace] text-[12.5px] dark:border-slate-700 dark:bg-slate-900 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
      {lines.map((l, i) => (
        <div key={i} role="listitem"
          className={`grid grid-cols-[22px_1fr] whitespace-pre-wrap break-all px-2 py-[1px] leading-[1.6] ${l.sign === '+'
            ? 'bg-green-100 text-slate-900 dark:bg-green-500/15 dark:text-white'
            : l.sign === '-' ? 'bg-red-100 text-slate-900 dark:bg-red-500/15 dark:text-white' : 'text-slate-700 dark:text-slate-200'}`}>
          <span aria-label={SIGN_LABEL[l.sign]} className={`font-bold ${l.sign === '+'
            ? 'text-green-700 dark:text-green-300' : l.sign === '-' ? 'text-red-700 dark:text-red-300' : 'text-slate-500 dark:text-slate-400'}`}>
            {l.sign === '-' ? '−' : l.sign}
          </span>
          <span className={l.skipped ? 'italic text-slate-500 dark:text-slate-400' : undefined}>
            {l.parts.map((p, j) => {
              if (!p.changed) return <span key={j}>{p.text}</span>;
              return l.sign === '-'
                ? <del key={j} className="font-bold decoration-2">{p.text}</del>
                : <ins key={j} className="font-bold underline decoration-2 underline-offset-2">{p.text}</ins>;
            })}
          </span>
        </div>
      ))}
    </div>
  );
}
