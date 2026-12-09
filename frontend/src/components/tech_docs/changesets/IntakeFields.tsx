// 접수 칸 입력 (2-7·2-13 F): 출처 묶음 버튼 → 제목 → 출처별 칸 → 유형. 새 건·[고치기] 공용.
// "본문에서 찾음"(amber) 칩은 전산개발위 원본에서 미리 채운 값에만, 마우스를 올리면 원문 한 줄, 그 칸을 고치면 사라진다.
// 작업 024: 새 건은 part='main'(출처·제목·번호·심의일 등) + "더 적기" 안 part='more'(심의 결과·유형), 출처 "제작사 수정본"은 새 입력에서 숨김(hideVendor).
import type { ChangeSetSuggestions } from '../../../types/changeSet';
import { CHANGE_TYPES, REVIEW_RESULTS, SOURCES } from '../../../constants/changeTargets';
import type { FoundLines, SetDraft } from '../../../utils/changeSetDraft';
import { useAuthStore } from '../../../store/authStore';
import { BaseVersionInput } from './ReleaseFields';
import { INPUT, LABEL, MUTED, SEG_WRAP, TEXT, segBtn } from './csStyles';

interface Props {
  draft: SetDraft;
  found?: FoundLines;
  suggestions: ChangeSetSuggestions;
  onChange: (patch: Partial<SetDraft>) => void;
  /** 고치기에서는 발의자를 바꾸지 않으므로 이름만 */
  proposerName?: string | null;
  /** main = 심의 결과·유형 빼고, more = 심의 결과·유형만, 없으면 모두(고치기 대화상자) */
  part?: 'main' | 'more';
  /** 새 입력에서 출처 "제작사 수정본" 숨김(베이스 버전은 배포 묶음 "베이스"로, 결정 4) */
  hideVendor?: boolean;
}

export function FoundChip({ line }: { line?: string }) {
  if (!line) return null;
  return (
    <span title={`원본 본문: ${line}`} tabIndex={0}
      className="inline-flex h-[20px] items-center rounded bg-amber-100 px-1.5 text-[11.5px] font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
      본문에서 찾음
    </span>
  );
}

const ROW = 'flex flex-wrap items-center gap-2';

export function IntakeFields({ draft: d, found = {}, suggestions, onChange, proposerName, part, hideVendor }: Props) {
  const me = useAuthStore(s => s.currentUser);
  const seg = <T extends string>(label: string, list: readonly T[], value: T | null, key: 'change_type' | 'review_result') => (
    <span role="group" aria-label={label} className={SEG_WRAP}>
      {list.map(v => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange({ [key]: value === v ? null : v })} className={segBtn(value === v)}>{v}</button>
      ))}
    </span>
  );
  const more = (
    <>
      {d.source === 'committee' && <>
        <span className={LABEL}>심의 결과</span>
        <div className={ROW}>{seg('심의 결과', REVIEW_RESULTS, d.review_result, 'review_result')}<span className={`text-[12px] ${MUTED}`}>비워도 됩니다</span></div>
      </>}
      <span className={LABEL}>유형</span>
      <div className={ROW}>{seg('유형', CHANGE_TYPES, d.change_type, 'change_type')}{d.source === 'committee' && <FoundChip line={found.change_type} />}</div>
    </>
  );
  if (part === 'more') return <div className="grid max-w-[680px] grid-cols-[100px_1fr] items-center gap-x-3 gap-y-2">{more}</div>;
  return (
    <div className="grid max-w-[680px] grid-cols-[100px_1fr] items-center gap-x-3 gap-y-2">
      <span className={LABEL}>출처</span>
      <div className={ROW}>
        <span role="group" aria-label="출처" className={SEG_WRAP}>
          {SOURCES.filter(s => !hideVendor || s.key !== 'vendor').map(s => (
            <button key={s.key} type="button" aria-pressed={d.source === s.key} onClick={() => onChange({ source: s.key })} className={segBtn(d.source === s.key)}>{s.label}</button>
          ))}
        </span>
      </div>
      <label htmlFor="cs-title" className={LABEL}>제목</label>
      <div className={ROW}><input id="cs-title" value={d.title} onChange={e => onChange({ title: e.target.value })} className={`${INPUT} min-w-[220px] flex-1`} />{d.source === 'committee' && <FoundChip line={found.title} />}</div>
      {d.source === 'committee' && <>
        <label htmlFor="cs-no" className={LABEL}>번호</label>
        <div className={ROW}><input id="cs-no" value={d.doc_no} onChange={e => onChange({ doc_no: e.target.value })} placeholder="예: 2025-12호" className={`${INPUT} w-[160px]`} /><FoundChip line={found.doc_no} /><span className={`text-[12px] ${MUTED}`}>"제"는 빼도 찾아집니다</span></div>
        <label htmlFor="cs-meet" className={LABEL}>심의일</label>
        <div className={ROW}><input id="cs-meet" type="date" value={d.meeting_date} onChange={e => onChange({ meeting_date: e.target.value })} className={INPUT} /><FoundChip line={found.meeting_date} /></div>
      </>}
      {d.source === 'request' && <>
        <label htmlFor="cs-dept" className={LABEL}>요청 부서</label>
        <div className={ROW}><input id="cs-dept" list="cs-dept-list" value={d.request_dept} onChange={e => onChange({ request_dept: e.target.value })} placeholder="예: 접근관제소" className={`${INPUT} w-[200px]`} />
          <datalist id="cs-dept-list">{suggestions.request_depts.map(v => <option key={v} value={v} />)}</datalist></div>
        <label htmlFor="cs-rdate" className={LABEL}>요청일</label>
        <div className={ROW}><input id="cs-rdate" type="date" value={d.request_date} onChange={e => onChange({ request_date: e.target.value })} className={INPUT} /></div>
        <label htmlFor="cs-rno" className={LABEL}>요청 문서번호</label>
        <div className={ROW}><input id="cs-rno" value={d.doc_no} onChange={e => onChange({ doc_no: e.target.value })} placeholder="자유 형식" className={`${INPUT} w-[200px]`} /></div>
        <label htmlFor="cs-reply" className={LABEL}>회신</label>
        <div className={ROW}><input id="cs-reply" value={d.reply} onChange={e => onChange({ reply: e.target.value })} placeholder="예: 반영하겠다고 회신 (날짜)" className={`${INPUT} min-w-[220px] flex-1`} /></div>
      </>}
      {d.source === 'self' && <>
        <span className={LABEL}>발의자</span>
        <div className={`text-[13px] ${TEXT}`}>{proposerName === undefined ? <>{me?.name ?? ''} <span className={`text-[12px] ${MUTED}`}>(저장하는 근무자)</span></> : proposerName ?? '—'}</div>
      </>}
      {d.source === 'vendor' && <>
        <label htmlFor="cs-base" className={LABEL}>새 베이스 버전</label>
        <div className={ROW}><BaseVersionInput id="cs-base" draft={d} suggestions={suggestions} onChange={onChange} /></div>
      </>}
      {part !== 'main' && more}
    </div>
  );
}
