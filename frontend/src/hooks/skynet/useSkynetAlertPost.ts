// 알림 상자의 게시글 줄 → 기존 게시글 상세 창 (작업 040). 게시글 본문은 알림 자료에 없어 그 수집분을 한 번 불러온다.
import { useCallback, useRef, useState } from 'react';
import { skynetApi } from '../../services/api/skynetApi';
import { useUIStore } from '../../store/uiStore';
import type { SkynetAlertDetail, SkynetBoardPost } from '../../types/skynet';

export function useSkynetAlertPost() {
  const [open, setOpen] = useState<{ post: SkynetBoardPost; directUrl: string | null } | null>(null);
  const cache = useRef(new Map<number, SkynetAlertDetail>());

  const show = useCallback(async (alertId: number, atclId: string) => {
    try {
      let d = cache.current.get(alertId);
      if (!d) {
        d = await skynetApi.alertDetail(alertId);
        cache.current.set(alertId, d);
      }
      const post = d.posts.find(p => p.atcl_id === atclId);
      if (!post) {
        useUIStore.getState().addToast('이 게시글은 목록에서 빠졌습니다.', 'error');
        return;
      }
      setOpen({ post, directUrl: d.board_direct_url ? `${d.board_direct_url}&atclId=${encodeURIComponent(post.atcl_id)}` : null });
    } catch {
      useUIStore.getState().addToast('게시글을 불러오지 못했습니다.', 'error');
    }
  }, []);

  return { open, show, close: () => setOpen(null) };
}
