// 되돌리기 알림 (작업 024 2-4·2-7) — "문서 없이 완료로 표시했습니다. [되돌리기]" 6초. 확인창 대신(결정 7).
// 기존 알림(ToastContainer, 오른쪽 아래)과 겹치지 않게 아래 가운데. 마우스·포커스가 있는 동안 시간이 멈춘다(리뷰 F12).
import type { UndoNoticeApi } from '../../../hooks/useUndoNotice';

export function UndoToast({ api }: { api: UndoNoticeApi }) {
  const n = api.notice;
  if (!n) return null;
  return (
    <div role="status" key={n.id} onMouseEnter={api.pause} onMouseLeave={api.resume} onFocus={api.pause} onBlur={api.resume}
      className="fixed bottom-6 left-1/2 z-[210] flex max-w-[min(90vw,28rem)] -translate-x-1/2 items-center gap-3 rounded-xl bg-slate-900 px-4 py-2.5 text-[13px] font-medium text-white shadow-lg dark:bg-slate-100 dark:text-slate-900 v2:rounded-md">
      <span className="flex-1">{n.message}</span>
      {n.undo && (
        <button type="button" onClick={() => { const u = n.undo; api.clear(); u?.(); }}
          className="shrink-0 text-[13px] font-bold text-sky-300 hover:underline dark:text-blue-700">
          되돌리기
        </button>
      )}
      <button type="button" aria-label="알림 닫기" onClick={api.clear} className="shrink-0 text-[15px] leading-none opacity-70 hover:opacity-100">×</button>
    </div>
  );
}
