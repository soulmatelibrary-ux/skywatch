// 묶기 막대 ⑧ (작업 033 2-2): "고른 N건"을 누르면 펼치는 고른 건 목록 — 하나씩 [빼기], 지금 목록에 없는 건은 "목록 밖".
import type { ChangeSetSource } from '../../../types/changeSet';
import type { PickedSet } from '../../../hooks/useBundlePick';
import { SourceChip } from './ChangeSetChips';
import { LINK, MUTED, STRONG, SUB_BOX, TEXT } from './csStyles';

interface Props {
  items: PickedSet[];
  visibleIds: Set<number>;
  onRemove: (id: number) => void;
}

export function BundlePicked({ items, visibleIds, onRemove }: Props) {
  return (
    <ul aria-label="고른 건" className={`max-h-[160px] overflow-y-auto ${SUB_BOX} divide-y divide-slate-200/70 dark:divide-slate-700/70 v2:divide-[var(--v2-line-soft)]`}>
      {items.map(s => (
        <li key={s.id} className="flex items-center gap-2 px-2.5 py-1 text-[12.5px]">
          <SourceChip source={s.source as ChangeSetSource} />
          <span className={`shrink-0 font-bold tabular-nums ${STRONG}`}>{s.label}</span>
          <span className={`min-w-0 flex-1 truncate ${TEXT}`} title={s.title}>{s.title}</span>
          {!visibleIds.has(s.id) && <span className={`shrink-0 text-[11px] ${MUTED}`}>목록 밖</span>}
          <button type="button" onClick={() => onRemove(s.id)} aria-label={`${s.label} 빼기`} className={`shrink-0 ${LINK.replace('text-[12.5px]', 'text-[12px]')}`}>빼기</button>
        </li>
      ))}
    </ul>
  );
}
