import { useState } from 'react';
import type { CategoryTree } from '../../types/techDoc';
import type { PickedDoc } from '../../hooks/useTechDocSelection';
import { PROJECT_LABELS } from '../../constants/techDocLabels';
import { TD_BTN, TD_PRIMARY } from './TechDocBars';
import { TD_INPUT_LG } from './tdStyles';

interface Props {
  /** 옮길 문서(고른 순서) — 체크는 분류·페이지를 넘어 남으므로 창에서 목록을 보여 준다(작업 033) */
  docs: PickedDoc[];
  /** 그중 지금 목록에 없는 문서 수 */
  outside: number;
  categoryName: (code: string | null) => string;
  categories: CategoryTree[];
  onConfirm: (projectCode: string | null, categoryCode: string | null) => Promise<void>;
  onClose: () => void;
}

export function TechDocBulkMoveModal({ docs, outside, categoryName, categories, onConfirm, onClose }: Props) {
  const count = docs.length;
  const [projectCode, setProjectCode] = useState('');
  const [categoryCode, setCategoryCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const filteredCats = categories.find(t => t.project_code === projectCode)?.categories ?? [];

  const handleConfirm = async () => {
    setIsLoading(true);
    try {
      await onConfirm(projectCode || null, categoryCode || null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-xs" onClick={onClose}>
      <div
        className="flex w-80 flex-col gap-3.5 rounded-xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-800 v2:rounded-lg v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]"
        onClick={e => e.stopPropagation()}
      >
        <div>
          <h3 className="text-[16px] font-bold text-slate-800 dark:text-slate-100 v2:text-[var(--v2-text)]">분류 이동</h3>
          <p className="mt-0.5 text-[12.5px] text-slate-500 dark:text-slate-400">
            선택된 <span className="font-bold text-blue-700 dark:text-sky-300">{count}개</span> 문서의 분류를 변경합니다.
          </p>
        </div>

        {outside > 0 && (
          <p role="note" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[12.5px] font-semibold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200 v2:rounded-md">
            지금 목록에 없는 {outside}건 포함 — 다른 분류·페이지에서 고른 문서도 함께 옮겨집니다.
          </p>
        )}
        <ul aria-label="옮길 문서" className="max-h-[180px] divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 dark:divide-slate-700/70 dark:border-slate-700 v2:rounded-md v2:border-[var(--v2-line)] v2:divide-[var(--v2-line-soft)]">
          {docs.map(d => (
            <li key={d.id} className="px-2.5 py-1.5 text-[12.5px]">
              <span className="line-clamp-2 font-semibold text-slate-800 dark:text-slate-100 v2:text-[var(--v2-text)]" title={d.title ?? undefined}>{d.title || '(제목 없음)'}</span>
              <span className="block text-[11.5px] text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]">지금 분류: {categoryName(d.category_code)}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-1.5">
          <label className="text-[12px] font-semibold text-slate-600 dark:text-slate-300">프로젝트</label>
          <select
            value={projectCode}
            onChange={e => { setProjectCode(e.target.value); setCategoryCode(''); }}
            className={`${TD_INPUT_LG} w-full`}
          >
            <option value="">(프로젝트 없음)</option>
            {categories.map(t => (
              <option key={t.project_code} value={t.project_code}>{PROJECT_LABELS[t.project_code] ?? t.project_code}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[12px] font-semibold text-slate-600 dark:text-slate-300">카테고리</label>
          <select
            value={categoryCode}
            onChange={e => setCategoryCode(e.target.value)}
            disabled={!projectCode}
            className={`${TD_INPUT_LG} w-full disabled:opacity-50`}
          >
            <option value="">(카테고리 없음)</option>
            {filteredCats.map(c => (
              <option key={c.category_code} value={c.category_code}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} disabled={isLoading} className={TD_BTN}>취소</button>
          <button type="button" onClick={() => void handleConfirm()} disabled={isLoading} className={TD_PRIMARY}>
            {isLoading ? '처리 중…' : '이동'}
          </button>
        </div>
      </div>
    </div>
  );
}
