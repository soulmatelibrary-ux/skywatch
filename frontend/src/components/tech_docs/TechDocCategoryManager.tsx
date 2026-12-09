import { useEffect, useState } from 'react';
import { techDocsApi } from '../../services/api/techDocsApi';
import type { Category } from '../../types/techDoc';
import { TD_BTN_MD, TD_INPUT_SM, TD_PRIMARY_MD } from './tdStyles';

interface Props {
  onClose: () => void;
  onSaved: () => void;
}

interface EditRow extends Category {
  _dirty?: boolean;
  _new?: boolean;
}

const CELL_INPUT = TD_INPUT_SM;
const TH = 'px-3 py-2 text-left text-[12px] font-semibold text-slate-600 dark:text-slate-300 v2:text-[var(--v2-muted)]';

export function TechDocCategoryManager({ onClose, onSaved }: Props) {
  const [rows, setRows] = useState<EditRow[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    techDocsApi.fetchCategoriesForManage().then(r => setRows(r.data.data ?? []));
  }, []);

  const update = (id: number, field: keyof Category, value: unknown) => {
    setRows(prev => prev.map(r => r.id === id ? { ...r, [field]: value, _dirty: true } : r));
  };

  const addRow = () => {
    const tempId = -(Date.now());
    setRows(prev => [...prev, {
      id: tempId, project_code: '', category_code: '', name: '', sort_order: 0, is_active: true, _new: true, _dirty: true,
    }]);
  };

  const deactivate = async (id: number) => {
    if (id < 0) { setRows(prev => prev.filter(r => r.id !== id)); return; }
    await techDocsApi.deleteCategory(id);
    setRows(prev => prev.map(r => r.id === id ? { ...r, is_active: false, _dirty: false } : r));
  };

  const saveAll = async () => {
    setSaving(true);
    const errors: string[] = [];
    // 성공한 줄만 저장됨 표시(새 줄은 서버 id 로 교체) — 실패 후 다시 저장해도 중복 생성되지 않게. 아무것도 안 적은 새 줄은 버린다.
    const done = new Map<number, Category | null>();
    try {
      for (const row of rows) {
        if (!row._dirty) continue;
        try {
          if (row._new) {
            if (!row.project_code && !row.category_code && !row.name) { done.set(row.id, null); continue; }
            if (!row.project_code || !row.category_code || !row.name) {
              errors.push('새 카테고리: 프로젝트/코드/이름 필수');
              continue;
            }
            const r = await techDocsApi.createCategory({ project_code: row.project_code, category_code: row.category_code, name: row.name, sort_order: row.sort_order });
            done.set(row.id, r.data.data);
          } else {
            const r = await techDocsApi.updateCategory(row.id, { name: row.name, sort_order: row.sort_order, is_active: row.is_active });
            done.set(row.id, r.data.data);
          }
        } catch {
          errors.push(`"${row.name || row.category_code}" 저장 실패`);
        }
      }
      setRows(prev => prev.flatMap(r => {
        if (!done.has(r.id)) return [r];
        const saved = done.get(r.id);
        return saved ? [{ ...saved, _dirty: false, _new: false }] : [];
      }));
      if (done.size > 0) onSaved();
      if (errors.length > 0) alert(`일부 항목 저장 실패:\n${errors.join('\n')}`);
      else onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="max-h-72 overflow-auto rounded-xl border border-slate-200/90 bg-white dark:border-slate-700/85 dark:bg-slate-900 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
        <table className="w-full border-collapse text-[12.5px]">
          <thead className="sticky top-0 z-[1] border-b border-slate-200/90 bg-slate-50/95 dark:border-slate-700/90 dark:bg-slate-800/90 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
            <tr>
              <th className={TH}>프로젝트</th>
              <th className={TH}>코드</th>
              <th className={TH}>이름</th>
              <th className={`${TH} w-20 text-center`}>순서</th>
              <th className={`${TH} w-14 text-center`}>활성</th>
              <th className={`${TH} w-12 text-center`}><span className="sr-only">삭제</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map(row => (
              <tr key={row.id} className={!row.is_active ? 'opacity-50' : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/50'}>
                <td className="px-3 py-1">
                  {row._new
                    ? <input className={`${CELL_INPUT} w-full`} value={row.project_code} onChange={e => update(row.id, 'project_code', e.target.value)} />
                    : <span className="font-medium text-slate-700 dark:text-slate-300">{row.project_code}</span>}
                </td>
                <td className="px-3 py-1">
                  {row._new
                    ? <input className={`${CELL_INPUT} w-full`} value={row.category_code} onChange={e => update(row.id, 'category_code', e.target.value)} />
                    : <span className="tabular-nums text-slate-600 dark:text-slate-300">{row.category_code}</span>}
                </td>
                <td className="px-3 py-1">
                  <input className={`${CELL_INPUT} w-full`} value={row.name} onChange={e => update(row.id, 'name', e.target.value)} />
                </td>
                <td className="px-3 py-1 text-center">
                  <input type="number" className={`${CELL_INPUT} w-14 text-center tabular-nums`} value={row.sort_order} onChange={e => update(row.id, 'sort_order', Number(e.target.value))} />
                </td>
                <td className="px-3 py-1 text-center">
                  <input type="checkbox" className="h-3.5 w-3.5 accent-blue-600" checked={row.is_active} onChange={e => update(row.id, 'is_active', e.target.checked)} />
                </td>
                <td className="px-3 py-1 text-center">
                  <button type="button" onClick={() => void deactivate(row.id)} className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/15 dark:hover:text-red-300">✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between">
        <button type="button" onClick={addRow} className={TD_BTN_MD}>+ 분류 추가</button>
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className={TD_BTN_MD}>닫기</button>
          <button type="button" onClick={() => void saveAll()} disabled={saving} className={TD_PRIMARY_MD}>
            {saving ? '저장 중…' : '저장'}
          </button>
        </div>
      </div>
    </div>
  );
}
