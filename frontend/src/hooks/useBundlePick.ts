import { useCallback, useMemo, useState } from 'react';
import { NO_PICK, type DatePick } from '../utils/deployPick';

/** 고른 건 한 줄 — 지금 목록에 없어도 이름을 보여 주려고 줄 정보를 같이 담는다(작업 033 2-1) */
export interface PickedSet {
  id: number;
  label: string;
  title: string;
  source: string;
  /** 이미 든 배포 묶음 번호(기존 묶음에 "이미 들어 있음" 미리 세기) */
  deployIds: number[];
}

type NewPick = Extract<DatePick, { mode: 'new' }>;

/** 변경 건 "묶기" 고르기 상태 — 1년 보기 ↔ 건 목록·찾기 결과가 같이 쓴다(창을 닫으면 사라짐, 저장 안 함).
 *  막대의 배포일 값·마지막 새 날짜 값(기존 묶음으로 갔다 돌아오면 복원)·배포일 없음 출처 거르기도 여기 둔다. */
export function useBundlePick() {
  const [map, setMap] = useState<Map<number, PickedSet>>(() => new Map());
  const [anchor, setAnchor] = useState<number | null>(null);
  const [pick, setPickState] = useState<DatePick>(NO_PICK);
  const [savedNew, setSavedNew] = useState<NewPick | null>(null);
  const [source, setSource] = useState<string | null>(null);

  const has = useCallback((id: number) => map.has(id), [map]);

  /** 체크칸 누르기. shift = 직전에 누른 칸부터 이 칸까지 지금 보이는 줄을 같은 상태로 */
  const click = useCallback((item: PickedSet, shift: boolean, visible: PickedSet[]) => {
    const on = !map.has(item.id);
    const from = anchor == null ? -1 : visible.findIndex(v => v.id === anchor);
    const to = visible.findIndex(v => v.id === item.id);
    const range = shift && from >= 0 && to >= 0 ? visible.slice(Math.min(from, to), Math.max(from, to) + 1) : [item];
    setMap(prev => {
      const next = new Map(prev);
      for (const r of range) { if (on) next.set(r.id, r); else next.delete(r.id); }
      return next;
    });
    setAnchor(item.id);
  }, [map, anchor]);

  const remove = useCallback((id: number) => setMap(prev => { const n = new Map(prev); n.delete(id); return n; }), []);
  const clear = useCallback(() => { setMap(new Map()); setAnchor(null); }, []);

  /** 다시 읽은 줄 정보로 덮어쓴다(이미 든 묶음 등). 바뀐 것이 없으면 그대로 */
  const refresh = useCallback((items: PickedSet[]) => setMap(prev => {
    let next: Map<number, PickedSet> | null = null;
    for (const it of items) {
      const cur = prev.get(it.id);
      if (cur && JSON.stringify(cur) !== JSON.stringify(it)) { next ??= new Map(prev); next.set(it.id, it); }
    }
    return next ?? prev;
  }), []);

  /** 배포일 바꾸기 — "새 날짜…"로 돌아오면 적던 새 날짜 값을 복원 */
  const setPick = useCallback((p: DatePick) => {
    const next = p.mode === 'new' && pick.mode !== 'new' && savedNew ? savedNew : p;
    if (next.mode === 'new') setSavedNew(next);
    setPickState(next);
  }, [pick, savedNew]);

  /** 묶기 성공 — 고른 것·배포일·새 날짜 기억값을 모두 비움 */
  const reset = useCallback(() => { clear(); setPickState(NO_PICK); setSavedNew(null); }, [clear]);

  const items = useMemo(() => [...map.values()], [map]);
  return { items, size: map.size, has, click, remove, clear, refresh, pick, setPick, reset, source, setSource };
}

export type BundlePick = ReturnType<typeof useBundlePick>;

/** 건 목록 줄 → 고른 건 정보 */
export const pickedOf = (s: { id: number; title: string; source: string; deploys?: { id: number }[] }, label: string): PickedSet =>
  ({ id: s.id, label, title: s.title, source: s.source, deployIds: (s.deploys ?? []).map(d => d.id) });
