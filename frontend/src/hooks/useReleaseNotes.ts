// 변경 내역(패치 공지) 창 (작업 020) — 로그인 후 안 본 최신 공지가 있으면 한 번 열고, 닫으면 본 것으로 기억한다.
// 본 기록은 PC 브라우저의 localStorage['sw-release-seen:<사용자id>'] = 마지막으로 본 공지 날짜(YYYY-MM-DD).
import { useCallback, useEffect, useRef, useState } from 'react';
import { releaseNotesApi } from '../services/api/releaseNotesApi';
import { useAuthStore } from '../store/authStore';
import { useReleaseNotesStore } from '../store/releaseNotesStore';
import type { ReleaseNote, ReleaseNoteSummary } from '../types/releaseNote';

const seenKey = (userId: number) => `sw-release-seen:${userId}`;

function readSeen(userId: number): string {
  try { return localStorage.getItem(seenKey(userId)) ?? ''; } catch { return ''; }
}

function writeSeen(userId: number, date: string) {
  try {
    if (date > readSeen(userId)) localStorage.setItem(seenKey(userId), date);
  } catch { /* 저장하지 못하면 다음 로그인 때 한 번 더 뜰 뿐 */ }
}

type ListState = { items: ReleaseNoteSummary[]; status: 'loading' | 'ok' | 'error' };
type NoteState = { date: string; note: ReleaseNote | null };

export function useReleaseNotes() {
  const userId = useAuthStore(s => s.currentUser?.id);
  const { isOpen, date, show, hide } = useReleaseNotesStore();
  const [list, setList] = useState<ListState>({ items: [], status: 'loading' });
  const [loaded, setLoaded] = useState<NoteState | null>(null);
  /** 본문을 실제로 불러와 보여 준 공지 날짜 — 닫을 때 최신 공지가 여기 있어야 "본 것"으로 기억 */
  const viewedRef = useRef<Set<string>>(new Set());
  /** 로그인 때 받은 목록으로 막 열었으면 여는 순간 목록을 또 받지 않는다 */
  const freshListRef = useRef(false);

  // 로그인한 사용자마다 한 번: 안 본 최신 공지가 있으면 연다. 실패하면 창만 안 뜬다.
  useEffect(() => {
    if (userId == null) return;
    let alive = true;
    releaseNotesApi.list().then(r => {
      if (!alive) return;
      setList({ items: r.data, status: 'ok' });
      const latest = r.data[0]?.date;
      // 이미 열려 있으면(사용자가 먼저 엶) 여는 순간 건너뛰기 표시를 남기지 않는다 — 남으면 다음에 열 때 목록을 안 받음 (작업 023)
      if (latest && latest > readSeen(userId)) { freshListRef.current = !useReleaseNotesStore.getState().isOpen; show(latest); }
    }).catch(() => { if (alive) setList(s => ({ ...s, status: 'error' })); });
    return () => { alive = false; };
  }, [userId, show]);

  // 창을 열 때마다 목록을 새로 받는다 (같은 날 덧붙인 공지 반영)
  useEffect(() => {
    if (!isOpen) return;
    if (freshListRef.current) { freshListRef.current = false; return; }
    let alive = true;
    releaseNotesApi.list()
      .then(r => { if (alive) setList({ items: r.data, status: 'ok' }); })
      .catch(() => { if (alive) setList(s => ({ ...s, status: s.items.length ? 'ok' : 'error' })); });
    return () => { alive = false; };
  }, [isOpen]);

  const target = date ?? list.items[0]?.date ?? null;

  useEffect(() => {
    if (!isOpen || !target) return;
    let alive = true;
    releaseNotesApi.get(target)
      .then(r => {
        if (!alive) return;
        setLoaded({ date: target, note: r.data });
        if (r.data) viewedRef.current.add(target);
      })
      .catch(() => { if (alive) setLoaded({ date: target, note: null }); });
    return () => { alive = false; };
  }, [isOpen, target]);

  /** [확인]·Esc·닫기 — 가장 최근 공지 본문을 보여 줬으면 거기까지 본 것으로 기억 (불러오는 중·실패면 기억하지 않음) */
  const close = useCallback(() => {
    const latest = list.items[0]?.date;
    if (userId != null && latest && viewedRef.current.has(latest)) writeSeen(userId, latest);
    freshListRef.current = false;
    hide();
  }, [list.items, userId, hide]);

  const current = loaded && loaded.date === target ? loaded : null;
  return {
    isOpen,
    close,
    select: show,
    items: list.items,
    listStatus: list.status,
    latestDate: list.items[0]?.date ?? null,
    target,
    note: current?.note ?? null,
    noteLoading: !!target && !current,
    noteFailed: !!current && !current.note,
  };
}
