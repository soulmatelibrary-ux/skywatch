import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { techDocsApi } from '../../services/api/techDocsApi';
import type { CategoryTree, TechDocDetail } from '../../types/techDoc';
import { PROJECT_LABELS } from '../../constants/techDocLabels';
import { openAttachment } from '../../services/attachmentOpen';
import { injectTechDocLinks } from '../../utils/logLinkUtils';
import { RichContentView } from '../common/RichContentView';
import { TD_BTN_SM } from './tdStyles';

interface Props {
  docId: number;
  categories?: CategoryTree[];
  onClose: () => void;
  /** 문서 탭(편집 가능)으로 이동할 때 사용 */
  onOpenInDocs?: (docId: number) => void;
}

const MIN_W = 380;
const MIN_H = 280;
const CURSORS: Record<string, string> = { e: 'e-resize', s: 's-resize', w: 'w-resize', se: 'se-resize', sw: 'sw-resize' };

function initialRect() {
  const w = Math.min(720, window.innerWidth - 32);
  const h = Math.min(560, window.innerHeight - 32);
  return { w, h, x: Math.round((window.innerWidth - w) / 2), y: Math.round((window.innerHeight - h) / 2) };
}

export function TechDocPreviewModal({ docId, categories, onClose, onOpenInDocs }: Props) {
  const [loaded, setLoaded] = useState<{ id: number; doc: TechDocDetail | null } | null>(null);
  const [pos, setPos] = useState(() => { const r = initialRect(); return { x: r.x, y: r.y }; });
  const [size, setSize] = useState(() => { const r = initialRect(); return { w: r.w, h: r.h }; });
  const [nestedDocId, setNestedDocId] = useState<number | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, startX: 0, startY: 0, px: 0, py: 0 });
  const rsz = useRef({ active: false, dir: '', startX: 0, startY: 0, sw: 0, sh: 0, px: 0, py: 0 });

  const isLoading = loaded?.id !== docId;
  const doc = isLoading ? null : loaded.doc;

  const handlePrint = () => {
    const el = modalRef.current;
    if (!el) return;
    el.setAttribute('data-td-printing', 'true');
    document.body.classList.add('sw-td-modal-print');
    window.addEventListener('afterprint', () => {
      el.removeAttribute('data-td-printing');
      document.body.classList.remove('sw-td-modal-print');
    }, { once: true });
    window.print();
  };

  const handleContentClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const a = (e.target as HTMLElement).closest('a.sw-td-link');
    if (!a) return;
    e.preventDefault();
    const id = a.getAttribute('data-techdoc-id');
    if (id) setNestedDocId(Number(id));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && nestedDocId === null) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, nestedDocId]);

  useEffect(() => {
    let active = true;
    techDocsApi.fetchTechDocDetail(docId)
      .then(res => { if (active) setLoaded({ id: docId, doc: res.data.data }); })
      .catch(() => { if (active) setLoaded({ id: docId, doc: null }); });
    return () => { active = false; };
  }, [docId]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (drag.current.active) {
        setPos({
          x: Math.max(0, Math.min(window.innerWidth - size.w, drag.current.px + e.clientX - drag.current.startX)),
          y: Math.max(0, Math.min(window.innerHeight - 40, drag.current.py + e.clientY - drag.current.startY)),
        });
      }
      if (rsz.current.active) {
        const dx = e.clientX - rsz.current.startX, dy = e.clientY - rsz.current.startY, d = rsz.current.dir;
        let nw = rsz.current.sw, nh = rsz.current.sh, nx = rsz.current.px, ny = rsz.current.py;
        if (d.includes('e')) nw = Math.max(MIN_W, rsz.current.sw + dx);
        if (d.includes('w')) { nw = Math.max(MIN_W, rsz.current.sw - dx); nx = rsz.current.px + rsz.current.sw - nw; }
        if (d.includes('s')) nh = Math.max(MIN_H, rsz.current.sh + dy);
        if (d.includes('n')) { nh = Math.max(MIN_H, rsz.current.sh - dy); ny = rsz.current.py + rsz.current.sh - nh; }
        setSize({ w: nw, h: nh });
        setPos({ x: nx, y: ny });
      }
    };
    const onUp = () => { drag.current.active = false; rsz.current.active = false; document.body.style.cursor = ''; document.body.style.userSelect = ''; };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    return () => { document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); };
  }, [size.w]);

  const startDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    drag.current = { active: true, startX: e.clientX, startY: e.clientY, px: pos.x, py: pos.y };
    document.body.style.userSelect = 'none';
  };
  const startResize = (dir: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    rsz.current = { active: true, dir, startX: e.clientX, startY: e.clientY, sw: size.w, sh: size.h, px: pos.x, py: pos.y };
    document.body.style.userSelect = 'none';
    document.body.style.cursor = CURSORS[dir] ?? 'nwse-resize';
  };

  const catNameMap = new Map<string, string>();
  if (categories) for (const tree of categories) for (const cat of tree.categories) catNameMap.set(cat.category_code, cat.name);

  return createPortal(
    <div ref={modalRef} className="sw-td-preview-root fixed inset-0 z-50" onClick={e => { e.stopPropagation(); onClose(); }}>
      <div
        className="sw-td-preview-card fixed flex select-none flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 v2:rounded-lg v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]"
        style={{ left: pos.x, top: pos.y, width: size.w, height: size.h }}
        onClick={e => e.stopPropagation()}
      >
        <div
          className="sw-print-hide flex h-[42px] shrink-0 cursor-move items-center justify-between border-b border-slate-200/90 bg-slate-50/90 px-4 dark:border-slate-700/85 dark:bg-slate-800/85 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]"
          onMouseDown={startDrag}
        >
          <span className="inline-flex items-center gap-2 text-[12.5px] font-bold text-slate-700 dark:text-slate-200 v2:text-[var(--v2-text)]">
            <span className="h-[7px] w-[7px] rounded-xs bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]" />
            관제시스템 문서 <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-blue-700 dark:bg-sky-500/15 dark:text-sky-300">#TD:{docId}</span>
          </span>
          <div className="flex items-center gap-1.5" onMouseDown={e => e.stopPropagation()}>
            {onOpenInDocs && (
              <button type="button" onClick={() => onOpenInDocs(docId)} title="문서 탭에서 열기·편집" className={TD_BTN_SM}>
                문서 탭에서 열기
              </button>
            )}
            {doc && !isLoading && (
              <button type="button" onClick={handlePrint} title="문서 내용만 인쇄" className={TD_BTN_SM}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="6 9 6 2 18 2 18 9" />
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                  <rect x="6" y="14" width="12" height="8" />
                </svg>
                인쇄
              </button>
            )}
            <button type="button" onClick={onClose} aria-label="닫기"
              className="inline-flex h-[28px] w-[28px] cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="sw-td-modal-print-area min-h-0 flex-1 select-text space-y-3.5 overflow-y-auto p-5 text-sm">
          {isLoading ? (
            <p className="text-[13px] text-slate-500 dark:text-slate-400">불러오는 중…</p>
          ) : !doc ? (
            <p className="text-[13px] text-slate-500 dark:text-slate-400">문서를 불러오지 못했습니다.</p>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-[16px] font-bold leading-snug text-slate-900 dark:text-slate-100 v2:text-[var(--v2-text)]">{doc.title || '(제목 없음)'}</h2>
                <span className="sw-print-only hidden shrink-0 text-[12px] font-semibold tabular-nums text-slate-500">#TD:{doc.id}</span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-xl border border-slate-200/90 bg-slate-50/80 px-3.5 py-2 text-[12px] text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-300 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
                {doc.record_date && <span><span className="text-slate-500 dark:text-slate-400">작성일</span> {doc.record_date}</span>}
                {doc.project_code && <span><span className="text-slate-500 dark:text-slate-400">프로젝트</span> {PROJECT_LABELS[doc.project_code] ?? doc.project_code}</span>}
                {doc.category_code && <span><span className="text-slate-500 dark:text-slate-400">분류</span> {catNameMap.get(doc.category_code) ?? doc.category_code}</span>}
                {doc.doc_type && <span><span className="text-slate-500 dark:text-slate-400">문서유형</span> {doc.doc_type}</span>}
                <span><span className="text-slate-500 dark:text-slate-400">작성자</span> {doc.author_name || '관리자'}</span>
              </div>
              {doc.content && (
                <RichContentView content={doc.content} transform={injectTechDocLinks} onClick={handleContentClick}
                  className="text-[14.5px] leading-[1.8] text-slate-800 dark:text-slate-200" />
              )}
              {doc.attachments.length > 0 && (
                <div className="border-t border-slate-200/90 pt-3 dark:border-slate-700/85">
                  <p className="mb-1.5 text-[12px] font-bold text-slate-600 dark:text-slate-300">첨부파일 ({doc.attachments.length})</p>
                  <ul className="space-y-1">
                    {doc.attachments.map(att => (
                      <li key={att.id}>
                        <button type="button"
                          onClick={() => void openAttachment({
                            attachmentId: att.id, filename: att.original_name,
                            viewUrl: techDocsApi.getAttachmentViewUrl(att.id),
                            downloadUrl: techDocsApi.getAttachmentDownloadUrl(att.id, true),
                          })}
                          className="text-left text-[12.5px] font-medium text-blue-700 hover:underline dark:text-sky-300 v2:text-[var(--v2-accent)]">
                          {att.original_name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>

        <div className="sw-print-hide absolute top-10 right-0 bottom-4 w-1 cursor-e-resize rounded hover:bg-blue-400/30" onMouseDown={e => startResize('e', e)} />
        <div className="sw-print-hide absolute top-10 left-0 bottom-4 w-1 cursor-w-resize rounded hover:bg-blue-400/30" onMouseDown={e => startResize('w', e)} />
        <div className="sw-print-hide absolute bottom-0 left-4 right-4 h-1 cursor-s-resize rounded hover:bg-blue-400/30" onMouseDown={e => startResize('s', e)} />
        <div className="sw-print-hide absolute bottom-0 right-0 flex h-5 w-5 cursor-se-resize items-end justify-end pr-1 pb-1" onMouseDown={e => startResize('se', e)}>
          <svg width="8" height="8" viewBox="0 0 8 8" className="text-slate-500 dark:text-slate-400">
            <path d="M1 7 L7 1 M4 7 L7 4 M7 7 L7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
        <div className="sw-print-hide absolute bottom-0 left-0 h-5 w-5 cursor-sw-resize" onMouseDown={e => startResize('sw', e)} />
      </div>

      {nestedDocId !== null && <TechDocPreviewModal docId={nestedDocId} categories={categories} onClose={() => setNestedDocId(null)} />}
    </div>,
    document.body
  );
}
