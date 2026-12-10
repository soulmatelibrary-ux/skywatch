import { useCallback, useEffect, useRef, useState } from 'react';
import { changeSetsApi } from '../services/api/changeSetsApi';
import { techDocsApi } from '../services/api/techDocsApi';
import type { DocRole } from '../types/changeSet';
import { setLabel } from '../utils/changeSetFormat';
import { guessRole, isCommitteeRole, pickRep } from '../utils/docRoleGuess';

/** 새 변경 건에 연결할 문서 한 줄 (작업 033 2-7) */
export interface CreateDocRow {
  id: number;
  title: string | null;
  category_code: string | null;
  /** 지워졌거나 읽지 못한 문서 */
  missing: boolean;
  /** 이미 묶인 변경 건 */
  linked: { id: number; label: string; title: string }[];
  role: DocRole;
  /** 이름·분류로 추정한 역할(출처 기본값 계산용) */
  guess: DocRole;
}

/** 고른 문서 여러 개 → 줄마다 제목·분류·이미 묶인 건을 읽고 역할 기본값·대표 문서를 정한다. 줄 빼기·대표 바꾸기·역할 고르기 */
export function useCreateDocs(docIds: number[], categoryName: (code: string | null) => string) {
  const [rows, setRows] = useState<CreateDocRow[] | null>(docIds.length ? null : []);
  const [rep, setRep] = useState<number | null>(null);
  const nameRef = useRef(categoryName);
  useEffect(() => { nameRef.current = categoryName; });
  const key = docIds.join(',');

  useEffect(() => {
    const ids = key ? key.split(',').map(Number) : [];
    if (!ids.length) return undefined;
    let alive = true;
    Promise.all(ids.map(async id => {
      const [d, sets] = await Promise.all([
        techDocsApi.fetchTechDocDetail(id).then(r => r.data.data).catch(() => null),
        changeSetsApi.setsOfDoc(id).then(r => r.data.data).catch(() => []),
      ]);
      const guess = d ? guessRole(d.title, nameRef.current(d.category_code)) : '기타';
      return { id, title: d?.title ?? null, category_code: d?.category_code ?? null, missing: !d, guess, role: guess,
        linked: sets.map(s => ({ id: s.id, label: setLabel(s), title: s.title })) };
    })).then(list => {
      if (!alive) return;
      const r = pickRep(list);
      setRows(list.map(x => (x.id === r ? { ...x, role: '원본' as DocRole } : x)));
      setRep(r);
    });
    return () => { alive = false; };
  }, [key]);

  const setRole = useCallback((id: number, role: DocRole) => setRows(rs => rs && rs.map(r => (r.id === id ? { ...r, role } : r))), []);
  const remove = useCallback((id: number) => {
    const gone = (rows ?? []).find(r => r.id === id);
    let left = (rows ?? []).filter(r => r.id !== id);
    const next = id === rep ? left.find(r => !r.missing)?.id ?? null : rep;   // 대표를 빼면 다음 문서가 대표
    // 빠진 대표가 원본이었고 남은 문서에 원본이 없으면 새 대표를 원본으로
    if (id === rep && next != null && gone?.role === '원본' && !left.some(r => r.role === '원본')) left = left.map(r => (r.id === next ? { ...r, role: '원본' as DocRole } : r));
    setRows(left);
    if (id === rep) setRep(next);
  }, [rows, rep]);

  /** [대표로]: 새 대표 = 원본, 예전 대표가 원본이었으면 짐작한 역할로 되돌린다(대표 문서 = 원본, 033 리뷰) */
  const makeRep = useCallback((id: number) => {
    if (id === rep) return;
    setRows(rs => rs && rs.map(r => (r.id === id ? { ...r, role: '원본' as DocRole }
      : r.id === rep && r.role === '원본' ? { ...r, role: r.guess === '원본' ? '기타' : r.guess } : r)));
    setRep(id);
  }, [rep]);

  const live = (rows ?? []).filter(r => !r.missing);
  // 고른 문서가 모두 같은 한 건에 이미 묶여 있으면 그 건(중복 건 방지 안내)
  const same = live.length > 1 ? live[0].linked.find(s => live.every(r => r.linked.some(x => x.id === s.id))) ?? null : null;
  return {
    rows, rep, setRep: makeRep, setRole, remove, same, ready: rows !== null,
    missing: (rows ?? []).some(r => r.missing),
    committee: live.some(r => isCommitteeRole(r.guess)),
  };
}

export type CreateDocs = ReturnType<typeof useCreateDocs>;
