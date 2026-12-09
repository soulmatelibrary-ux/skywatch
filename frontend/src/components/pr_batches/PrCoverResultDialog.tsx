import { useState } from 'react';
import { useEscLayer } from '../../hooks/useEscLayer';
import { toEditorHtml } from '../../utils/prRichText';
import { PR_BTN, PR_MODAL_BACKDROP, PR_MODAL_PANEL, PR_PRIMARY } from '../issues/PrSectionBar';
import { COVER_LABEL, PrCoverResultField } from './PrCoverResultField';

interface Props {
  title: string;
  initialHtml: string | null;
  onSave: (html: string | null) => Promise<boolean>;
  onClose: () => void;
}

// 검증 기록의 첫 장 검증결과만 고치는 작은 창 (엑셀로 올린 기록도 다른 칸을 건드리지 않는다).
export function PrCoverResultDialog({ title, initialHtml, onSave, onClose }: Props) {
  const [html, setHtml] = useState<string | null>(initialHtml);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  // 바깥 클릭으로는 닫지 않는다(붙여넣은 표 유실 방지). 저장(PDF 생성) 중에는 닫지 않는다.
  const close = () => { if (saving) return; if (!dirty || confirm('고친 내용이 저장되지 않습니다. 닫을까요?')) onClose(); };
  useEscLayer(close);  // 겹친 창 중 맨 위 이 창만 Esc 로 닫힌다
  const save = async () => {
    setSaving(true);
    const ok = await onSave(html);
    setSaving(false);
    if (ok) onClose();
  };

  return <div className={`${PR_MODAL_BACKDROP} z-[60]`}>
    <div role="dialog" aria-modal="true" aria-label={`${COVER_LABEL} 수정`} className={`${PR_MODAL_PANEL} max-h-[90vh] w-full max-w-2xl`}>
      <div className="border-b border-slate-200/90 bg-slate-50/85 px-5 py-3.5 dark:border-slate-700/85 dark:bg-slate-800/75 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
        <h3 className="text-[15px] font-bold text-slate-800 dark:text-slate-100">{COVER_LABEL} 수정</h3>
        <p className="mt-0.5 text-[12px] text-slate-600 dark:text-slate-400">{title} — 이 칸만 저장하고 보고서 PDF를 다시 만듭니다.</p>
      </div>
      <div className="overflow-y-auto p-5">
        <PrCoverResultField initialHtml={toEditorHtml(initialHtml)} onChange={next => { setDirty(true); setHtml(next); }} />
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-slate-200/90 bg-slate-50/70 px-5 py-3 dark:border-slate-700/85 dark:bg-slate-800/60 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
        <button type="button" onClick={close} disabled={saving} className={PR_BTN}>취소</button>
        <button type="button" onClick={() => void save()} disabled={saving || !dirty} className={PR_PRIMARY}>
          {saving ? '보고서 만드는 중…' : '저장하고 보고서 다시 만들기'}</button>
      </div>
    </div>
  </div>;
}
