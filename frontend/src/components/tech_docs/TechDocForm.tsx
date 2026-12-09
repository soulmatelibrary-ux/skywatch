import { useState, useRef } from 'react';
import type { Editor } from '@tiptap/core';
import type { CategoryTree, CreateTechDocInput, TechDocAttachment } from '../../types/techDoc';
import { PROJECT_LABELS } from '../../constants/techDocLabels';
import { CardEditor } from '../logs/CardEditor';
import { CardToolbar } from '../logs/CardToolbar';
import { techDocsApi } from '../../services/api/techDocsApi';
import { openAttachment } from '../../services/attachmentOpen';
import { V2_PANEL } from '../common/v2Styles';
import { TD_INPUT } from './TechDocBars';
import { TD_BTN_SM, TD_INPUT_LG } from './tdStyles';

interface Props {
  formData: CreateTechDocInput;
  categories: CategoryTree[];
  isLoading: boolean;
  docId?: number;
  attachments?: TechDocAttachment[];
  pendingFiles: File[];
  onUploadAttachment?: (file: File) => void;
  onDeleteAttachment?: (id: number) => void;
  onChangeField: (field: keyof CreateTechDocInput, value: string) => void;
  onPendingFilesChange: (updater: (prev: File[]) => File[]) => void;
  onPendingImageCountChange?: (count: number) => void;
}

const FIELD_CLASS = `${TD_INPUT_LG} w-full`;
const SELECT_CLASS = `${FIELD_CLASS} appearance-none pr-7 cursor-pointer`;
const LABEL_CLASS = 'mb-1 block text-[12px] font-semibold text-slate-600 dark:text-slate-300 v2:text-[var(--v2-muted)]';

function SelectChevron() {
  return (
    <svg className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400" width="10" height="10" viewBox="0 0 10 10" fill="none">
      <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function plainTextToHtml(content: string): string {
  if (!content || content.trim().startsWith('<')) return content;
  const s = content.replace(/\r\r\n\r\r\n/g, '\n\n').replace(/\r\r\n/g, '\n').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return s.split('\n\n').filter(p => p.trim()).map(p => `<p>${p.split('\n').join('<br>')}</p>`).join('');
}

export function TechDocForm({
  formData, categories,
  docId, attachments, pendingFiles, onUploadAttachment, onDeleteAttachment,
  onChangeField, onPendingFilesChange, onPendingImageCountChange,
}: Props) {
  const [editor, setEditor] = useState<Editor | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const subCategories = categories.find(c => c.project_code === formData.project_code)?.categories ?? [];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    if (docId) files.forEach(f => onUploadAttachment?.(f));
    else onPendingFilesChange(prev => [...prev, ...files]);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4 text-sm">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div>
          <label className={LABEL_CLASS}>프로젝트</label>
          <div className="relative">
            <select className={SELECT_CLASS} value={formData.project_code ?? ''}
              onChange={e => { onChangeField('project_code', e.target.value); onChangeField('category_code', ''); }}>
              <option value="">선택</option>
              {categories.map(c => <option key={c.project_code} value={c.project_code}>{PROJECT_LABELS[c.project_code] ?? c.project_code}</option>)}
            </select>
            <SelectChevron />
          </div>
        </div>
        <div>
          <label className={LABEL_CLASS}>카테고리</label>
          <div className="relative">
            <select className={SELECT_CLASS} value={formData.category_code ?? ''} onChange={e => onChangeField('category_code', e.target.value)}>
              <option value="">선택</option>
              {subCategories.map(c => <option key={c.category_code} value={c.category_code}>{c.name}</option>)}
            </select>
            <SelectChevron />
          </div>
        </div>
        <div>
          <label className={LABEL_CLASS}>키워드</label>
          <input className={FIELD_CLASS} value={formData.doc_type ?? ''} onChange={e => onChangeField('doc_type', e.target.value)} placeholder="패치, 모니터링, 장애..." />
        </div>
        <div>
          <label className={LABEL_CLASS}>작성일</label>
          <input type="date" className={`${FIELD_CLASS} tabular-nums`} value={formData.record_date ?? ''} onChange={e => onChangeField('record_date', e.target.value)} />
        </div>
      </div>

      <div>
        <label className={LABEL_CLASS}>제목 <span className="text-red-500">*</span></label>
        <input className={FIELD_CLASS} value={formData.title} onChange={e => onChangeField('title', e.target.value)} placeholder="제목을 입력하세요" />
      </div>

      <div>
        <label className={LABEL_CLASS}>요약 <span className="font-normal text-slate-500 dark:text-slate-400">— 적어 두면 의미 검색이 더 정확해집니다</span></label>
        <textarea
          className={`${TD_INPUT} h-auto w-full resize-none py-2`}
          rows={2}
          value={formData.summary ?? ''}
          onChange={e => onChangeField('summary', e.target.value)}
          placeholder="핵심 내용을 1~3줄로 요약 (벡터 검색에 활용)"
        />
      </div>

      <div>
        <label className={LABEL_CLASS}>본문 <span className="font-normal text-slate-500 dark:text-slate-400">— 표·이미지는 붙여넣거나 도구에서 넣을 수 있습니다</span></label>
        <div className={`rounded-xl border border-slate-200/90 bg-white p-2.5 dark:border-slate-700/85 dark:bg-slate-900 ${V2_PANEL}`}>
          <CardToolbar activeCardIdx={0} editor={editor} />
          <div className="mt-1.5 min-h-[280px]">
            <CardEditor
              initialContent={plainTextToHtml(formData.content ?? '')}
              onUpdate={html => onChangeField('content', html)}
              onFocus={() => {}}
              onEditor={setEditor}
              onPendingImageCountChange={onPendingImageCountChange}
            />
          </div>
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-semibold text-slate-600 dark:text-slate-300">첨부파일</span>
            {!docId && pendingFiles.length > 0 && (
              <span className="text-[12px] text-slate-500 dark:text-slate-400">(저장 시 함께 업로드됩니다)</span>
            )}
          </div>
          <button type="button" onClick={() => fileRef.current?.click()} className={TD_BTN_SM}>
            + 파일 추가
          </button>
          <input ref={fileRef} type="file" multiple className="hidden" onChange={handleFileChange} />
        </div>

        {!docId && pendingFiles.length > 0 && (
          <ul className={`divide-y divide-slate-100 rounded-xl border border-slate-200/90 bg-white dark:divide-slate-800 dark:border-slate-700/85 dark:bg-slate-900 ${V2_PANEL}`}>
            {pendingFiles.map((f, i) => {
              const size = f.size >= 1024 * 1024 ? `${(f.size / 1024 / 1024).toFixed(1)}MB` : `${(f.size / 1024).toFixed(0)}KB`;
              return (
                <li key={`${f.name}_${i}`} className="flex items-center gap-2 px-3.5 py-2">
                  <span className="min-w-0 flex-1 truncate text-[12.5px] text-slate-700 dark:text-slate-200">{f.name}</span>
                  <span className="shrink-0 text-[12px] tabular-nums text-slate-500 dark:text-slate-400">({size})</span>
                  <button type="button" onClick={() => onPendingFilesChange(prev => prev.filter((_, idx) => idx !== i))}
                    className="shrink-0 rounded px-1.5 py-0.5 text-[12px] text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/15 dark:hover:text-red-300">✕</button>
                </li>
              );
            })}
          </ul>
        )}

        {docId && (
          !attachments?.length ? (
            <p className="rounded-xl border border-dashed border-slate-200/90 px-4 py-3 text-[12.5px] text-slate-500 dark:border-slate-700/80 dark:text-slate-400 v2:rounded-md v2:border-[var(--v2-line)]">
              첨부파일 없음
            </p>
          ) : (
            <ul className={`divide-y divide-slate-100 rounded-xl border border-slate-200/90 bg-white dark:divide-slate-800 dark:border-slate-700/85 dark:bg-slate-900 ${V2_PANEL}`}>
              {attachments.map(att => (
                <li key={att.id} className="flex items-center gap-2.5 px-3.5 py-2">
                  <button
                    type="button"
                    onClick={() => void openAttachment({
                      attachmentId: att.id,
                      filename: att.original_name,
                      viewUrl: techDocsApi.getAttachmentViewUrl(att.id),
                      downloadUrl: techDocsApi.getAttachmentDownloadUrl(att.id, true),
                    })}
                    className="min-w-0 flex-1 truncate text-left text-[13px] font-medium text-blue-700 hover:underline dark:text-sky-300 v2:text-[var(--v2-accent)]"
                  >
                    {att.original_name}
                  </button>
                  <button type="button" onClick={() => { if (confirm(`"${att.original_name}"을(를) 삭제하시겠습니까?`)) onDeleteAttachment?.(att.id); }}
                    className="shrink-0 rounded-md px-2 py-0.5 text-[12px] font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/15 dark:hover:text-red-300">삭제</button>
                </li>
              ))}
            </ul>
          )
        )}
      </div>
    </div>
  );
}
