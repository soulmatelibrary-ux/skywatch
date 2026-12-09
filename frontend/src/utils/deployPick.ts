/** 배포일 고르기 값 (작업 024) — DeployDatePicker 와 올리기·배포일 없음·옮기기가 같이 쓴다. */
import type { DeployKind, DeploySetInput } from '../types/deploySet';
import { KIND_SHORT, md } from './deployStatus';

export type DatePick =
  | { mode: 'none' }
  | { mode: 'existing'; id: number }
  | { mode: 'new'; applied_date: string; kind: DeployKind; pr_batch_id: number | null; place: string };

export const NO_PICK: DatePick = { mode: 'none' };
export const newPick = (applied_date = '', place = ''): DatePick => ({ mode: 'new', applied_date, kind: 'adapt', pr_batch_id: null, place });

/** 고른 값들 → 있는 묶음 번호 + 새로 만들 묶음 */
export function targetOf(picks: DatePick[]): { ids: number[]; creates: DeploySetInput[] } {
  const ids: number[] = [];
  const creates: DeploySetInput[] = [];
  for (const p of picks) {
    if (p.mode === 'existing') ids.push(p.id);
    if (p.mode === 'new') creates.push({ applied_date: p.applied_date || null, kind: p.kind, pr_batch_id: p.kind === 'base' ? p.pr_batch_id : null, place: p.kind === 'base' ? null : p.place.trim() || null });
  }
  return { ids, creates };
}

export const pickReady = (p: DatePick) => p.mode === 'existing' || (p.mode === 'new' && (p.kind !== 'base' || p.pr_batch_id != null));

export function deployOptionText(o: { applied_date: string | null; kind: DeployKind; place: string | null; base_version: string | null; adapt_version: string | null }) {
  const name = o.kind === 'base' ? o.base_version : o.place || o.adapt_version;
  // 올해가 아닌 묶음은 연도까지(리뷰 F6)
  const when = !o.applied_date ? '미정' : o.applied_date.startsWith(String(new Date().getFullYear())) ? md(o.applied_date) : o.applied_date;
  return [when, KIND_SHORT[o.kind], name].filter(Boolean).join(' ');
}
