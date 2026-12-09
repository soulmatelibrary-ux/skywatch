import { useCallback, useEffect, useState } from 'react';
import { changeSetsApi } from '../services/api/changeSetsApi';
import type { ChangeSetListItem, ChangeSetListParams } from '../types/changeSet';

/** 왼쪽 칸 거르기 조건 (찾기 q 는 위 찾기칸에서 따로) */
export type ChangeSetFilterState = Omit<ChangeSetListParams, 'q' | 'page' | 'per_page' | 'base_version'>;

export const hasFilters = (f: ChangeSetFilterState) =>
  Object.values(f).some(v => (Array.isArray(v) ? v.length > 0 : !!v));

const PER_PAGE = 200;

/** 변경 건 목록(건 순, 최신 먼저). enabled 가 거짓이면(문서 보기) 불러오지 않는다.
 * q 는 위 찾기칸 말 — 찾으면 가운데 칸이 찾은 결과(useChangeSetSearch)로 바뀌므로 목록 요청에는 넣지 않는다 */
export function useChangeSetList(enabled: boolean) {
  const [filters, setFilters] = useState<ChangeSetFilterState>({});
  const [q, setQ] = useState('');
  const [nonce, setNonce] = useState(0);
  const [res, setRes] = useState<{ key: string; items: ChangeSetListItem[] | null; total: number; error: boolean } | null>(null);
  const key = JSON.stringify([filters, nonce]);

  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    changeSetsApi.list({ ...filters, per_page: PER_PAGE })
      .then(r => { if (alive) setRes({ key, items: r.data.data, total: r.data.pagination.total, error: false }); })
      .catch(() => { if (alive) setRes(prev => ({ key, items: prev?.items ?? null, total: prev?.total ?? 0, error: true })); });
    return () => { alive = false; };
  }, [enabled, key, filters]);

  const reload = useCallback(() => setNonce(n => n + 1), []);

  // 반쪽 창 등 다른 곳에서 고치면 목록도 다시 불러온다
  useEffect(() => {
    if (!enabled || typeof BroadcastChannel === 'undefined') return undefined;
    const ch = new BroadcastChannel('skywatch-change-set');
    ch.onmessage = reload;
    return () => ch.close();
  }, [enabled, reload]);

  const loading = enabled && res?.key !== key;
  return { filters, setFilters, q, setQ, items: res?.items ?? null, total: res?.total ?? 0, error: !loading && !!res?.error, loading, reload };
}

export type ChangeSetListState = ReturnType<typeof useChangeSetList>;

/** 다른 창(관제문서 창·반쪽 창)에 "바뀜" 알리기 */
export function broadcastChangeSet() {
  if (typeof BroadcastChannel === 'undefined') return;
  const ch = new BroadcastChannel('skywatch-change-set');
  ch.postMessage({ type: 'changed' });
  ch.close();
}
