// 변경 건 왼쪽 칸 거르기 — 메인화면 사이드 필터와 통일
import type { ReactNode } from 'react';
import type { ChangeSetSource, ChangeType, ReviewResult } from '../../../types/changeSet';
import { CHANGE_TYPES, REVIEW_RESULTS, SOURCES, SYSTEMS, TARGET_KINDS } from '../../../constants/changeTargets';
import { hasFilters, type ChangeSetFilterState } from '../../../hooks/useChangeSetList';
import { BTN_SM, INPUT_SM, MUTED, TEXT } from './csStyles';

interface Props {
  value: ChangeSetFilterState;
  onChange: (next: ChangeSetFilterState) => void;
  adaptVersions: string[];
  footer?: ReactNode;
}

const LAB = `mb-1 mt-2.5 block px-0.5 text-[11.5px] font-bold first:mt-1 ${MUTED}`;
const SELECT = `${INPUT_SM} w-full`;

function toggle<T>(list: T[] | undefined, v: T): T[] {
  const cur = list ?? [];
  return cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v];
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className={`flex cursor-pointer select-none items-center gap-1.5 rounded px-1 py-[2px] text-[12.5px] hover:bg-slate-200/50 dark:hover:bg-slate-800/60 ${TEXT}`}>
      <input type="checkbox" checked={checked} onChange={onChange} className="h-3.5 w-3.5 accent-blue-600" />
      <span className="truncate">{label}</span>
    </label>
  );
}

export function ChangeSetFilters({ value: f, onChange, adaptVersions, footer }: Props) {
  const set = (patch: Partial<ChangeSetFilterState>) => onChange({ ...f, ...patch });
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-3 pt-1.5" aria-label="변경 건 거르기" role="group">
      <span className={LAB}>출처</span>
      {SOURCES.map(s => (
        <Check key={s.key} label={s.label} checked={!!f.source?.includes(s.key)}
          onChange={() => set({ source: toggle<ChangeSetSource>(f.source, s.key) })} />
      ))}
      <label className={LAB} htmlFor="csf-kind">대상 종류</label>
      <select id="csf-kind" value={f.target_kind ?? ''} onChange={e => set({ target_kind: e.target.value || undefined })} className={SELECT}>
        <option value="">전체</option>
        {TARGET_KINDS.map(k => <option key={k}>{k}</option>)}
      </select>
      <span className={LAB}>유형</span>
      {CHANGE_TYPES.map(t => (
        <Check key={t} label={t} checked={!!f.change_type?.includes(t)} onChange={() => set({ change_type: toggle<ChangeType>(f.change_type, t) })} />
      ))}
      <label className={LAB} htmlFor="csf-review">심의 결과</label>
      <select id="csf-review" value={f.review_result ?? ''} onChange={e => set({ review_result: (e.target.value || undefined) as ReviewResult | undefined })} className={SELECT}>
        <option value="">전체</option>
        {REVIEW_RESULTS.map(r => <option key={r}>{r}</option>)}
      </select>
      <span className={LAB}>대상 시스템</span>
      {SYSTEMS.map(s => (
        <Check key={s} label={s} checked={!!f.system?.includes(s)} onChange={() => set({ system: toggle(f.system, s) })} />
      ))}
      <label className={LAB} htmlFor="csf-ver">적응자료 버전</label>
      <select id="csf-ver" value={f.adapt_version ?? ''} onChange={e => set({ adapt_version: e.target.value || undefined })} className={SELECT}>
        <option value="">전체</option>
        {adaptVersions.map(v => <option key={v}>{v}</option>)}
      </select>
      <span className={LAB}>기간</span>
      <input type="date" aria-label="시작일" value={f.date_from ?? ''} onChange={e => set({ date_from: e.target.value || undefined })} className={`${SELECT} tabular-nums`} />
      <input type="date" aria-label="종료일" value={f.date_to ?? ''} onChange={e => set({ date_to: e.target.value || undefined })} className={`${SELECT} mt-1 tabular-nums`} />
      {hasFilters(f) && (
        <button type="button" onClick={() => onChange({})} className={`mt-2.5 w-full ${BTN_SM}`}>조건 지우기</button>
      )}
      {footer}
    </div>
  );
}
