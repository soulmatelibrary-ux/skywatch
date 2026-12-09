import { useState } from 'react';
import type { CategoryTree } from '../../types/techDoc';
import { PROJECT_LABELS } from '../../constants/techDocLabels';
import { TD_BTN, TD_PRIMARY } from './TechDocBars';
import { TD_INPUT_LG } from './tdStyles';

interface Props {
  count: number;
  categories: CategoryTree[];
  onConfirm: (projectCode: string | null, categoryCode: string | null) => Promise<void>;
  onClose: () => void;
}

export function TechDocBulkMoveModal({ count, categories, onConfirm, onClose }: Props) {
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
