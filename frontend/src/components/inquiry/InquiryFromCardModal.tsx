// 카드에서 문의사항 자동등록 모달 (드래그·리사이즈·위치저장 지원)
import { useState } from 'react';
import type { LogCard } from '../../types/log';
import { inquiryApi } from '../../services/api/inquiryApi';
import { useUIStore } from '../../store/uiStore';
import { useAuthStore } from '../../store/authStore';
import { useLatestSwVersion } from '../../hooks/useLatestSwVersion';
import { useFloatingPanel } from '../../hooks/useFloatingPanel';

interface Props {
  card: LogCard;
  logDate: string;
  onClose: () => void;
  onSuccess?: () => void;
}

const STORE_KEY = 'inquiry_from_card_modal_v2';

export function InquiryFromCardModal({ card, logDate, onClose, onSuccess }: Props) {
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    occurred_time: '',
    controller_sector: '',
    sw_version: '',
    pr_no: '',
    note: '',
    content_additional: '',  // 카드 본문은 저장 때 자동으로 들어가므로 여기는 덧붙일 내용만
  });
  const addToast = useUIStore((s) => s.addToast);
  const { currentUser } = useAuthStore();
  const { position, size, onHeaderMouseDown, onResizeMouseDown } = useFloatingPanel(STORE_KEY, false, 720, 560);

  // 발생버전 기본값 = 가장 최근에 입력된 버전 (이미 쓴 값은 덮지 않음)
  useLatestSwVersion(true, v => setFormData(f => (f.sw_version ? f : { ...f, sw_version: v })));

  const submitForm = async () => {
    try {
      setIsSaving(true);
      const fullContent = [card.content, formData.content_additional].filter(Boolean).join('<br><br>');
      await inquiryApi.create({
        occurred_date: logDate,
        occurred_time: formData.occurred_time || undefined,
        controller_sector: formData.controller_sector || undefined,
        sw_version: formData.sw_version || undefined,
        received_by: currentUser?.id,
        category: card.category_name || undefined,
        keyword: card.title,
        content: fullContent || undefined,
        status: 'in_progress',
        pr_no: formData.pr_no || undefined,
        note: formData.note || undefined,
        card_id: card.id,
      });
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Inquiry creation failed:', error);
      addToast(error instanceof Error ? error.message : '등록하지 못했습니다.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitForm();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isSaving) {
      e.preventDefault();
      void submitForm();
    }
  };

  const field = 'w-full rounded-lg border border-slate-200/90 bg-white px-2.5 py-1.5 text-[12.5px] text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 v2:rounded-md v2:border-[var(--v2-line)]';
  const label = 'mb-1 block text-[11.5px] font-semibold text-slate-600 dark:text-slate-300';

  return (
    <>
      {/* 배경 — 클릭해도 실수로 닫히지 않음 */}
      <div className="fixed inset-0 z-[410] bg-black/45 backdrop-blur-[1px]" />
      <div
        onKeyDown={handleKeyDown}
        style={{ position: 'fixed', left: position.x, top: position.y, width: size.width, height: size.height, zIndex: 411 }}
        className="flex flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xl dark:border-slate-700/80 dark:bg-slate-900 v2:rounded-lg v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]"
      >
        {/* 헤더 — 드래그 핸들 */}
        <div
          className="flex shrink-0 cursor-move select-none items-center justify-between border-b border-slate-200 bg-white px-5 py-3 dark:border-slate-700 dark:bg-slate-900 v2:border-[var(--v2-line-soft)]"
          onMouseDown={onHeaderMouseDown}
        >
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-sky-500 v2:bg-[var(--v2-accent)]" aria-hidden="true" />
            <h2 className="text-[14.5px] font-bold text-slate-900 dark:text-white">카드에서 문의사항 등록</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="inline-flex h-[28px] w-[28px] items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 스크롤 본문 */}
        <form id="inquiry-from-card-form" onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-5">
          {/* 카드에서 자동 연결된 정보 요약 */}
          <div className="shrink-0 rounded-lg border border-sky-200/80 bg-sky-50/60 px-3.5 py-2.5 dark:border-sky-500/25 dark:bg-sky-500/10 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-600 dark:text-slate-300">
              <span>발생일 <strong className="ml-1 font-semibold tabular-nums text-slate-800 dark:text-slate-100">{logDate}</strong></span>
              <span>접수자 <strong className="ml-1 font-semibold text-slate-800 dark:text-slate-100">{currentUser?.name || '-'}</strong></span>
              <span>카테고리 <strong className="ml-1 font-semibold text-slate-800 dark:text-slate-100">{card.category_name || '-'}</strong></span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-2 border-t border-sky-200/60 pt-1.5 dark:border-sky-500/20 v2:border-[var(--v2-line-soft)]">
              <span className="shrink-0 text-[11.5px] font-semibold text-sky-700 dark:text-sky-300">키워드</span>
              <span className="min-w-0 truncate text-[13px] font-bold text-slate-900 dark:text-white" title={card.title}>{card.title}</span>
            </div>
          </div>

          {/* 추가 입력 메타 — 4열 */}
          <div className="grid shrink-0 grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div>
              <label className={label}>시각(Z)</label>
              <input type="text" placeholder="1932z" value={formData.occurred_time}
                onChange={e => setFormData({ ...formData, occurred_time: e.target.value })}
                className={`h-[34px] tabular-nums ${field}`} />
            </div>
            <div>
              <label className={label}>관제사(섹터)</label>
              <input type="text" placeholder="예: 홍길동(S1)" value={formData.controller_sector}
                onChange={e => setFormData({ ...formData, controller_sector: e.target.value })}
                className={`h-[34px] ${field}`} />
            </div>
            <div>
              <label className={label}>발생버전</label>
              <input type="text" placeholder="6.5" value={formData.sw_version}
                onChange={e => setFormData({ ...formData, sw_version: e.target.value })}
                className={`h-[34px] ${field}`} />
            </div>
            <div>
              <label className={label}>PR번호</label>
              <input type="text" placeholder="P0119" value={formData.pr_no}
                onChange={e => setFormData({ ...formData, pr_no: e.target.value })}
                className={`h-[34px] font-mono ${field}`} />
            </div>
          </div>

          <div className="flex min-h-[120px] flex-1 flex-col">
            <label className={label}>추가 내용</label>
            <textarea value={formData.content_additional}
              onChange={e => setFormData({ ...formData, content_additional: e.target.value })}
              placeholder="카드 본문은 자동으로 들어갑니다. 덧붙일 내용만 적으세요 (비워 두어도 됩니다)."
              className={`${field} min-h-[100px] flex-1 resize-none`} />
          </div>

          <div className="shrink-0">
            <label className={label}>비고</label>
            <textarea value={formData.note} rows={2} placeholder="참고사항"
              onChange={e => setFormData({ ...formData, note: e.target.value })}
              className={`${field} resize-none`} />
          </div>
        </form>

        {/* 고정 푸터 */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/90 px-5 py-3 dark:border-slate-700 dark:bg-slate-800/80 v2:border-[var(--v2-line-soft)] v2:bg-[var(--v2-sub)]">
          <span className="mr-auto text-[12px] text-slate-500 dark:text-slate-400">Ctrl+Enter 등록 · Esc 닫기</span>
          <button type="button" onClick={onClose} disabled={isSaving}
            className="inline-flex h-[34px] min-w-[74px] items-center justify-center rounded-lg border border-slate-200/90 bg-white px-4 text-[12.5px] font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700 v2:rounded-md">
            취소
          </button>
          <button type="submit" form="inquiry-from-card-form" disabled={isSaving}
            className="inline-flex h-[34px] min-w-[84px] items-center justify-center rounded-lg bg-sky-600 px-4 text-[12.5px] font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 v2:rounded-md v2:bg-[var(--v2-accent)] v2:text-[var(--v2-accent-text)]">
            {isSaving ? '등록 중...' : '등록'}
          </button>
        </div>

        {/* 리사이즈 핸들 */}
        <div
          className="absolute bottom-0 right-0 flex h-5 w-5 cursor-nwse-resize items-end justify-end pr-1 pb-1"
          onMouseDown={onResizeMouseDown}
          title="드래그하여 창의 크기를 조절합니다"
        >
          <svg width="8" height="8" viewBox="0 0 8 8" className="text-slate-400">
            <path d="M1 7 L7 1 M4 7 L7 4 M7 7 L7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    </>
  );
}
