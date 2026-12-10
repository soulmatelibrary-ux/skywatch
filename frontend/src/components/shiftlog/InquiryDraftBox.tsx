// 근무일지 새 카드: 문의 분류를 고르면 나오는 "문의사항에도 등록" 상자 (작업 038).
// 제목·본문은 카드 것을 그대로 쓰므로 여기서는 카드에 없는 칸만 받는다. 모두 선택 입력.
import { useId, useState } from 'react';
import type { ShiftInquiryDraft } from '../../types/shiftLog';
import { INPUT } from './editorBox';

interface Props {
  draft: ShiftInquiryDraft;
  onChange: (patch: Partial<ShiftInquiryDraft>) => void;
  categories: string[];
  /** 이어지는 일로 저장하면 카드가 진행중 → 문의사항도 진행중 */
  pending: boolean;
}

const LABEL = 'mb-1 block text-[11.5px] font-semibold text-slate-600 dark:text-slate-300 v2:text-[var(--v2-muted)]';

export function InquiryDraftBox({ draft, onChange, categories, pending }: Props) {
  const id = useId();
  const [more, setMore] = useState(false);
  const field = (key: 'occurred_time' | 'controller_sector' | 'sw_version' | 'category' | 'pr_no', label: string,
    max: number, placeholder = '', list?: string) => (
    <div className="min-w-0">
      <label htmlFor={`${id}-${key}`} className={LABEL}>{label}</label>
      <input id={`${id}-${key}`} value={draft[key]} maxLength={max} placeholder={placeholder} list={list}
        onChange={e => onChange({ [key]: e.target.value })} className={`${INPUT} w-full`} />
    </div>
  );

  return (
    <fieldset className="rounded-lg border border-blue-200 bg-blue-50/60 px-3 py-2.5 dark:border-sky-400/30 dark:bg-sky-500/10 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
      <legend className="sr-only">문의사항에도 등록</legend>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <label className="flex items-center gap-1.5 text-[12.5px] font-bold text-blue-800 dark:text-sky-200 v2:text-[var(--v2-text)]">
          <input type="checkbox" checked={draft.enabled} onChange={e => onChange({ enabled: e.target.checked })} />
          문의사항에도 등록
        </label>
        <span className="text-[11.5px] text-slate-600 dark:text-slate-300 v2:text-[var(--v2-muted)]">
          {draft.enabled
            ? <>제목·본문은 카드 내용이 그대로 들어갑니다 · 상태 <b>{pending ? '진행중' : '완료'}</b> · 빈 칸은 나중에 문의사항 메뉴에서 채워도 됩니다</>
            : '이번에는 문의사항에 등록하지 않습니다.'}
        </span>
      </div>
      {draft.enabled && (
        <div className="mt-2 space-y-2">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {field('occurred_time', '시각(Z)', 10, '0500z')}
            {field('controller_sector', '관제사(섹터)', 100)}
            {field('sw_version', '발생버전', 20)}
            {field('category', '카테고리', 100, '예) FPL', `${id}-cats`)}
          </div>
          <datalist id={`${id}-cats`}>{categories.map(c => <option key={c} value={c} />)}</datalist>
          {more ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              {field('pr_no', 'PR번호', 20, 'P0119')}
              <div className="min-w-0 sm:col-span-3">
                <label htmlFor={`${id}-note`} className={LABEL}>비고</label>
                <input id={`${id}-note`} value={draft.note} onChange={e => onChange({ note: e.target.value })} className={`${INPUT} w-full`} />
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setMore(true)}
              className="text-[12px] font-semibold text-blue-700 underline-offset-2 hover:underline dark:text-sky-300">
              ＋ PR번호·비고
            </button>
          )}
        </div>
      )}
    </fieldset>
  );
}
