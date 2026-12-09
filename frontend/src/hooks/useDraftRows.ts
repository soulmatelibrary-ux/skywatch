import { useCallback, useState } from 'react';
import { emptyDraft, hasDraftFiles, type DraftRow } from '../utils/changeRowDraft';

/** 작성 중인 변경 줄 여러 개 (새 건·변경 줄 추가). update 는 바뀌지 않는 함수라 자식 effect 에 넘겨도 된다 */
export function useDraftRows(initialCount = 0) {
  const [drafts, setDrafts] = useState<DraftRow[]>(() => Array.from({ length: initialCount }, () => emptyDraft()));

  const add = useCallback(() => setDrafts(ds => [...ds, emptyDraft(ds[ds.length - 1]?.target_kind ?? '')]), []);
  /** 엑셀 붙여넣기 — 아무것도 적지 않고 그림·파일도 고르지 않은 빈 카드는 지우고 뒤에 붙인다 */
  const addMany = useCallback((rows: DraftRow[]) => setDrafts(ds => [
    ...ds.filter(d => [d.target_name, d.val_before, d.val_after, d.def_before, d.def_after, d.reason].some(v => v.trim()) || hasDraftFiles(d)),
    ...rows,
  ]), []);
  const remove = useCallback((key: string) => setDrafts(ds => ds.filter(d => d.key !== key)), []);
  const update = useCallback((key: string, patch: Partial<DraftRow> | ((d: DraftRow) => DraftRow)) => {
    setDrafts(ds => ds.map(d => {
      if (d.key !== key) return d;
      const next = typeof patch === 'function' ? patch(d) : { ...d, ...patch };
      return next === d ? d : next;
    }));
  }, []);

  return { drafts, add, addMany, remove, update };
}
