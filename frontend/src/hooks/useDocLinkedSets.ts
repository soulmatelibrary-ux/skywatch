import { useCallback, useEffect, useRef, useState } from 'react';
import { changeSetsApi } from '../services/api/changeSetsApi';
import { techDocsApi } from '../services/api/techDocsApi';
import type { ChangeSetListItem, DocLinkedChangeSet, DocRole } from '../types/changeSet';
import type { CategoryTree, TechDocListItem } from '../types/techDoc';
import { broadcastChangeSet } from './useChangeSetList';

/** 문서 상세 "묶인 변경 건" — 다른 창에서 묶거나 빼면 다시 읽는다 */
export function useDocLinkedSets(docId: number | null) {
  const [res, setRes] = useState<{ docId: number; items: DocLinkedChangeSet[] } | null>(null);
  const [nonce, setNonce] = useState(0);
  const reload = useCallback(() => setNonce(n => n + 1), []);
  useEffect(() => {
    if (!docId) return undefined;
    let alive = true;
    changeSetsApi.setsOfDoc(docId)
      .then(r => { if (alive) setRes({ docId, items: r.data.data }); })
      .catch(() => { if (alive) setRes({ docId, items: [] }); });
    return () => { alive = false; };
  }, [docId, nonce]);
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return undefined;
    const ch = new BroadcastChannel('skywatch-change-set');
    ch.onmessage = reload;
    return () => ch.close();
  }, [reload]);

  /** 기존 건에 이 문서를 연결 */
  const linkTo = useCallback(async (setId: number, role: DocRole) => {
    if (!docId) return false;
    try {
      await changeSetsApi.linkDoc(setId, { tech_doc_id: docId, role });
      broadcastChangeSet();
      reload();
      return true;
    } catch {
      return false;
    }
  }, [docId, reload]);

  return { items: res && res.docId === docId ? res.items : null, reload, linkTo };
}

/** 대화상자 후보 찾기: 문서(제목·본문·TD 번호) 또는 변경 건(문서번호·제목). 0.25초 쉬었다가 묻는다 */
export function usePickerSearch<T>(q: string, fetcher: (q: string) => Promise<T[]>) {
  const [items, setItems] = useState<T[] | null>(null);
  const ref = useRef(fetcher);
  useEffect(() => { ref.current = fetcher; });
  useEffect(() => {
    let alive = true;
    const t = window.setTimeout(() => {
      ref.current(q.trim()).then(r => { if (alive) setItems(r); }).catch(() => { if (alive) setItems([]); });
    }, 250);
    return () => { alive = false; window.clearTimeout(t); };
  }, [q]);
  return items;
}

export interface DocCandidate extends TechDocListItem { linkedTo: string[] }

/** 문서 후보 + 이미 묶인 건 이름 ("이미 2025-12호에 묶임") */
export async function searchDocCandidates(q: string, label: (s: ChangeSetListItem) => string): Promise<DocCandidate[]> {
  // "TD 123"·"TD:123" 은 그 문서만, 숫자만 적으면 TD 번호 결과(맨 앞) + 제목·본문 찾기 결과를 함께
  const byId = /^(TD\s*:?\s*)?\d+$/i.test(q);
  const idDocs: Promise<TechDocListItem[]> = byId
    ? techDocsApi.fetchTechDocDetail(Number(q.replace(/\D/g, ''))).then(r => [r.data.data]).catch(() => [])
    : Promise.resolve([]);
  const textDocs: Promise<TechDocListItem[]> = byId && !/^\d+$/.test(q)
    ? Promise.resolve([])
    : techDocsApi.fetchTechDocs({ q: q || undefined, page: 1, page_size: 12 }).then(r => r.data.data.items);
  const [first, rest] = await Promise.all([idDocs, textDocs]);
  const docs = [...first, ...rest.filter(d => !first.some(f => f.id === d.id))];
  return Promise.all(docs.map(async d => {
    const sets = await changeSetsApi.setsOfDoc(d.id).then(r => r.data.data).catch(() => []);
    return { ...d, linkedTo: sets.map(label) };
  }));
}

export async function searchSetCandidates(q: string): Promise<ChangeSetListItem[]> {
  return (await changeSetsApi.list({ q: q || undefined, per_page: 12 })).data.data;
}

/** 문서 연결 대화상자 후보의 분류 이름 (코드 → 이름). 반쪽 창에서도 쓰도록 여기서 한 번 읽는다 */
export function useTechDocCategoryNames() {
  const [tree, setTree] = useState<CategoryTree[]>([]);
  useEffect(() => {
    let alive = true;
    techDocsApi.fetchCategories().then(r => { if (alive) setTree(r.data.data); }).catch(() => { /* 이름이 없으면 코드로 */ });
    return () => { alive = false; };
  }, []);
  return useCallback((code: string | null) =>
    (code ? tree.flatMap(t => t.categories).find(c => c.category_code === code)?.name ?? code : '분류 없음'), [tree]);
}
