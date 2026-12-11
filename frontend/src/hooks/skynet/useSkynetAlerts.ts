// SkyNet 키워드 알림 상자 상태 (작업 040) — 받은 알림 쌓기(최신 위)·닫기·복원·내 종 알림 읽음, 창 제목·소리·Windows 알림.
import { useCallback, useEffect, useRef, useState } from 'react';
import { skynetApi } from '../../services/api/skynetApi';
import { useAuthStore } from '../../store/authStore';
import { useNotifStore } from '../../store/notifStore';
import type { SkynetAlert } from '../../types/skynet';
import { claimRing, closedMax, onAlert, onClosed, postClosed, takeSoundSlot } from '../../utils/skynetAlertBus';
import { SOUND_OFF_KEY, readFlag } from '../../utils/skynetAlertPrefs';
import { armChime, chimeReady, playChime } from '../../utils/skynetChime';
import { notifyAlert, winState } from '../../utils/skynetWinNotify';
import { clearTitleAlert, showTitleAlert } from '../../utils/windowTitleBlink';

const byNewest = (a: SkynetAlert, b: SkynetAlert) => b.id - a.id;

function titleLabel(list: SkynetAlert[]): string {
  const kinds = new Set(list.map(a => a.kind));
  if (kinds.size > 1) return 'SkyNet 키워드 알림';
  return kinds.has('board') ? 'SkyNet 키워드 게시글' : 'SkyNet 키워드 문서';
}

/** 이 PC 의 창 중 한 곳만, 역할마다 따로 고른다.
 *  소리: 문서만, 소리가 준비된(클릭·키 입력이 있었던) 창끼리 — 준비된 창이 없으면 생략(이 PC 소리 끔·1분 안 중복 제외).
 *  Windows 알림: 허용·켜짐 PC 의 창 하나 */
function ring(a: SkynetAlert): void {
  if (a.kind === 'docs' && !readFlag(SOUND_OFF_KEY) && chimeReady()) {
    void claimRing(a.id, 'sound').then(won => { if (won && takeSoundSlot()) playChime(); });
  }
  if (winState() === 'on') {
    void claimRing(a.id, 'win').then(won => { if (won) notifyAlert(a); });
  }
}

/** 종 알림 목록(이 창)에서도 읽음으로 — 서버는 내 것만 바꾼다 */
function markRead(ids: number[]): void {
  if (!ids.length) return;
  skynetApi.readAlerts(ids).catch(() => { /* 종 목록에서 다시 읽음 처리 가능 */ });
  const st = useNotifStore.getState();
  const now = new Date().toISOString();
  st.notifications
    .filter(n => n.type === 'skynet' && n.ref_id !== null && ids.includes(n.ref_id) && !n.read_at)
    .forEach(n => st.patchRead(n.id, now));
}

export function useSkynetAlerts() {
  const userId = useAuthStore(s => s.currentUser?.id ?? 0);
  const [strips, setStrips] = useState<SkynetAlert[]>([]);
  const ref = useRef<SkynetAlert[]>([]);
  const apply = useCallback((next: SkynetAlert[]) => {
    ref.current = next;
    setStrips(next);
    if (!next.length) clearTitleAlert();
  }, []);

  useEffect(() => {
    armChime();
    let alive = true;
    // 새로고침·새 로그인: 최근 12시간 안 내 안 읽은 알림 중 이 PC 에서 닫은 번호보다 큰 것
    skynetApi.recentAlerts().then(items => {
      if (!alive) return;
      const max = closedMax(userId);
      const known = new Set(ref.current.map(a => a.id));
      const add = items.filter(a => a.id > max && !known.has(a.id));
      if (add.length) apply([...ref.current, ...add].sort(byNewest));
    }).catch(() => { /* 복원 실패: 종 목록에는 남아 있다 */ });
    const offAlert = onAlert(a => {
      if (a.total <= 0 || a.id <= closedMax(userId) || ref.current.some(s => s.id === a.id)) return;
      const next = [a, ...ref.current].sort(byNewest);
      apply(next);
      showTitleAlert(next.reduce((n, s) => n + s.total, 0), titleLabel(next));
      ring(a);
    });
    const offClosed = onClosed(userId, max => apply(ref.current.filter(a => a.id > max)));
    // 언마운트(화면 전환·로그아웃)하면 깜빡임을 멈추고 원래 제목으로
    return () => { alive = false; offAlert(); offClosed(); clearTitleAlert(); };
  }, [apply, userId]);

  /** ✕·Esc — 상자 전체를 닫고 내 종 알림 읽음, 이 PC 다른 창 상자도 닫힘 */
  const closeAll = useCallback(() => {
    const ids = ref.current.map(a => a.id);
    if (!ids.length) return;
    postClosed(userId, Math.max(...ids));
    apply([]);
    markRead(ids);
  }, [apply, userId]);

  /** 목록에서 보기로 옮겨 간 수집분 — 그 띠만 빼고 읽음 */
  const dismiss = useCallback((id: number) => {
    apply(ref.current.filter(a => a.id !== id));
    markRead([id]);
  }, [apply]);

  return { strips, closeAll, dismiss };
}
