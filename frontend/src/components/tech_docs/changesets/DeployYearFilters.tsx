// 1년 보기 왼쪽 거르기 (작업 024 2-1): 종류 · 근거(빠진 문서 있음·2주 지남) · 대상 이력(014 그대로, footer).
// 출처·유형·심의 결과·적응자료 버전·기간 거르기는 "건 목록" 보기에서만(ChangeSetFilters).
import type { ReactNode } from 'react';
import type { DeployKind } from '../../../types/deploySet';
import { hasYearFilters, KIND_SHORT, NO_YEAR_FILTERS, type YearFilters } from '../../../utils/deployStatus';
import { BTN_SM, MUTED, TEXT } from './csStyles';

const LAB = `mb-1 mt-2.5 block px-0.5 text-[11.5px] font-bold first:mt-1 ${MUTED}`;

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className={`flex cursor-pointer select-none items-center gap-1.5 rounded px-1 py-[2px] text-[12.5px] hover:bg-slate-200/50 dark:hover:bg-slate-800/60 ${TEXT}`}>
      <input type="checkbox" checked={checked} onChange={onChange} className="h-3.5 w-3.5 accent-blue-600" />
      <span className="truncate">{label}</span>
    </label>
  );
}

export function DeployYearFilters({ value: f, onChange, footer }: { value: YearFilters; onChange: (f: YearFilters) => void; footer?: ReactNode }) {
  const kind = (k: DeployKind) => onChange({ ...f, kinds: f.kinds.includes(k) ? f.kinds.filter(x => x !== k) : [...f.kinds, k] });
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-3 pt-1.5" aria-label="배포 거르기" role="group">
      <span className={LAB}>종류</span>
      {(['base', 'adapt', 'non_skyline'] as DeployKind[]).map(k => <Check key={k} label={KIND_SHORT[k]} checked={f.kinds.includes(k)} onChange={() => kind(k)} />)}
      <span className={LAB}>근거</span>
      <Check label="빠진 문서 있음" checked={f.missing} onChange={() => onChange({ ...f, missing: !f.missing })} />
      <Check label="2주 지남" checked={f.late} onChange={() => onChange({ ...f, late: !f.late })} />
      {hasYearFilters(f) && <button type="button" onClick={() => onChange(NO_YEAR_FILTERS)} className={`mt-2.5 w-full ${BTN_SM}`}>조건 지우기</button>}
      {footer}
    </div>
  );
}
