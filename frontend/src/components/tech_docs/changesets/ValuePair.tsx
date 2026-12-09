// 값 전→후 대조 (2-3): 전 = 오른쪽 정렬 보조색, 후 = 굵은 칩(+숫자면 증감, 오르내림 색 없음), 단위. 값 칸은 줄바꿈 없음.
import type { RowAction } from '../../../types/changeSet';
import { valueDelta } from '../../../utils/changeSetFormat';
import { MUTED } from './csStyles';

interface Props {
  action: RowAction;
  before: string | null;
  after: string | null;
  unit: string | null;
}

const NONE = `text-[12px] font-medium ${MUTED}`;

export function ValuePair({ action, before, after, unit }: Props) {
  const delta = action === 'change' ? valueDelta(before, after) : '';
  return (
    <span className="inline-grid grid-cols-[minmax(56px,auto)_14px_auto_auto] items-center gap-1.5">
      {action === 'add' || before == null
        ? <span className={`justify-self-end ${NONE}`}>없음</span>
        : <span className={`justify-self-end whitespace-nowrap tabular-nums ${MUTED}`}>{before}</span>}
      <span aria-label="에서" className={`text-center ${MUTED}`}>→</span>
      {action === 'delete' || after == null
        ? <span className={NONE}>없음</span>
        : (
          <span className="justify-self-start whitespace-nowrap rounded-md bg-blue-50 px-2 py-[1px] font-bold tabular-nums text-slate-900 dark:bg-sky-500/15 dark:text-white v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-text)]">
            {after}
            {delta && <small className={`ml-[5px] text-[11.5px] font-medium ${MUTED}`}>{delta}</small>}
          </span>
        )}
      <span className={`text-[12.5px] ${MUTED}`}>{unit ?? ''}</span>
    </span>
  );
}
