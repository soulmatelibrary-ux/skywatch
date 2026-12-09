// 배포일 없음 (작업 024 2-1, 올해일 때만): 접힌 머리 "배포일 없음 N [펼치기]" → 줄마다 체크 + 번호·제목·심의 근거 칩,
// 맨 아래 "고른 N건 [배포일 ▾] [배포일 넣기]". 묶음 자세히 [＋ 담기]로 오면 그 묶음이 배포일로 정해진 채 펼친다.
import { useState } from 'react';
import type { CommitteeChip, DeployOptions } from '../../../types/deploySet';
import { NO_PICK, pickReady, type DatePick } from '../../../utils/deployPick';
import { DeployDatePicker } from './DeployDatePicker';
import { SetChipLine, type MissingTarget } from './DeployYearRow';
import { LINK, MUTED, PRIMARY_SM, STRONG } from './csStyles';

interface Props {
  items: CommitteeChip[];
  options: DeployOptions | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 묶음 자세히 [＋ 담기] — 이 묶음이 배포일로 정해진 채 */
  initialPick?: DatePick;
  onAssign: (setIds: number[], pick: DatePick) => Promise<boolean>;
  onOpenDoc: (techDocId: number) => void;
  onMissing?: (t: MissingTarget) => void;
}

const HEAD = `sticky top-0 z-[2] flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-1.5 text-[13px] font-bold dark:border-slate-700 dark:bg-slate-800 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] ${STRONG}`;

export function PendingSets({ items, options, open, onOpenChange, initialPick, onAssign, onOpenDoc, onMissing }: Props) {
  const [checked, setChecked] = useState<Set<number>>(() => new Set());
  const [pick, setPick] = useState<DatePick>(initialPick ?? NO_PICK);
  const [busy, setBusy] = useState(false);
  if (!items.length) return null;
  const chosen = items.filter(s => checked.has(s.id)).map(s => s.id);
  const toggle = (id: number) => setChecked(c => { const n = new Set(c); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const assign = async () => {
    setBusy(true);
    const ok = await onAssign(chosen, pick);
    setBusy(false);
    if (ok) { setChecked(new Set()); setPick(NO_PICK); }
  };
  return (
    <section aria-label="배포일 없음">
      <div className={HEAD}>
        배포일 없음 <span className={`tabular-nums ${MUTED}`}>{items.length}</span>
        <span className="flex-1" />
        <button type="button" onClick={() => onOpenChange(!open)} aria-expanded={open} className={LINK}>{open ? '접기' : '펼치기'}</button>
      </div>
      {open && <>
        {items.map(s => (
          <label key={s.id} className="flex cursor-pointer items-center gap-2.5 border-b border-slate-100 bg-white px-4 py-2 dark:border-slate-800 dark:bg-slate-900 v2:bg-[var(--v2-panel)]">
            <input type="checkbox" checked={checked.has(s.id)} onChange={() => toggle(s.id)} aria-label={`${s.doc_no ?? s.title} 고르기`}
              className="h-4 w-4 shrink-0 accent-blue-600" />
            <span className="min-w-0 flex-1"><SetChipLine s={s} onOpenDoc={onOpenDoc} onMissing={onMissing} /></span>
          </label>
        ))}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2 dark:border-slate-700 dark:bg-slate-800/60 v2:bg-[var(--v2-sub)]">
          <span className={`text-[12.5px] ${MUTED}`}>고른 <b className={`tabular-nums ${STRONG}`}>{chosen.length}</b>건</span>
          <DeployDatePicker options={options} value={pick} onChange={setPick} />
          <button type="button" disabled={!chosen.length || !pickReady(pick) || busy} onClick={() => void assign()} className={PRIMARY_SM}>
            {busy ? '넣는 중…' : '배포일 넣기'}
          </button>
        </div>
      </>}
    </section>
  );
}
