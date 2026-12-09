import { useEffect, useState } from 'react';
import { changeSetsApi } from '../services/api/changeSetsApi';
import type { ChangeSetSuggestions, TargetSuggestion } from '../types/changeSet';

const EMPTY: ChangeSetSuggestions = { request_depts: [], adapt_versions: [], base_versions: [] };

/** 이전에 쓴 요청 부서·적응자료 버전, PR 버전 검증의 제작사 버전 (자동완성용). 창을 열 때 한 번 */
export function useChangeSetSuggestions() {
  const [data, setData] = useState<ChangeSetSuggestions>(EMPTY);
  useEffect(() => {
    let alive = true;
    changeSetsApi.suggestions()
      .then(res => { if (alive) setData(res.data.data); })
      .catch(() => { /* 자동완성이 없어도 손으로 적을 수 있다 */ });
    return () => { alive = false; };
  }, []);
  return data;
}

/** 대상 이름 자동완성 — 고른 종류 안에서, 정확 일치 먼저. 0.2초 쉬었다가 묻는다. forKey = 받은 결과의 "종류|이름" */
export function useTargetSuggest(kind: string, q: string, enabled: boolean) {
  const [res, setRes] = useState<{ items: TargetSuggestion[]; forKey: string }>({ items: [], forKey: '' });
  const key = `${kind.trim()}|${q.trim()}`;
  useEffect(() => {
    if (!enabled || !q.trim()) return undefined;
    let alive = true;
    const t = window.setTimeout(() => {
      changeSetsApi.targets({ kind: kind.trim() || undefined, q: q.trim(), limit: 8 })
        .then(r => { if (alive) setRes({ items: r.data.data, forKey: key }); })
        .catch(() => { if (alive) setRes({ items: [], forKey: key }); });
    }, 200);
    return () => { alive = false; window.clearTimeout(t); };
  }, [kind, q, enabled, key]);
  const ready = enabled && !!q.trim() && res.forKey === key;
  return { items: ready ? res.items : [], ready };
}

/** 대상 이력 입력에서 Enter — 자동완성 결과가 아직 없으면 직접 물어 첫 후보(정확 일치 먼저)를 고른다 */
export async function findTarget(name: string): Promise<TargetSuggestion | null> {
  try {
    return (await changeSetsApi.targets({ q: name, limit: 1 })).data.data[0] ?? null;
  } catch {
    return null;
  }
}
