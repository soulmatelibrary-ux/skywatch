/** 배포일 고르기 값 (작업 024) — DeployDatePicker 와 올리기·배포일 없음·옮기기가 같이 쓴다. */
import type { DeployKind, DeployOptions, DeploySetInput } from '../types/deploySet';
import { KIND_SHORT, md } from './deployStatus';

/** new 의 adapt_version·memo 는 묶기 막대(작업 033)만 적는다 — 다른 곳은 빈 값 그대로(보내지 않음과 같음) */
export type DatePick =
  | { mode: 'none' }
  | { mode: 'existing'; id: number }
  | { mode: 'new'; applied_date: string; kind: DeployKind; pr_batch_id: number | null; place: string; adapt_version: string; memo: string };

export const NO_PICK: DatePick = { mode: 'none' };
export const newPick = (applied_date = '', place = ''): DatePick => ({ mode: 'new', applied_date, kind: 'adapt', pr_batch_id: null, place, adapt_version: '', memo: '' });

/** 고른 값들 → 있는 묶음 번호 + 새로 만들 묶음 */
export function targetOf(picks: DatePick[]): { ids: number[]; creates: DeploySetInput[] } {
  const ids: number[] = [];
  const creates: DeploySetInput[] = [];
  for (const p of picks) {
    if (p.mode === 'existing') ids.push(p.id);
    if (p.mode === 'new') {
      creates.push({
        applied_date: p.applied_date || null, kind: p.kind, pr_batch_id: p.kind === 'base' ? p.pr_batch_id : null,
        place: p.kind === 'base' ? null : p.place.trim() || null,
        adapt_version: (p.adapt_version ?? '').trim() || null, memo: (p.memo ?? '').trim() || null,
      });
    }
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

/** 묶기 막대 "넣을 곳 문장"(작업 033 2-2 ⑥). skipped = 고른 건 중 그 묶음에 이미 든 수(기존 묶음일 때만) */
export function bundleSentence(n: number, skipped: number, pick: DatePick, options: DeployOptions | null): { main: string; skip: string | null } | null {
  if (pick.mode === 'new') {
    const name = pick.kind === 'base' ? options?.batches.find(b => b.id === pick.pr_batch_id)?.sw_version : pick.place.trim();
    const where = [pick.applied_date ? md(pick.applied_date) : '날짜 미정', KIND_SHORT[pick.kind], name].filter(Boolean).join(' ');
    return { main: `${n}건을 ${where} 새 묶음으로 묶습니다.`, skip: null };
  }
  if (pick.mode !== 'existing') return null;
  const o = options?.deploys.find(d => d.id === pick.id);
  const where = o ? deployOptionText(o) : '고른';
  if (skipped >= n) return { main: '고른 건이 모두 이 묶음에 이미 들어 있습니다.', skip: null };
  return { main: `${n - skipped}건을 ${where} 묶음에 넣습니다.`, skip: skipped ? `${skipped}건은 이미 들어 있어 건너뜁니다.` : null };
}

/** 배포일 없음 출처 거르기(작업 033): 고른 출처의 건이 없어졌으면 전체 */
export const liveSource = (items: { source: string }[], source: string | null) => (source && items.some(s => s.source === source) ? source : null);
/** 출처 거르기를 건 줄(펼쳤을 때 보이는 줄) */
export function pendingVisible<T extends { source: string }>(items: T[], source: string | null): T[] {
  const src = liveSource(items, source);
  return items.filter(s => !src || s.source === src);
}

/** 새 날짜와 같은 날짜·종류·장소(베이스면 PR 버전)의 묶음이 이미 있으면 그 묶음 */
export function samePick(pick: DatePick, options: DeployOptions | null) {
  if (pick.mode !== 'new' || !pick.applied_date) return null;
  return options?.deploys.find(d => d.applied_date === pick.applied_date && d.kind === pick.kind && (pick.kind === 'base'
    ? d.base_version === options.batches.find(b => b.id === pick.pr_batch_id)?.sw_version
    : (d.place ?? '').trim() === pick.place.trim())) ?? null;
}
