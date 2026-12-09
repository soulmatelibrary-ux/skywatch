import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CategoryTree, TechDocDetail } from '../../types/techDoc';
import { techDocsApi } from '../../services/api/techDocsApi';
import { PROJECT_LABELS } from '../../constants/techDocLabels';
import { openAttachment } from '../../services/attachmentOpen';
import { injectTechDocLinks } from '../../utils/logLinkUtils';
import { TechDocPreviewModal } from './TechDocPreviewModal';
import { RichContentView } from '../common/RichContentView';
import { V2_PANEL } from '../common/v2Styles';
import { TD_BTN_SM } from './tdStyles';
import { DocLinkedSets } from './changesets/DocLinkedSets';

const fallbackCopy = (text: string) => {
  const el = document.createElement('textarea');
  el.value = text;
  el.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
  document.body.appendChild(el);
  el.focus();
  el.select();
  try { document.execCommand('copy'); } catch { /* 복사 실패는 무시 */ }
  document.body.removeChild(el);
};

interface Props {
  doc: TechDocDetail | null;
  isLoading: boolean;
  categories: CategoryTree[];
  onUploadAttachment: (file: File) => void;
  onDeleteAttachment: (id: number) => void;
  onOpenSet?: (id: number) => void;
  onCreateSet?: (docId: number) => void;
}

export function TechDocDetailPanel({ doc, isLoading, categories, onUploadAttachment, onDeleteAttachment, onOpenSet, onCreateSet }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const [previewDocId, setPreviewDocId] = useState<number | null>(null);

  const handleContentClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const a = (e.target as HTMLElement).closest('a.sw-td-link');
    if (!a) return;
    e.preventDefault();
    const id = a.getAttribute('data-techdoc-id');
    if (id) setPreviewDocId(Number(id));
  };

  const copyRef = () => {
    if (!doc) return;
    const text = `#TD:${doc.id}`;
    if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    else fallbackCopy(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (isLoading) return <div className="flex flex-1 items-center justify-center text-[13px] text-slate-500 dark:text-slate-400">불러오는 중…</div>;
  if (!doc) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-1 text-center">
        <p className="text-[14.5px] font-semibold text-slate-600 dark:text-slate-300">왼쪽 목록에서 문서를 선택하세요.</p>
        <p className="text-[12px] text-slate-500 dark:text-slate-400">본문의 #TD:번호를 누르면 해당 문서를 바로 볼 수 있습니다.</p>
      </div>
    );
  }

  const catNameMap = new Map<string, string>();
  for (const tree of categories) for (const cat of tree.categories) catNameMap.set(cat.category_code, cat.name);

  const projectName = doc.project_code ? (PROJECT_LABELS[doc.project_code] ?? doc.project_code) : null;
  const categoryName = doc.category_code ? (catNameMap.get(doc.category_code) ?? doc.category_code) : null;
  const firstPdfAtt = (doc.project_code === 'SKYLINE' || doc.project_code === 'SKYLINE-1')
    ? doc.attachments.find(a => /\.pdf$/i.test(a.original_name))
    : null;

  const meta: [string, string | null | undefined][] = [
    ['작성일', doc.record_date],
    ['작성자', doc.author_name || '관리자'],
    ['프로젝트', projectName],
    ['분류', categoryName],
    ['키워드', doc.doc_type],
    ['버전', doc.adapt_version],
    ['서비스일자', doc.service_date],
    ['최종 수정', doc.last_edited_by_name],
  ];

  return (
    <div className="sw-td-print-area flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4 text-[14px]">
      <header className="@container">
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          <span className="sw-print-hide rounded-md bg-blue-50 px-2 py-0.5 text-[11.5px] font-bold tabular-nums text-blue-700 dark:bg-sky-500/15 dark:text-sky-300 v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]">
            #TD:{doc.id}
          </span>
          {projectName && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11.5px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300 v2:bg-[var(--v2-sub)] v2:text-[var(--v2-text)]">
              {projectName}
            </span>
          )}
          {categoryName && (
            <span className="rounded-md border border-slate-200/90 bg-white px-2 py-0.5 text-[11.5px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:text-[var(--v2-muted)]">
              {categoryName}
            </span>
          )}
          <span className="flex-1" />
          <span className="sw-print-only hidden shrink-0 text-[12px] font-semibold tabular-nums text-slate-500">#TD:{doc.id}</span>
          <button
            type="button"
            onClick={copyRef}
            title="다른 글에 붙여 넣으면 이 문서로 연결됩니다"
            className={`sw-print-hide tabular-nums ${
              copied
                ? 'inline-flex h-[28px] px-2.5 text-[12px] items-center justify-center rounded-lg border border-emerald-300 bg-emerald-50 font-semibold text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                : TD_BTN_SM
            }`}
          >
            {copied ? '번호 복사됨' : `#TD:${doc.id} 복사`}
          </button>
        </div>

        <h2 className="text-[18px] font-bold leading-snug text-slate-900 dark:text-slate-100 v2:text-[var(--v2-text)]">
          {doc.title || '(제목 없음)'}
        </h2>

        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl border border-slate-200/90 bg-slate-50/80 px-4 py-2.5 text-[12.5px] @min-[520px]:grid-cols-[auto_1fr_auto_1fr] dark:border-slate-700/80 dark:bg-slate-800/60 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
          {meta.filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="font-medium text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]">{k}</dt>
              <dd className="truncate font-medium text-slate-800 dark:text-slate-200 v2:text-[var(--v2-text)]">{v}</dd>
            </div>
          ))}
        </dl>

        {onOpenSet && onCreateSet && <DocLinkedSets docId={doc.id} docTitle={doc.title || '제목 없음'} onOpenSet={onOpenSet} onCreateSet={onCreateSet} />}
      </header>

      {firstPdfAtt && (
        <div className="sw-print-hide flex shrink-0 flex-col">
          <div className="mb-1.5 flex items-center gap-2">
            <span className="h-[7px] w-[7px] rounded-xs bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]" />
            <p className="text-[12.5px] font-bold text-slate-700 dark:text-slate-200">PDF 미리보기</p>
            <span className="truncate text-[12px] text-slate-500 dark:text-slate-400">{firstPdfAtt.original_name}</span>
          </div>
          <iframe
            src={techDocsApi.getAttachmentViewUrl(firstPdfAtt.id)}
            className="h-[70vh] min-h-[400px] w-full shrink-0 rounded-xl border border-slate-200/90 bg-slate-50 dark:border-slate-700/85 dark:bg-slate-900 v2:rounded-md v2:border-[var(--v2-line)]"
            title={firstPdfAtt.original_name}
          />
        </div>
      )}

      {doc.content && (
        <section className={`sw-td-content-sec rounded-xl border border-slate-200/90 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-700/85 dark:bg-slate-900 dark:shadow-none ${V2_PANEL}`}>
          <RichContentView
            content={doc.content}
            transform={injectTechDocLinks}
            onClick={handleContentClick}
            className="text-[15px] leading-[1.85] text-slate-800 dark:text-slate-200"
          />
        </section>
      )}

      {doc.reference && (
        <section className="rounded-xl border border-slate-200/90 bg-slate-50/70 px-4 py-3 dark:border-slate-700/80 dark:bg-slate-800/50 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
          <h3 className="mb-1 text-[12px] font-bold text-slate-600 dark:text-slate-300 v2:text-[var(--v2-muted)]">참조</h3>
          <p className="whitespace-pre-wrap text-[13px] text-slate-700 dark:text-slate-200">{doc.reference}</p>
        </section>
      )}

      <section className={doc.attachments.length === 0 ? 'sw-print-hide' : ''}>
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-[7px] w-[7px] rounded-xs bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]" />
            <h3 className="text-[13px] font-bold text-slate-700 dark:text-slate-200">첨부파일</h3>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {doc.attachments.length}
            </span>
          </div>
          <button type="button" onClick={() => fileInputRef.current?.click()} className={`sw-print-hide ${TD_BTN_SM}`}>
            + 파일 올리기
          </button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={e => {
              const f = e.target.files?.[0];
              if (f) { onUploadAttachment(f); if (fileInputRef.current) fileInputRef.current.value = ''; }
            }}
          />
        </div>

        {doc.attachments.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200/90 px-4 py-3 text-[12.5px] text-slate-500 dark:border-slate-700/80 dark:text-slate-400 v2:rounded-md v2:border-[var(--v2-line)]">
            첨부파일이 없습니다.
          </p>
        ) : (
          <ul className={`divide-y divide-slate-100 rounded-xl border border-slate-200/90 bg-white dark:divide-slate-800 dark:border-slate-700/85 dark:bg-slate-900 ${V2_PANEL}`}>
            {doc.attachments.map(att => (
              <li key={att.id} className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50/80 dark:hover:bg-slate-800/50">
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
                <button
                  type="button"
                  onClick={() => { if (confirm(`"${att.original_name}"를 삭제하시겠습니까?`)) onDeleteAttachment(att.id); }}
                  className="sw-print-hide shrink-0 rounded-md px-2 py-0.5 text-[12px] font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/15 dark:hover:text-red-300"
                >
                  삭제
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {previewDocId !== null && createPortal(
        <TechDocPreviewModal docId={previewDocId} categories={categories} onClose={() => setPreviewDocId(null)} />,
        document.body
      )}
    </div>
  );
}
