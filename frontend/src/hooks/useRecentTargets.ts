import { useCallback, useState } from 'react';

export interface RecentTarget { kind: string; name: string }

const KEY = 'changeSetRecentTargets';
const MAX = 4;

function read(): RecentTarget[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter(x => x && typeof x.name === 'string' && typeof x.kind === 'string').slice(0, MAX) : [];
  } catch {
    return [];
  }
}

/** 왼쪽 칸 "대상 이력" 아래 최근 본 대상 4개 (PC별 localStorage) */
export function useRecentTargets() {
  const [items, setItems] = useState<RecentTarget[]>(read);
  const remember = useCallback((kind: string, name: string) => {
    setItems(prev => {
      const next = [{ kind, name }, ...prev.filter(x => x.kind !== kind || x.name !== name)].slice(0, MAX);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* 저장 불가 무시 */ }
      return next;
    });
  }, []);
  return { items, remember };
}
