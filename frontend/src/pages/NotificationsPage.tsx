import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogQuickViewModal } from '../components/notifications/LogQuickViewModal';
import { TaskQuickViewModal } from '../components/notifications/TaskQuickViewModal';
import { CardPreviewModal } from '../components/logs/CardPreviewModal';
import { NotificationCenter } from '../components/notifications/NotificationCenter';
import { useNotifications } from '../hooks/useNotifications';
import { apiClient } from '../services/api/client';
import { notificationApi } from '../services/api/notificationApi';
import { useNotifStore } from '../store/notifStore';
import { openLogPopup } from '../utils/openLogPopup';
import type { ApiResponse, Pagination } from '../types';
import type { Notification } from '../types/notification';

function getOneMonthAgoToTodayRange(): { from: string; to: string } {
  const end = new Date();
  const start = new Date();
  start.setMonth(start.getMonth() - 1);
  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  return {
    from: formatDate(start),
    to: formatDate(end),
  };
}

export function NotificationsPage() {
  const { markRead, markAllRead, deleteNotif, deleteRead } = useNotifications();
  const unreadCount = useNotifStore(s => s.unreadCount);
  const navigate = useNavigate();
  const [previewLogId, setPreviewLogId] = useState<number | null>(null);
  const [previewTaskId, setPreviewTaskId] = useState<number | null>(null);
  const [previewCardId, setPreviewCardId] = useState<number | null>(null);

  const defaultRange = getOneMonthAgoToTodayRange();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [dateFrom, setDateFrom] = useState(defaultRange.from);
  const [dateTo, setDateTo] = useState(defaultRange.to);
  const [appliedDateFrom, setAppliedDateFrom] = useState(defaultRange.from);
  const [appliedDateTo, setAppliedDateTo] = useState(defaultRange.to);

  const fetchPage = useCallback(async (p: number, query: string, from: string, to: string) => {
    const res = await notificationApi.list({ page: p, perPage: 20, q: query, dateFrom: from || undefined, dateTo: to || undefined });
    setNotifications(res.data.data ?? []);
    setPagination(res.data.pagination ?? null);
  }, []);

  useEffect(() => { void fetchPage(page, q, appliedDateFrom, appliedDateTo); }, [page, q, appliedDateFrom, appliedDateTo, fetchPage]);

  // 일괄 확인 완료 — 서버·종 숫자와 이 화면 목록을 함께 확인 처리
  // 안 읽은 알림이 다음 쪽·기간 밖에 있어도 보이도록 전체 수(종 숫자)와 큰 쪽을 쓴다
  const pageUnread = Math.max(notifications.filter(n => !n.read_at).length, unreadCount);
  const handleReadAll = async () => {
    await markAllRead();
    const now = new Date().toISOString();
    setNotifications(prev => prev.map(n => (n.read_at ? n : { ...n, read_at: now })));
  };

  const handleSearch = () => {
    setPage(1);
    setQ(searchInput);
    setAppliedDateFrom(dateFrom);
    setAppliedDateTo(dateTo);
  };

  const resolveCommentLogId = async (commentId: number): Promise<number | null> => {
    try {
      const res = await apiClient.get<ApiResponse<{ log_id: number; is_deleted: boolean }>>(
        `/comments/${commentId}/log-id`
      );
      return res.data.data?.log_id ?? null;
    } catch {
      return null;
    }
  };

  const handleOpen = async (notif: Notification) => {
    if ((notif.type === 'task' || notif.ref_type === 'task') && notif.ref_id) {
      if (!notif.read_at) await markRead(notif.id);
      setPreviewTaskId(notif.ref_id);
      return;
    }

    if ((notif.type === 'card' || notif.type === 'card_edited') && notif.ref_type === 'card' && notif.ref_id) {
      if (!notif.read_at) await markRead(notif.id);
      setPreviewCardId(notif.ref_id);
      return;
    }

    // 일지 알림은 알림 화면을 그대로 두고 일지 보기 창만 연다
    if (notif.ref_type === 'comment' && notif.ref_id) {
      const logId = await resolveCommentLogId(notif.ref_id);
      if (logId) {
        openLogPopup(logId);
        if (!notif.read_at) await handleRead(notif.id);
        return;
      }
    }

    if (notif.ref_type === 'log' && notif.ref_id) {
      openLogPopup(notif.ref_id); // 창부터 열어 팝업 차단을 피한다
      if (!notif.read_at) await handleRead(notif.id);
      return;
    }

    navigate('/notifications');
  };

  const handlePreviewLog = async (notif: Notification) => {
    if (!notif.ref_id) return;
    if (!notif.read_at) await markRead(notif.id);

    if (notif.ref_type === 'comment') {
      const logId = await resolveCommentLogId(notif.ref_id);
      if (logId) setPreviewLogId(logId);
      return;
    }
    if (notif.ref_type === 'log') {
      setPreviewLogId(notif.ref_id);
    }
  };

  const handleRead = async (id: number) => {
    await markRead(id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read_at: new Date().toISOString() } : n));
  };

  const handleDelete = async (id: number) => {
    await deleteNotif(id);
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const handleDeleteRead = async () => {
    if (!window.confirm('읽은 알림을 모두 삭제하시겠습니까?')) return;
    await deleteRead();
    setNotifications(prev => prev.filter(n => !n.read_at));
  };

  return (
    <>
      <div className="h-full bg-[#F3F6F9] dark:bg-[#0B1524] p-3.5 v2:bg-[var(--v2-bg)] v2:p-4">
        <div className="mx-auto flex h-full max-w-[1440px] flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-slate-700/85 dark:bg-slate-900 dark:shadow-none v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:shadow-none">
          <div className="flex min-h-[48px] items-center justify-between border-b border-slate-200/90 bg-slate-50/90 px-5 py-2.5 dark:border-slate-700/85 dark:bg-slate-800/85 v2:border-[var(--v2-line-soft)] v2:bg-[var(--v2-panel)]">
            <div className="flex items-center gap-2.5">
              <h1 className="text-[15px] font-bold tracking-[-0.01em] text-slate-800 dark:text-slate-100 leading-none">알림</h1>
              <span className="rounded-full border border-slate-200/90 bg-white px-2.5 py-0.5 text-[11.5px] font-semibold tabular-nums text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                총 {pagination?.total ?? notifications.length}건
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleReadAll}
                disabled={pageUnread === 0 && unreadCount === 0}
                className="inline-flex h-[32px] items-center rounded-lg bg-blue-600 px-3.5 text-[12.5px] font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:border disabled:border-slate-200 disabled:bg-white disabled:text-slate-400 disabled:shadow-none disabled:cursor-default dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 dark:disabled:border-slate-700 dark:disabled:bg-slate-900 dark:disabled:text-slate-500"
              >
                {pageUnread > 0 ? `모두 확인 완료 (${pageUnread})` : '모두 확인 완료'}
              </button>
              <button
                onClick={handleDeleteRead}
                className="inline-flex h-[32px] items-center rounded-lg border border-red-200/90 bg-white px-3 text-[12.5px] font-semibold text-red-700 transition hover:bg-red-50 dark:border-red-400/35 dark:bg-slate-900 dark:text-red-300 dark:hover:bg-red-500/15"
              >
                읽은 알림 삭제
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-5">
            <NotificationCenter
              notifications={notifications}
              pagination={pagination}
              page={page}
              searchInput={searchInput}
              onSearchChange={setSearchInput}
              onSearch={handleSearch}
              onPageChange={setPage}
              onRead={handleRead}
              onOpen={handleOpen}
              onPreviewLog={handlePreviewLog}
              onDelete={handleDelete}
              dateFrom={dateFrom}
              dateTo={dateTo}
              onDateFromChange={setDateFrom}
              onDateToChange={setDateTo}
            />
          </div>
        </div>
      </div>

      <LogQuickViewModal
        logId={previewLogId}
        onClose={() => setPreviewLogId(null)}
      />
      <TaskQuickViewModal
        taskId={previewTaskId}
        onClose={() => setPreviewTaskId(null)}
      />
      {previewCardId !== null && (
        <CardPreviewModal
          cardId={previewCardId}
          onClose={() => setPreviewCardId(null)}
        />
      )}
    </>
  );
}
