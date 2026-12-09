// 결과배포 칸 입력 (2-13 G): 베이스 버전(PR 버전 검증 제작사 버전 자동완성 — 같으면 그 버전과 연결) / 적응자료 버전(자유 입력 + 이전 값) / 적용일
import type { ChangeSetSuggestions } from '../../../types/changeSet';
import type { SetDraft } from '../../../utils/changeSetDraft';
import { INPUT, LABEL, MUTED } from './csStyles';

interface Props {
  draft: SetDraft;
  suggestions: ChangeSetSuggestions;
  onChange: (patch: Partial<SetDraft>) => void;
}

export function BaseVersionInput({ id, draft, suggestions, onChange }: Props & { id: string }) {
  const listId = `${id}-list`;
  const set = (v: string) => {
    const hit = suggestions.base_versions.find(b => b.sw_version === v.trim());
    onChange({ base_version: v, pr_batch_id: hit ? hit.batch_id : null });
  };
  return (
    <>
      <input id={id} list={listId} value={draft.base_version} onChange={e => set(e.target.value)} placeholder="예: Skyline 6.4.2" className={`${INPUT} w-[180px]`} />
      <datalist id={listId}>
        {suggestions.base_versions.map(b => <option key={b.batch_id} value={b.sw_version}>{`PR 버전 검증 ${b.batch_no}`}</option>)}
      </datalist>
      <span className={`text-[12px] ${MUTED}`}>{draft.pr_batch_id ? 'PR 버전 검증과 연결됩니다' : 'PR 버전 검증의 제작사 버전에서 고릅니다'}</span>
    </>
  );
}

export function ReleaseFields({ draft: d, suggestions, onChange }: Props) {
  return (
    <div className="grid max-w-[680px] grid-cols-[100px_1fr] items-center gap-x-3 gap-y-2">
      <label htmlFor="cs-rel-base" className={LABEL}>베이스 버전</label>
      <div className="flex flex-wrap items-center gap-2"><BaseVersionInput id="cs-rel-base" draft={d} suggestions={suggestions} onChange={onChange} /></div>
      <label htmlFor="cs-rel-ver" className={LABEL}>적응자료 버전</label>
      <div className="flex flex-wrap items-center gap-2">
        <input id="cs-rel-ver" list="cs-rel-ver-list" value={d.adapt_version} onChange={e => onChange({ adapt_version: e.target.value })} placeholder="예: ADP 26.2" className={`${INPUT} w-[180px]`} />
        <datalist id="cs-rel-ver-list">{suggestions.adapt_versions.map(v => <option key={v} value={v} />)}</datalist>
        <span className={`text-[12px] ${MUTED}`}>이전에 적은 버전이 아래에 뜹니다</span>
      </div>
      <label htmlFor="cs-rel-date" className={LABEL}>적용일</label>
      <div><input id="cs-rel-date" type="date" value={d.applied_date} onChange={e => onChange({ applied_date: e.target.value })} className={INPUT} /></div>
    </div>
  );
}
