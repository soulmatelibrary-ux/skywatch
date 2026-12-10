// 변경 건 왼쪽 칸 거르기 — 메인화면 사이드 필터와 통일
// 작업 034: 자주 쓰는 순(출처·배포·심의 결과·적응자료 버전·기간 → 유형·변경 줄 대상 종류), 대상 시스템 거르기 없앰(관제·외부 연동뿐이라 거를 일 없음)
// 작업 036: 유형·변경 줄 대상 종류는 [더 보기] 안(고른 값이 있으면 펼쳐 둠). 출처 "제작사 수정본"은 그 출처 건이 있을 때만.
import { useState, type ReactNode } from 'react';
import type { ChangeSetSource, ChangeType, ReviewResult } from '../../../types/changeSet';
import { CHANGE_TYPES, REVIEW_RESULTS, SOURCES, TARGET_KINDS } from '../../../constants/changeTargets';
import { hasFilters, type ChangeSetFilterState } from '../../../hooks/useChangeSetList';
import { BTN_SM, INPUT_SM, MUTED, TEXT } from './csStyles';

interface Props {
  value: ChangeSetFilterState;
  onChange: (next: ChangeSetFilterState) => void;
  adaptVersions: string[];
  /** 건이 있는 출처(서버 제안값). 모르면 모두 보임 */
  sources?: ChangeSetSource[];
  footer?: ReactNode;
}

const LAB = `mb-1 mt-2.5 block px-0.5 text-[11.5px] font-bold first:mt-1 ${MUTED}`;
const SELECT = `${INPUT_SM} w-full`;
/** 새로 만들 때 고를 수 없는 예전 출처 — 건이 있을 때만 거르기에 보인다 */
const OLD_SOURCES: ChangeSetSource[] = ['vendor'];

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

export function ChangeSetFilters({ value: f, onChange, adaptVersions, sources, footer }: Props) {
  const set = (patch: Partial<ChangeSetFilterState>) => onChange({ ...f, ...patch });
  const moreUsed = !!f.change_type?.length || !!f.target_kind;
  const [moreOpen, setMoreOpen] = useState(false);
  const showMore = moreOpen || moreUsed;
  const shownSources = SOURCES.filter(s => !OLD_SOURCES.includes(s.key) || !sources || sources.includes(s.key) || f.source?.includes(s.key));
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-3 pt-1.5" aria-label="변경 건 거르기" role="group">
      <span className={LAB}>출처</span>
      {shownSources.map(s => (
        <Check key={s.key} label={s.label} checked={!!f.source?.includes(s.key)}
          onChange={() => set({ source: toggle<ChangeSetSource>(f.source, s.key) })} />
      ))}
      <span className={LAB}>배포</span>
      <span title="1년 보기의 '배포일 없음'과 같은 건입니다." className="block">
        <Check label="배포일 없는 건만" checked={!!f.undeployed} onChange={() => set({ undeployed: f.undeployed ? undefined : true })} />
      </span>
      <label className={LAB} htmlFor="csf-review">심의 결과</label>
      <select id="csf-review" value={f.review_result ?? ''} onChange={e => set({ review_result: (e.target.value || undefined) as ReviewResult | undefined })} className={SELECT}>
        <option value="">전체</option>
        {REVIEW_RESULTS.map(r => <option key={r}>{r}</option>)}
      </select>
      <label className={LAB} htmlFor="csf-ver">적응자료 버전</label>
      <select id="csf-ver" value={f.adapt_version ?? ''} onChange={e => set({ adapt_version: e.target.value || undefined })} className={SELECT}>
        <option value="">전체</option>
        {adaptVersions.map(v => <option key={v}>{v}</option>)}
      </select>
      <span className={LAB}>기간</span>
      <input type="date" aria-label="시작일" value={f.date_from ?? ''} onChange={e => set({ date_from: e.target.value || undefined })} className={`${SELECT} tabular-nums`} />
      <input type="date" aria-label="종료일" value={f.date_to ?? ''} onChange={e => set({ date_to: e.target.value || undefined })} className={`${SELECT} mt-1 tabular-nums`} />
      <button type="button" aria-expanded={showMore} aria-controls="csf-more" disabled={moreUsed} onClick={() => setMoreOpen(v => !v)}
        title={moreUsed ? '고른 조건이 있어 펼쳐 둡니다' : undefined}
        className={`mt-3 flex w-full items-center gap-1.5 rounded px-1 py-[3px] text-left text-[12px] font-bold disabled:cursor-default enabled:hover:bg-slate-200/50 dark:enabled:hover:bg-slate-800/60 ${MUTED}`}>
        <span aria-hidden="true" className="w-3 text-[10px]">{showMore ? '▼' : '▶'}</span>
        더 보기 <span className="truncate font-normal">유형 · 변경 줄 대상 종류</span>
      </button>
      <div id="csf-more" hidden={!showMore}>
        <span className={LAB}>유형</span>
        {CHANGE_TYPES.map(t => (
          <Check key={t} label={t} checked={!!f.change_type?.includes(t)} onChange={() => set({ change_type: toggle<ChangeType>(f.change_type, t) })} />
        ))}
        <label className={LAB} htmlFor="csf-kind" title="변경 줄에 적은 대상의 종류">변경 줄 대상 종류</label>
        <select id="csf-kind" value={f.target_kind ?? ''} onChange={e => set({ target_kind: e.target.value || undefined })} className={SELECT}>
          <option value="">전체</option>
          {TARGET_KINDS.map(k => <option key={k}>{k}</option>)}
        </select>
      </div>
      {hasFilters(f) && (
        <button type="button" onClick={() => onChange({})} className={`mt-2.5 w-full ${BTN_SM}`}>조건 지우기</button>
      )}
      {footer}
    </div>
  );
}
