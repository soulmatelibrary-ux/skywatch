// 문의사항 상세 패널 (가운데 팝업 / 새 창 공용, TipTap 에디터, 메타데이터 편집, 드래그·리사이즈)
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useRef, useState } from 'react';
import type { Inquiry, InquiryStatus, InquiryUpdate } from '../../types/inquiry';
import type { UserSimple } from '../../services/api/usersApi';
import { inquiryApi } from '../../services/api/inquiryApi';
import { useUIStore } from '../../store/uiStore';
import { useFloatingPanel } from '../../hooks/useFloatingPanel';
import { inquiryStatusColor, inquiryStatusOptions } from '../../constants/inquiryStatus';
import { InquiryDetailMeta, type InquiryDetailDraft } from './InquiryDetailMeta';
import { InquiryEditorToolbar } from './InquiryEditorToolbar';
import { TextStyle, FontSize, Underline, Color, Highlight, TextAlign, Table, TableRow, TableHeader, TableCell, SwContrast, SwCodeBlock } from '../../lib/editorExtensions';

interface Props {
  inquiry: Inquiry | null;
  isOpen: boolean;
  onClose: () => void;
  onSave?: (updated: Inquiry) => void;
  onOpenPopup?: (id: number) => void;
  users?: UserSimple[];
  categories?: string[];
  isFullPage?: boolean;
}

const STORAGE_KEY = 'sw-inquiry-detail-state';

const STATUS_SELECT_CLS: Record<string, string> = {
  green: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300',
  blue: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-400/35 dark:bg-sky-500/15 dark:text-sky-300',
  purple: 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-400/35 dark:bg-violet-500/15 dark:text-violet-300',
  orange: 'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-400/35 dark:bg-orange-500/15 dark:text-orange-300',
  yellow: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-300',
  gray: 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

function formatContent(content: string): string {
  return content ? content.replace(/\(분석결과\)|분석결과/g, '<br>') : content;
}

function toDraft(inq: Inquiry | null): InquiryDetailDraft {
  return {
    occurred_date: inq?.occurred_date?.slice(0, 10) ?? '',
    occurred_time: inq?.occurred_time ?? '',
    controller_sector: inq?.controller_sector ?? '',
    sw_version: inq?.sw_version ?? '',
    received_by: inq?.received_by != null ? String(inq.received_by) : '',
    category: inq?.category ?? '',
    keyword: inq?.keyword ?? '',
    status: (inq?.status ?? 'in_progress') as InquiryStatus,
    completed_date: inq?.completed_date?.slice(0, 10) ?? '',
    pr_no: inq?.pr_no ?? '',
    note: inq?.note ?? '',
  };
}

export function InquiryDetailPanel({
  inquiry, isOpen, onClose, onSave, onOpenPopup, users = [], categories = [], isFullPage = false,
}: Props) {
  const [isSaving, setIsSaving] = useState(false);
  const [showMeta, setShowMeta] = useState(true);
  const [draft, setDraft] = useState<InquiryDetailDraft>(() => toDraft(inquiry));
  const [editorDirty, setEditorDirty] = useState(false);
  const baselineHtml = useRef('');
  const addToast = useUIStore((s) => s.addToast);
  const { position, size, onHeaderMouseDown, onResizeMouseDown } = useFloatingPanel(STORAGE_KEY, isFullPage, 880, 680);

  const editor = useEditor({
    enableInputRules: false,
    extensions: [
      StarterKit.configure({ underline: false, codeBlock: false }), SwCodeBlock,
      TextStyle, FontSize, Underline, Color, SwContrast,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Table.configure({ resizable: false }),
      TableRow, TableHeader, TableCell,
    ],
    content: formatContent(inquiry?.content ?? ''),
    onUpdate: ({ editor: ed }) => setEditorDirty(ed.getHTML() !== baselineHtml.current),
  });

  useEffect(() => {
    if (editor && inquiry) {
      editor.commands.setContent(formatContent(inquiry.content ?? ''));
      baselineHtml.current = editor.getHTML();
      setDraft(toDraft(inquiry));
      setEditorDirty(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, inquiry?.id, inquiry?.updated_at]);

  if (!isOpen || !inquiry) return null;

  const base = toDraft(inquiry);
  const metaDirty = (Object.keys(base) as Array<keyof InquiryDetailDraft>).some(k => draft[k] !== base[k]);
  const isDirty = editorDirty || metaDirty;

  const patchDraft = (patch: Partial<InquiryDetailDraft>) => setDraft(prev => ({ ...prev, ...patch }));

  const handleSave = async () => {
    if (!draft.occurred_date) {
      addToast('발생일자는 필수입니다.', 'error');
      return;
    }
    const payload: InquiryUpdate = {};
    if (editorDirty) payload.content = editor?.getHTML() ?? '';
    const strFields: Array<keyof InquiryDetailDraft> = [
      'occurred_date', 'occurred_time', 'controller_sector', 'sw_version', 'category', 'keyword', 'completed_date', 'pr_no', 'note',
    ];
    for (const key of strFields) {
      if (draft[key] !== base[key]) {
        (payload as Record<string, string | null>)[key] = draft[key].trim() || null;
      }
    }
    if (draft.status !== base.status) payload.status = draft.status;
    if (draft.received_by !== base.received_by) {
      payload.received_by = draft.received_by ? parseInt(draft.received_by, 10) : null;
    }
    if (Object.keys(payload).length === 0) {
      addToast('변경된 내용이 없습니다.', 'info');
      return;
    }
    try {
      setIsSaving(true);
      const resp = await inquiryApi.patch(inquiry.id, payload);
      if (editor) baselineHtml.current = editor.getHTML();
      setEditorDirty(false);
      onSave?.(resp.data.data as Inquiry);
      addToast('저장되었습니다.', 'success');
    } catch {
      addToast('저장하지 못했습니다.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const requestClose = () => {
    if (isDirty && !window.confirm('저장하지 않은 변경사항이 있습니다. 닫으시겠습니까?')) return;
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      if (!isSaving) void handleSave();
    } else if (e.key === 'Escape' && !isFullPage) {
      e.stopPropagation();
      requestClose();
    }
  };

  const statusCls = STATUS_SELECT_CLS[inquiryStatusColor(draft.status)] ?? STATUS_SELECT_CLS.gray;

  const panel = (
    <div
      onKeyDown={handleKeyDown}
      className={`flex flex-col overflow-hidden bg-white dark:bg-slate-900 v2:bg-[var(--v2-panel)] ${isFullPage ? 'h-full rounded-none shadow-none' : 'relative rounded-xl border border-slate-200/80 shadow-2xl dark:border-slate-700/80 v2:rounded-lg v2:border-[var(--v2-line)]'}`}
      style={isFullPage ? undefined : { left: `${position.x}px`, top: `${position.y}px`, width: `${size.width}px`, height: `${size.height}px`, position: 'absolute' }}
    >
      {/* 헤더 — 끌어서 창 이동 */}
      <div
        className={`flex shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-5 py-3 dark:border-slate-700 dark:bg-slate-900 v2:border-[var(--v2-line-soft)] v2:bg-[var(--v2-panel)] ${isFullPage ? '' : 'cursor-move select-none'}`}
        onMouseDown={isFullPage ? undefined : onHeaderMouseDown}
      >
        <span className="shrink-0 rounded-md bg-sky-50 px-2 py-0.5 text-[13px] font-bold tabular-nums text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
          {inquiry.inquiry_no}
        </span>
        <input
          type="text"
          aria-label="키워드"
          placeholder="키워드(제목) 입력"
          value={draft.keyword}
          onChange={e => patchDraft({ keyword: e.target.value })}
          className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1.5 py-0.5 text-[15px] font-bold text-slate-900 outline-none transition hover:border-slate-200 focus:border-sky-500 focus:bg-white dark:text-white dark:hover:border-slate-700 dark:focus:bg-slate-950"
        />
        <select
          aria-label="진행상태"
          value={draft.status}
          onChange={e => patchDraft({ status: e.target.value as InquiryStatus })}
          className={`h-[28px] shrink-0 rounded-full border px-2.5 text-[11.5px] font-semibold outline-none transition ${statusCls}`}
        >
          {inquiryStatusOptions(draft.status).map(s => (
            <option key={s.value} value={s.value} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">
              {s.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setShowMeta(v => !v)}
          className="inline-flex h-[28px] shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11.5px] font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          {showMeta ? '기본정보 접기' : '기본정보 펼치기'}
        </button>
        {!isFullPage && onOpenPopup && (
          <button
            type="button"
            onClick={() => onOpenPopup(inquiry.id)}
            title="새 창으로 열기"
            aria-label="새 창으로 열기"
            className="inline-flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-sky-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-sky-300"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </button>
        )}
        <button
          type="button"
          onClick={requestClose}
          aria-label="닫기"
          className="inline-flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* 접기/펼치기 가능한 기본정보 편집 그리드 */}
      {showMeta && (
        <InquiryDetailMeta
          draft={draft}
          onChange={patchDraft}
          users={users}
          categories={categories}
          receivedByRaw={inquiry.received_by_raw}
        />
      )}

      {/* 본문 에디터 + 비고 (본문만 독립 스크롤) */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 px-5 py-3.5">
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-slate-600 dark:text-slate-300">상세내용</span>
          </div>
          <InquiryEditorToolbar editor={editor} />
          <div className="min-h-0 flex-1 overflow-y-auto rounded-b-lg border border-slate-200 bg-white focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/15 dark:border-slate-700 dark:bg-slate-950 v2:border-[var(--v2-line)]">
            <div className="prose prose-sm max-w-none dark:prose-invert h-full">
              <EditorContent
                editor={editor}
                className="h-full p-3.5 text-[14px] leading-[1.75] text-slate-800 dark:text-slate-100 [&_.ProseMirror]:min-h-[160px] [&_.ProseMirror]:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="shrink-0">
          <label className="mb-1 block text-[11.5px] font-semibold text-slate-600 dark:text-slate-300">비고</label>
          <textarea
            value={draft.note}
            onChange={e => patchDraft({ note: e.target.value })}
            rows={2}
            placeholder="참고사항을 입력하세요"
            className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12.5px] text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 v2:rounded-md v2:border-[var(--v2-line)]"
          />
        </div>
      </div>

      {/* 푸터 */}
      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/90 px-5 py-3 dark:border-slate-700 dark:bg-slate-800/80 v2:border-[var(--v2-line-soft)] v2:bg-[var(--v2-sub)]">
        <div className="mr-auto flex items-center gap-2 text-[12px] text-slate-500 dark:text-slate-400">
          {isDirty && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              변경됨
            </span>
          )}
          <span>Ctrl+S 저장{!isFullPage ? ' · Esc 닫기' : ''}</span>
        </div>
        <button
          type="button"
          onClick={requestClose}
          className="inline-flex h-[34px] min-w-[74px] items-center justify-center rounded-lg border border-slate-200/90 bg-white px-4 text-[12.5px] font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700 v2:rounded-md"
        >
          취소
        </button>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={isSaving}
          className="inline-flex h-[34px] min-w-[84px] items-center justify-center rounded-lg bg-sky-600 px-4 text-[12.5px] font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 v2:rounded-md v2:bg-[var(--v2-accent)] v2:text-[var(--v2-accent-text)]"
        >
          {isSaving ? '저장 중...' : '저장'}
        </button>
      </div>

      {/* 리사이즈 핸들 */}
      {!isFullPage && (
        <div
          className="absolute bottom-0 right-0 flex h-5 w-5 cursor-nwse-resize items-end justify-end pr-1 pb-1"
          onMouseDown={onResizeMouseDown}
          title="드래그하여 창의 크기를 조절합니다"
        >
          <svg width="8" height="8" viewBox="0 0 8 8" className="text-slate-400">
            <path d="M1 7 L7 1 M4 7 L7 4 M7 7 L7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
      )}
    </div>
  );

  if (isFullPage) return <div className="fixed inset-0 z-50 overflow-hidden">{panel}</div>;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px]" onClick={requestClose} />
      <div className="pointer-events-none fixed inset-0 z-50 p-4 [&>*]:pointer-events-auto">
        {panel}
      </div>
    </>
  );
}
