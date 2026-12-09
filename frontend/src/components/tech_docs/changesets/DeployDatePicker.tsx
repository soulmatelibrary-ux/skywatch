// 배포일 고르기 (작업 024 2-2 ③·배포일 없음·옮기기 공용): 있는 묶음 또는 "새 날짜…" → 날짜 + 종류(기본 적응자료, 결정 6)
// + 베이스면 PR 버전, 아니면 장소(이전 값 자동완성).
import { useId } from 'react';
import type { DeployKind, DeployOptions } from '../../../types/deploySet';
import { KIND_SHORT } from '../../../utils/deployStatus';
import { deployOptionText, newPick, NO_PICK, type DatePick } from '../../../utils/deployPick';
import { INPUT_SM, SEG_WRAP, segBtn } from './csStyles';

interface Props {
  options: DeployOptions | null;
  value: DatePick;
  onChange: (v: DatePick) => void;
  excludeId?: number;
  label?: string;
}

export function DeployDatePicker({ options, value, onChange, excludeId, label = '배포일' }: Props) {
  const id = useId();
  const sel = value.mode === 'existing' ? String(value.id) : value.mode === 'new' ? 'new' : '';
  const pick = (v: string) => onChange(v === '' ? NO_PICK : v === 'new' ? newPick() : { mode: 'existing', id: Number(v) });
  const n = value.mode === 'new' ? value : null;
  const set = (p: Partial<Extract<DatePick, { mode: 'new' }>>) => n && onChange({ ...n, ...p });
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <select aria-label={label} value={sel} onChange={e => pick(e.target.value)} className={`${INPUT_SM} max-w-[260px] tabular-nums`}>
        <option value="">배포일 고르기</option>
        {(options?.deploys ?? []).filter(o => o.id !== excludeId).map(o => <option key={o.id} value={o.id}>{deployOptionText(o)}</option>)}
        <option value="new">새 날짜…</option>
      </select>
      {n && <>
        <input type="date" aria-label="새 배포일" value={n.applied_date} onChange={e => set({ applied_date: e.target.value })} className={`${INPUT_SM} tabular-nums`} />
        <span role="group" aria-label="종류" className={SEG_WRAP}>
          {(['base', 'adapt', 'non_skyline'] as DeployKind[]).map(k => (
            <button key={k} type="button" aria-pressed={n.kind === k} onClick={() => set({ kind: k })} className={segBtn(n.kind === k)}>{KIND_SHORT[k]}</button>
          ))}
        </span>
        {n.kind === 'base' ? (
          <select aria-label="PR 버전" value={n.pr_batch_id ?? ''} onChange={e => set({ pr_batch_id: e.target.value ? Number(e.target.value) : null })} className={`${INPUT_SM} max-w-[200px]`}>
            <option value="">PR 버전 고르기</option>
            {(options?.batches ?? []).map(b => <option key={b.id} value={b.id}>{b.sw_version}</option>)}
          </select>
        ) : (
          <>
            <input aria-label="장소" list={`${id}-places`} value={n.place} placeholder="장소 (예: 인천ACC)" onChange={e => set({ place: e.target.value })} className={`${INPUT_SM} w-[130px]`} />
            <datalist id={`${id}-places`}>{(options?.places ?? []).map(p => <option key={p} value={p} />)}</datalist>
          </>
        )}
      </>}
    </span>
  );
}
