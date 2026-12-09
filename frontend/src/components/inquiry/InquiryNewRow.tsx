// 신규 문의사항 입력 폼
import { useState } from 'react';
import { inquiryApi } from '../../services/api/inquiryApi';
import type { InquiryCreate, Inquiry } from '../../types/inquiry';
import { useUIStore } from '../../store/uiStore';
import { useLatestSwVersion } from '../../hooks/useLatestSwVersion';

interface Props {
  onSuccess: (inquiry: Inquiry) => void;
  currentDate: string;
}

export function InquiryNewRow({ onSuccess, currentDate }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<InquiryCreate>({
    occurred_date: currentDate,
    status: 'in_progress',
  });
  const addToast = useUIStore((s) => s.addToast);
  // 취소·× 로 닫으면 쓰던 값을 버린다(다시 열면 발생버전 기본값을 새로 채움)
  const closeForm = () => { setFormData({ occurred_date: currentDate, status: 'in_progress' }); setIsOpen(false); };
  // 열 때마다 발생버전 기본값(가장 최근 입력 버전) — 이미 쓴 값은 덮지 않는다
  useLatestSwVersion(isOpen, v => setFormData(f => (f.sw_version ? f : { ...f, sw_version: v })));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.occurred_date) {
      addToast('발생일자는 필수입니다', 'error');
      return;
    }

    try {
      setIsSaving(true);
      const resp = await inquiryApi.create(formData);
      onSuccess(resp.data.data as Inquiry);
      setFormData({ occurred_date: currentDate, status: 'in_progress' });
      setIsOpen(false);
      addToast('등록되었습니다', 'success');
    } catch (error) {
      console.error('Inquiry creation failed:', error);
      const msg = error instanceof Error ? error.message : '등록 실패';
      addToast(msg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex h-[34px] min-w-[116px] items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3.5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 v2:rounded-md v2:bg-[var(--v2-accent)] v2:text-[var(--v2-accent-text)]"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
        새 문의사항
      </button>
    );
  }

  const fieldCls = 'w-full rounded-lg border border-slate-200/90 bg-white px-2.5 py-1.5 text-[13px] text-slate-800 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';
  const labelCls = 'block mb-1 text-[12px] font-semibold text-slate-600 dark:text-slate-300';

  return (
    <div className="w-full rounded-xl border border-sky-200 bg-white p-4 shadow-sm dark:border-sky-500/35 dark:bg-slate-900 v2:rounded-lg">
      <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
        <span className="text-[13.5px] font-bold text-slate-800 dark:text-slate-100">새 문의사항 등록</span>
        <button
          type="button"
          onClick={closeForm}
          aria-label="입력 폼 닫기"
          className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          ×
        </button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Row 1: 6열 */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <div>
            <label className={labelCls}>발생일자 <span className="text-red-500">*</span></label>
            <input type="date" value={formData.occurred_date}
              onChange={e => setFormData({ ...formData, occurred_date: e.target.value })}
              required className={`h-[34px] ${fieldCls}`} />
          </div>
          <div>
            <label className={labelCls}>시간(z)</label>
            <input type="text" placeholder="1932z" value={formData.occurred_time || ''}
              onChange={e => setFormData({ ...formData, occurred_time: e.target.value || undefined })}
              className={`h-[34px] ${fieldCls}`} />
          </div>
          <div>
            <label className={labelCls}>관제사(섹터)</label>
            <input type="text" value={formData.controller_sector || ''}
              onChange={e => setFormData({ ...formData, controller_sector: e.target.value || undefined })}
              className={`h-[34px] ${fieldCls}`} />
          </div>
          <div>
            <label className={labelCls}>발생버전</label>
            <input type="text" placeholder="6.5" value={formData.sw_version || ''}
              onChange={e => setFormData({ ...formData, sw_version: e.target.value || undefined })}
              className={`h-[34px] ${fieldCls}`} />
          </div>
          <div>
            <label className={labelCls}>카테고리</label>
            <input type="text" value={formData.category || ''}
              onChange={e => setFormData({ ...formData, category: e.target.value || undefined })}
              className={`h-[34px] ${fieldCls}`} />
          </div>
          <div>
            <label className={labelCls}>키워드</label>
            <input type="text" value={formData.keyword || ''}
              onChange={e => setFormData({ ...formData, keyword: e.target.value || undefined })}
              className={`h-[34px] ${fieldCls}`} />
          </div>
        </div>

        {/* Row 2: 상세내용 + 비고 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div>
            <label className={labelCls}>상세내용</label>
            <textarea value={formData.content || ''}
              onChange={e => setFormData({ ...formData, content: e.target.value || undefined })}
              placeholder="상세 내용" rows={2} className={`${fieldCls} resize-none`} />
          </div>
          <div>
            <label className={labelCls}>비고</label>
            <textarea value={formData.note || ''}
              onChange={e => setFormData({ ...formData, note: e.target.value || undefined })}
              placeholder="참고사항" rows={2} className={`${fieldCls} resize-none`} />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
          <button type="button" onClick={closeForm} disabled={isSaving}
            className="inline-flex h-[34px] min-w-[74px] items-center justify-center px-3.5 text-[12.5px] font-semibold border border-slate-200 rounded-lg bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">
            취소
          </button>
          <button type="submit" disabled={isSaving}
            className="inline-flex h-[34px] min-w-[88px] items-center justify-center rounded-lg bg-sky-600 px-4 text-[12.5px] font-semibold text-white hover:bg-sky-700 disabled:opacity-50 transition dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 v2:bg-[var(--v2-accent)] v2:text-[var(--v2-accent-text)]">
            {isSaving ? '등록 중...' : '등록'}
          </button>
        </div>
      </form>
    </div>
  );
}
