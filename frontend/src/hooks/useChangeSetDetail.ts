import { useCallback, useEffect, useRef, useState } from 'react';
import { changeSetsApi } from '../services/api/changeSetsApi';
import type { ChangeSetDetail } from '../types/changeSet';
import { apiError } from '../utils/changeSetFormat';

export type DetailStatus = 'loading' | 'ok' | 'missing' | 'error';

interface Loaded { id: number; data: ChangeSetDetail | null; status: Exclude<DetailStatus, 'loading'> }

/** 건 상세 — 열 때마다 PR 수정본 현황도 새로 읽힌다(서버 계산). reload 는 다 읽으면 끝나는 Promise(새로 읽었으면 true) */
export function useChangeSetDetail(id: number | null) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [nonce, setNonce] = useState(0);
  const waiters = useRef<((ok: boolean) => void)[]>([]);

  useEffect(() => {
    if (!id) return undefined;
    let alive = true;
    const done = (next: Loaded) => {
      if (!alive) return;
      setLoaded(prev => (next.status === 'error' && prev?.id === id && prev.data ? { ...prev } : next));
      waiters.current.splice(0).forEach(fn => fn(next.status === 'ok'));
    };
    changeSetsApi.detail(id)
      .then(res => done({ id, data: res.data.data, status: 'ok' }))
      .catch(e => done({ id, data: null, status: apiError(e).status === 404 ? 'missing' : 'error' }));
    return () => { alive = false; };
  }, [id, nonce]);

  const reload = useCallback(() => new Promise<boolean>(resolve => {
    waiters.current.push(resolve);
    setNonce(n => n + 1);
  }), []);

  const setData = useCallback((data: ChangeSetDetail) => {
    setLoaded(prev => (prev && prev.id === data.id ? { ...prev, data, status: 'ok' } : prev));
  }, []);

  // 다른 건으로 바뀌면 이전 건은 보이지 않는다
  const mine = loaded && loaded.id === id ? loaded : null;
  return { data: mine?.data ?? null, setData, status: (mine?.status ?? 'loading') as DetailStatus, reload };
}
