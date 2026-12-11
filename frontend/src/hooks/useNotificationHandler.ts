// 알림 클릭 시 해당 페이지로 이동하는 훅
import { useNavigate } from 'react-router-dom';
import type { Notification } from '../types/notification';
import type { ApiResponse } from '../types';
import { cardApi } from '../services/api/logApi';
import { apiClient } from '../services/api/client';
import { openLogPopup } from '../utils/openLogPopup';

export function useNotificationHandler() {
  const navigate = useNavigate();

  const handleOpen = async (notif: Notification) => {
    // SkyNet 키워드 알림 (작업 040) — 그 수집분을 SkyNet 목록 위에 모아 보여 준다
    if (notif.type === 'skynet' && notif.ref_id) {
      navigate(`/skynet/${notif.ref_type === 'skynet_board' ? 'board' : 'dashboard'}?alert=${notif.ref_id}`);
      return;
    }
    if ((notif.type === 'task' || notif.ref_type === 'task') && notif.ref_id) {
      navigate(`/tasks?openTaskId=${notif.ref_id}`);
      return;
    }
    if (notif.type === 'task' || notif.ref_type === 'task') {
      navigate('/tasks');
      return;
    }

    if ((notif.type === 'card' || notif.type === 'card_edited') && notif.ref_type === 'card' && notif.ref_id) {
      try {
        const res = await cardApi.get(notif.ref_id);
        const logId = res.data.data?.log_id;
        if (logId) {
          // 일지 알림은 뒤 화면을 바꾸지 않고 일지 보기 창만 연다
          openLogPopup(logId, notif.ref_id);
          return;
        }
      } catch {
        // fall through
      }
    }

    if (notif.ref_type === 'comment' && notif.ref_id) {
      try {
        const res = await apiClient.get<ApiResponse<{ log_id: number }>>(`/comments/${notif.ref_id}/log-id`);
        const logId = res.data.data?.log_id;
        if (logId) {
          openLogPopup(logId);
          return;
        }
      } catch {
        // fall through
      }
    }

    if (notif.ref_type === 'log' && notif.ref_id) {
      openLogPopup(notif.ref_id);
      return;
    }

    navigate('/notifications');
  };

  return { handleOpen };
}
