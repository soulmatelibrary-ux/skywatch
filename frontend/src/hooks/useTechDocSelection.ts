import { useMemo, useState } from 'react';
import { techDocsApi } from '../services/api/techDocsApi';

/** 고른 문서 — 분류·페이지를 바꿔도 이름·분류를 보여 주려고 같이 담는다(작업 033) */
export interface PickedDoc { id: number; title: string | null; category_code: string | null }

/** 관제시스템 문서 — 여러 문서 선택(분류·페이지·찾기를 바꿔도 유지, 고른 순서 유지)과 분류 한꺼번에 옮기기 */
export function useTechDocSelection(onMoved: () => void) {
  const [picked, setPicked] = useState<Map<number, PickedDoc>>(() => new Map());
  const [showBulkMove, setShowBulkMove] = useState(false);
  const selectedIds = useMemo(() => new Set(picked.keys()), [picked]);

  const toggle = (doc: PickedDoc) => setPicked(prev => {
    const m = new Map(prev);
    if (m.has(doc.id)) m.delete(doc.id); else m.set(doc.id, { id: doc.id, title: doc.title, category_code: doc.category_code });
    return m;
  });

  const toggleAll = (docs: PickedDoc[]) => setPicked(prev => {
    const m = new Map(prev);
    if (docs.every(d => prev.has(d.id))) docs.forEach(d => m.delete(d.id));
    else docs.forEach(d => { if (!m.has(d.id)) m.set(d.id, { id: d.id, title: d.title, category_code: d.category_code }); });
    return m;
  });

  const clear = () => setPicked(new Map());
  /** 저장한 새 변경 건에 연결한 문서만 체크를 푼다 */
  const removeMany = (ids: number[]) => setPicked(prev => {
    const m = new Map(prev);
    ids.forEach(id => m.delete(id));
    return m;
  });

  const moveSelected = async (pc: string | null, cc: string | null) => {
    try {
      await techDocsApi.bulkMoveCategory([...selectedIds], pc, cc);
      clear();
      setShowBulkMove(false);
      onMoved();
    } catch {
      alert('분류를 옮기지 못했습니다. 잠시 후 다시 시도하세요.');
    }
  };

  return { selectedIds, picked, toggle, toggleAll, clear, removeMany, showBulkMove, setShowBulkMove, moveSelected };
}
