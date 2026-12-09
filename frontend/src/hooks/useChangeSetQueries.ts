import { useCallback, useEffect, useRef, useState } from 'react';
import { changeSetsApi } from '../services/api/changeSetsApi';
import type { ChangeSetSearchResult, ChangeSetVersions, DocText, TargetHistory, VersionSummary } from '../types/changeSet';
import { apiError } from '../utils/changeSetFormat';

export type QueryStatus = 'idle' | 'loading' | 'ok' | 'missing' | 'error';

/** 읽기 전용 요청 하나. key 가 바뀌면 다시 읽고, 다른 창에서 변경 건을 고치면(BroadcastChannel) 다시 읽는다.
 *  상태는 effect 안 .then 에서만 바꾼다. key 가 null 이면 읽지 않는다. */
export function useQuery<T>(key: string | null, fetcher: () => Promise<T>, live = true) {
  const [res, setRes] = useState<{ key: string; data: T | null; status: Exclude<QueryStatus, 'idle' | 'loading'> } | null>(null);
  const [nonce, setNonce] = useState(0);
  const ref = useRef(fetcher);
  useEffect(() => { ref.current = fetcher; });
  const reload = useCallback(() => setNonce(n => n + 1), []);

  useEffect(() => {
    if (key == null) return undefined;
    let alive = true;
    ref.current()
      .then(data => { if (alive) setRes({ key, data, status: 'ok' }); })
      .catch(e => {
        if (!alive) return;
        // 다시 읽다 실패하면 보던 내용은 그대로 둔다
        setRes(prev => (prev?.key === key && prev.data ? prev : { key, data: null, status: apiError(e).status === 404 ? 'missing' : 'error' }));
      });
    return () => { alive = false; };
  }, [key, nonce]);

  useEffect(() => {
    if (!live || key == null || typeof BroadcastChannel === 'undefined') return undefined;
    const ch = new BroadcastChannel('skywatch-change-set');
    ch.onmessage = reload;
    return () => ch.close();
  }, [live, key, reload]);

  const mine = key != null && res?.key === key ? res : null;
  const status: QueryStatus = key == null ? 'idle' : mine ? mine.status : 'loading';
  return { data: mine?.data ?? null, status, reload };
}

/** 위 찾기칸 결과 — 대상·변경 건(작업 내용 포함)·문서 본문 */
export function useChangeSetSearch(q: string) {
  const text = q.trim();
  return useQuery<ChangeSetSearchResult>(text ? `search|${text}` : null,
    async () => (await changeSetsApi.search(text)).data.data);
}

/** 대상 이력(종류+이름, 최근 순) */
export function useTargetHistory(kind: string, name: string) {
  return useQuery<TargetHistory>(name ? `history|${kind}|${name}` : null,
    async () => (await changeSetsApi.targetHistory(kind, name)).data.data);
}

/** 적응자료 버전 모아 보기 */
export function useVersionSummary(version: string) {
  return useQuery<VersionSummary>(version ? `version|${version}` : null,
    async () => (await changeSetsApi.versionSummary(version)).data.data);
}

/** 목록 [버전별] 머리줄 — 베이스 순서·베이스 변경 건·PR 수 */
export function useChangeSetVersions(enabled: boolean) {
  return useQuery<ChangeSetVersions>(enabled ? 'versions' : null, async () => (await changeSetsApi.versions()).data.data);
}

/** 연결 문서 본문 미리보기 — 펼칠 때만 읽는다 */
export function useDocText(techDocId: number | null) {
  return useQuery<DocText>(techDocId ? `doctext|${techDocId}` : null,
    async () => (await changeSetsApi.docText(techDocId ?? 0)).data.data, false);
}
