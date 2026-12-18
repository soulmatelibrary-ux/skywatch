// 문의사항 상세 팝업 상단 기본정보 편집 그리드 (접기/펼치기 지원)
import { useId } from 'react';
import type { InquiryStatus } from '../../types/inquiry';
import type { UserSimple } from '../../services/api/usersApi';

export interface InquiryDetailDraft {
  occurred_date: string;
  occurred_time: string;
  controller_sector: string;
  sw_version: string;
  received_by: string;
  category: string;
  keyword: string;
  status: InquiryStatus;
  completed_date: string;
  pr_no: string;
  note: string;
}

interface Props {
  draft: InquiryDetailDraft;
  onChange: (patch: Partial<InquiryDetailDraft>) => void;
  users: UserSimple[];
  categories: string[];
  receivedByRaw?: string | null;
}

const LABEL = 'mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400';
const FIELD = 'h-[30px] w-full rounded-md border border-slate-200/90 bg-white px-2 text-[12px] text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]';

export function InquiryDetailMeta({ draft, onChange, users, categories, receivedByRaw }: Props) {
  const catListId = useId();

  return (
    <div className="shrink-0 border-b border-slate-200 bg-slate-50/80 px-5 py-3 dark:border-slate-700/80 dark:bg-slate-800/40 v2:border-[var(--v2-line-soft)] v2:bg-[var(--v2-sub)]">
      <div className="grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-4">
        <div>
          <label className={LABEL}>발생일</label>
          <input
            type="date"
            value={draft.occurred_date}
            onChange={e => onChange({ occurred_date: e.target.value })}
            className={`${FIELD} tabular-nums`}
          />
        </div>
        <div>
          <label className={LABEL}>시각(Z)</label>
          <input
            type="text"
            placeholder="1932z"
            value={draft.occurred_time}
            onChange={e => onChange({ occurred_time: e.target.value })}
            className={`${FIELD} tabular-nums`}
          />
        </div>
        <div>
          <label className={LABEL}>관제사(섹터)</label>
          <input
            type="text"
            placeholder="-"
            value={draft.controller_sector}
            onChange={e => onChange({ controller_sector: e.target.value })}
            className={FIELD}
          />
        </div>
        <div>
          <label className={LABEL}>발생버전</label>
          <input
            type="text"
            placeholder="6.5"
            value={draft.sw_version}
            onChange={e => onChange({ sw_version: e.target.value })}
            className={FIELD}
          />
        </div>
        <div>
          <label className={LABEL}>접수자</label>
          <select
            value={draft.received_by}
            onChange={e => onChange({ received_by: e.target.value })}
            className={FIELD}
          >
            <option value="">{receivedByRaw ? `${receivedByRaw} (이관)` : '(없음)'}</option>
            {users.map(u => <option key={u.id} value={String(u.id)}>{u.name}</option>)}
          </select>
        </div>
        <div>
          <label className={LABEL}>카테고리</label>
          <input
            type="text"
            list={catListId}
            placeholder="-"
            value={draft.category}
            onChange={e => onChange({ category: e.target.value })}
            className={FIELD}
          />
          <datalist id={catListId}>
            {categories.map(c => <option key={c} value={c} />)}
          </datalist>
        </div>
        <div>
          <label className={LABEL}>완료일</label>
          <input
            type="date"
            value={draft.completed_date}
            onChange={e => onChange({ completed_date: e.target.value })}
            className={`${FIELD} tabular-nums`}
          />
        </div>
        <div>
          <label className={LABEL}>PR번호</label>
          <input
            type="text"
            placeholder="P0119"
            value={draft.pr_no}
            onChange={e => onChange({ pr_no: e.target.value })}
            className={`${FIELD} font-mono`}
          />
        </div>
      </div>
    </div>
  );
}
