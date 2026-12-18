// 신규 문의사항 등록 폼 (가중치 12열 그리드 · 단축키 지원)
import { useId, useState } from 'react';
import { inquiryApi } from '../../services/api/inquiryApi';
import type { Inquiry, InquiryCreate, InquiryStatus } from '../../types/inquiry';
import { useUIStore } from '../../store/uiStore';
import { useLatestSwVersion } from '../../hooks/useLatestSwVersion';
import { INQUIRY_STATUSES } from '../../constants/inquiryStatus';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (inquiry: Inquiry) => void;
  currentDate: string;
  categories?: string[];  // 기존 카테고리 표기 (많이 쓴 순) — 입력 칸 제안
}

export function InquiryNewRow({ isOpen, onClose, onSuccess, currentDate, categories = [] }: Props) {
  const catListId = useId();
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<InquiryCreate>({
    occurred_date: currentDate,
    status: 'in_progress',
  });
  const addToast = useUIStore((s) => s.addToast);

  const resetAndClose = () => {
    setFormData({ occurred_date: currentDate, status: 'in_progress' });
    onClose();
  };

  // 열 때마다 발생버전 기본값(가장 최근 입력 버전) — 이미 쓴 값은 덮지 않는다
  useLatestSwVersion(isOpen, v => setFormData(f => (f.sw_version ? f : { ...f, sw_version: v })));

  const submitForm = async () => {
    if (!formData.occurred_date) {
      addToast('발생일자는 필수입니다.', 'error');
      return;
    }
    try {
      setIsSaving(true);
      const resp = await inquiryApi.create(formData);
      onSuccess(resp.data.data as Inquiry);
      resetAndClose();
      addToast('등록되었습니다.', 'success');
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
    if (e.key === 'Escape') resetAndClose();
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isSaving) {
      e.preventDefault();
      void submitForm();
    }
  };

  if (!isOpen) return null;

  const fieldCls = 'w-full rounded-lg border border-slate-200/90 bg-white px-2.5 py-1.5 text-[12.5px] text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]';
  const labelCls = 'mb-1 block text-[11.5px] font-semibold text-slate-600 dark:text-slate-300';

  return (
    <div
      onKeyDown={handleKeyDown}
      className="w-full rounded-xl border border-sky-200/90 bg-white p-4 shadow-sm dark:border-sky-500/35 dark:bg-slate-900 v2:rounded-lg v2:border-[var(--v2-accent)] v2:bg-[var(--v2-panel)] v2:shadow-none"
    >
      <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800 v2:border-[var(--v2-line-soft)]">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-sky-500 v2:bg-[var(--v2-accent)]" aria-hidden="true" />
          <span className="text-[13.5px] font-bold text-slate-900 dark:text-white">새 문의사항 등록</span>
          <span className="hidden text-[11.5px] text-slate-400 sm:inline">Ctrl+Enter 등록 · Esc 닫기</span>
        </div>
        <button
          type="button"
          onClick={resetAndClose}
          aria-label="입력 폼 닫기"
          className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          ×
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {/* 1행: 발생일자 · 시각 · 관제사(섹터) · 버전 · 상태 */}
        <div className="grid grid-cols-12 gap-2.5">
          <div className="col-span-6 sm:col-span-3 lg:col-span-2">
            <label className={labelCls}>발생일자 <span className="text-red-500">*</span></label>
            <input type="date" value={formData.occurred_date} required
              onChange={e => setFormData({ ...formData, occurred_date: e.target.value })}
              className={`h-[34px] tabular-nums ${fieldCls}`} />
          </div>
          <div className="col-span-6 sm:col-span-3 lg:col-span-2">
            <label className={labelCls}>시각(Z)</label>
            <input type="text" placeholder="1932z" value={formData.occurred_time || ''}
              onChange={e => setFormData({ ...formData, occurred_time: e.target.value || undefined })}
              className={`h-[34px] tabular-nums ${fieldCls}`} />
          </div>
          <div className="col-span-6 sm:col-span-4 lg:col-span-3">
            <label className={labelCls}>관제사(섹터)</label>
            <input type="text" placeholder="예: 홍길동(S1)" value={formData.controller_sector || ''}
              onChange={e => setFormData({ ...formData, controller_sector: e.target.value || undefined })}
              className={`h-[34px] ${fieldCls}`} />
          </div>
          <div className="col-span-6 sm:col-span-2 lg:col-span-2">
            <label className={labelCls}>발생버전</label>
            <input type="text" placeholder="6.5" value={formData.sw_version || ''}
              onChange={e => setFormData({ ...formData, sw_version: e.target.value || undefined })}
              className={`h-[34px] ${fieldCls}`} />
          </div>
          <div className="col-span-12 sm:col-span-4 lg:col-span-3">
            <label className={labelCls}>진행상태</label>
            <select value={formData.status || 'in_progress'}
              onChange={e => setFormData({ ...formData, status: e.target.value as InquiryStatus })}
              className={`h-[34px] ${fieldCls}`}>
              {INQUIRY_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
        </div>

        {/* 2행: 카테고리 · 키워드(넓게) · PR번호 */}
        <div className="grid grid-cols-12 gap-2.5">
          <div className="col-span-6 sm:col-span-4 lg:col-span-3">
            <label className={labelCls}>카테고리</label>
            <input type="text" placeholder="예: FPL" value={formData.category || ''} list={catListId}
              onChange={e => setFormData({ ...formData, category: e.target.value || undefined })}
              className={`h-[34px] ${fieldCls}`} />
            <datalist id={catListId}>{categories.map(c => <option key={c} value={c} />)}</datalist>
          </div>
          <div className="col-span-12 sm:col-span-5 lg:col-span-6">
            <label className={labelCls}>키워드</label>
            <input type="text" placeholder="핵심 주제 또는 제목을 입력하세요" value={formData.keyword || ''}
              onChange={e => setFormData({ ...formData, keyword: e.target.value || undefined })}
              className={`h-[34px] ${fieldCls}`} />
          </div>
          <div className="col-span-6 sm:col-span-3 lg:col-span-3">
            <label className={labelCls}>PR번호</label>
            <input type="text" placeholder="P0119" value={formData.pr_no || ''}
              onChange={e => setFormData({ ...formData, pr_no: e.target.value || undefined })}
              className={`h-[34px] font-mono ${fieldCls}`} />
          </div>
        </div>

        {/* 3행: 상세내용(2/3) + 비고(1/3) */}
        <div className="grid grid-cols-12 gap-2.5">
          <div className="col-span-12 md:col-span-8">
            <label className={labelCls}>상세내용</label>
            <textarea value={formData.content || ''} rows={3} placeholder="문의 및 조치 내용을 입력하세요"
              onChange={e => setFormData({ ...formData, content: e.target.value || undefined })}
              className={`${fieldCls} resize-y`} />
          </div>
          <div className="col-span-12 md:col-span-4">
            <label className={labelCls}>비고</label>
            <textarea value={formData.note || ''} rows={3} placeholder="참고사항"
              onChange={e => setFormData({ ...formData, note: e.target.value || undefined })}
              className={`${fieldCls} resize-y`} />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800 v2:border-[var(--v2-line-soft)]">
          <button type="button" onClick={resetAndClose} disabled={isSaving}
            className="inline-flex h-[34px] min-w-[74px] items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-[12.5px] font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 v2:rounded-md">
            취소
          </button>
          <button type="submit" disabled={isSaving}
            className="inline-flex h-[34px] min-w-[88px] items-center justify-center rounded-lg bg-sky-600 px-4 text-[12.5px] font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 v2:rounded-md v2:bg-[var(--v2-accent)] v2:text-[var(--v2-accent-text)]">
            {isSaving ? '등록 중...' : '등록'}
          </button>
        </div>
      </form>
    </div>
  );
}
