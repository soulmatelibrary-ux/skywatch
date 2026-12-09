// "같은 대상을 바꾼 다른 건" (2-3): 이전/이후·번호·날짜·동작·종류·이름·전→후. 누르면 그 건("‹ 이전 건으로"로 돌아옴)
import type { SameTargetSet } from '../../../types/changeSet';
import { dshort, setLabel } from '../../../utils/changeSetFormat';
import { ActionChip, KindChip } from './ChangeSetChips';
import { StageSection } from './StageSection';
import { MUTED, TEXT } from './csStyles';

function valueText(s: SameTargetSet) {
  if (s.val_before == null && s.val_after == null) return null;
  return <>{s.val_before ?? '없음'} → <b>{s.val_after ?? '없음'}</b> {s.unit ?? ''}</>;
}

export function SameTargetList({ items, onOpenSet }: { items: SameTargetSet[]; onOpenSet: (id: number) => void }) {
  return (
    <StageSection title="같은 대상을 바꾼 다른 건" note={items.length ? undefined : '없음'}>
      {items.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {items.slice(0, 12).map(s => (
            <button key={`${s.change_set_id}-${s.row_id}`} type="button" onClick={() => onOpenSet(s.change_set_id)}
              className={`flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-left text-[13px] transition hover:border-blue-300 hover:bg-blue-50/30 dark:border-slate-700/85 dark:bg-slate-900 dark:hover:border-sky-400/50 dark:hover:bg-slate-800/70 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:hover:bg-[var(--v2-hover)] ${TEXT}`}>
              <span className={`min-w-[30px] text-[12px] font-bold ${MUTED}`}>{s.position === 'before' ? '이전' : '이후'}</span>
              <span className="font-bold tabular-nums text-blue-700 dark:text-sky-300 v2:text-[var(--v2-accent)]">{setLabel(s)}</span>
              <span className="tabular-nums">{dshort(s.date)}</span>
              <ActionChip action={s.action} />
              <KindChip text={s.target_kind} />
              <span className="font-semibold">{s.target_name}</span>
              <span className="tabular-nums">{valueText(s)}</span>
            </button>
          ))}
        </div>
      )}
    </StageSection>
  );
}
