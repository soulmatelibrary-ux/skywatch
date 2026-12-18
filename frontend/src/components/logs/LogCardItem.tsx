import DOMPurify from 'dompurify';
import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { formatDateTimeISO } from '../../utils/dateUtils';
import { createPortal } from 'react-dom';
import type { LogCard, CardCategory, CardStatusItem, CardChainNode } from '../../types/log';
import { pickableStatuses } from '../../utils/cardPickers';
import { CardInlineEdit } from './CardInlineEdit';
import { LinkViewDialog } from './LinkViewDialog';
import { CardAttachSection } from './CardAttachSection';
import { highlightMentions, wrapMentionsInHTML } from '../../utils/mentionHighlight';
import { injectLogLinks, injectTechDocLinks } from '../../utils/logLinkUtils';
import { TechDocPreviewModal } from '../tech_docs/TechDocPreviewModal';
import { cardApi } from '../../services/api/logApi';
import { V2_INPUT, V2_OUTLINE } from '../common/v2Styles';
import { parseColor, REF_D, REF_L, swFit } from '../../utils/swColor';
import type { Editor } from '@tiptap/core';

function makeChipVars(hex: string | null | undefined, fallback = '#64748b'): CSSProperties {
  const rgb = parseColor(hex) ?? parseColor(fallback) ?? [100, 116, 139, 1];
  const [r, g, b] = rgb;
  return {
    '--sw-chip-l': swFit(rgb, REF_L),
    '--sw-chip-d': swFit(rgb, REF_D),
    '--sw-chip-bg-l': `rgba(${r}, ${g}, ${b}, 0.11)`,
    '--sw-chip-bg-d': `rgba(${r}, ${g}, ${b}, 0.18)`,
    '--sw-chip-bd-l': `rgba(${r}, ${g}, ${b}, 0.28)`,
    '--sw-chip-bd-d': `rgba(${r}, ${g}, ${b}, 0.38)`,
  } as CSSProperties;
}

const V2_FOCUS = 'v2:focus-visible:ring-2 v2:focus-visible:ring-[var(--v2-accent)] v2:focus-visible:outline-none';
const V2_BTN = `${V2_OUTLINE} v2:text-[var(--v2-text)] ${V2_FOCUS}`;
const V2_DANGER = `v2:order-last v2:ml-[8px] v2:border-transparent v2:bg-transparent v2:text-red-600 v2:hover:bg-red-50 v2:dark:text-red-300 v2:dark:hover:bg-red-500/20 ${V2_FOCUS}`;

interface Props {
  card: LogCard;
  index?: number;
  isRepresentative?: boolean;
  categories: CardCategory[];
  statuses: CardStatusItem[];
  canEdit: boolean;
  onStatusChange: (cardId: number, status: string) => void;
  onDelete?: (cardId: number) => void;
  editingId: number | null;
  isEditSubmitting: boolean;
  onStartEdit: (id: number) => void;
  onCancelEdit: () => void;
  onSaveEdit: (cardId: number, data: { title: string; content: string; category_id: number | null }) => void;
  onRegisterSave?: (fn: (() => void) | null) => void;
  onEditorReady?: (cardId: number, editor: Editor | null) => void;
  onRegisterHandlers?: (handlers: { onLinkClick: () => void; onImageUpload: () => void } | null) => void;
  logDate?: string;
  onRegisterInquiry?: () => void;
  onLogLinkClick?: (logId: number) => void;
  onCarryOver?: (cardId: number) => void;
}

export function LogCardItem({
  card,
  index,
  isRepresentative = false,
  categories,
  statuses,
  canEdit,
  onStatusChange,
  onDelete,
  editingId,
  isEditSubmitting,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onRegisterSave,
  onEditorReady,
  onRegisterHandlers,
  logDate,
  onRegisterInquiry,
  onLogLinkClick,
  onCarryOver,
}: Props) {
  const [expanded, setExpanded] = useState(true);
  const [linkCard, setLinkCard] = useState<{ id: number; title: string } | null>(null);
  const [techDocId, setTechDocId] = useState<number | null>(null);
  const [chainNodes, setChainNodes] = useState<CardChainNode[] | null>(null);
  const [chainLoading, setChainLoading] = useState(false);

  // 카드 펼칠 때 체인 이력 로드 (1회)
  useEffect(() => {
    if (!expanded || chainNodes !== null) return;
    setChainLoading(true);
    cardApi.getChain(card.id)
      .then(res => setChainNodes(res.data?.data ?? []))
      .catch(() => setChainNodes([]))
      .finally(() => setChainLoading(false));
  }, [expanded, card.id, chainNodes]);

  const handleContentClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const target = (e.target as HTMLElement).closest('a[href], .sw-link[data-card-id], .sw-log-link[data-log-id], .sw-td-link[data-techdoc-id]');
    if (!target) return;

    const techDocIdAttr = target.getAttribute('data-techdoc-id');
    if (techDocIdAttr) {
      e.preventDefault();
      const tdId = Number(techDocIdAttr);
      if (Number.isFinite(tdId) && tdId > 0) setTechDocId(tdId);
      return;
    }

    const logIdAttr = target.getAttribute('data-log-id');
    if (logIdAttr) {
      e.preventDefault();
      const logId = Number(logIdAttr);
      if (Number.isFinite(logId) && logId > 0) onLogLinkClick?.(logId);
      return;
    }

    const cardIdAttr = target.getAttribute('data-card-id');
    const hrefAttr = target.getAttribute('href') ?? '';
    const cardMatch = hrefAttr.match(/#card-(\d+)$/);
    const isInternalCardLink = !!cardIdAttr || !!cardMatch || hrefAttr === '#internal' || target.classList.contains('sw-link');

    if (isInternalCardLink) {
      e.preventDefault();
      const cardId = cardIdAttr ? Number(cardIdAttr) : Number(cardMatch?.[1]);
      const title = target.textContent ?? '';
      if (Number.isFinite(cardId) && cardId > 0) setLinkCard({ id: cardId, title });
      return;
    }

    const logHrefMatch = hrefAttr.match(/#log-(\d+)$/);
    if (logHrefMatch) {
      e.preventDefault();
      const logId = Number(logHrefMatch[1]);
      if (Number.isFinite(logId) && logId > 0) onLogLinkClick?.(logId);
      return;
    }

    if (hrefAttr.startsWith('#')) {
      e.preventDefault();
      return;
    }

    if (target instanceof HTMLAnchorElement && /^https?:/i.test(target.href)) {
      e.preventDefault();
      const w = 1200, h = 800;
      const left = Math.round((screen.width - w) / 2);
      const top = Math.round((screen.height - h) / 2);
      window.open(target.href, `ext_${Date.now()}`, `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`);
    }
  }, [onLogLinkClick]);

  const handleSaveEdit = useCallback((cardId: number, data: { title: string; content: string; category_id: number | null }) => {
    onSaveEdit(cardId, data);
    const category = categories.find(c => c.id === data.category_id);
    if (category?.name === '문의사항' && onRegisterInquiry) {
      setTimeout(() => onRegisterInquiry(), 400);
    }
  }, [onSaveEdit, categories, onRegisterInquiry]);

  const statusItem = statuses.find(s => s.key === card.status);
  const color = card.status_color ?? statusItem?.color ?? '#6b7280';
  const statusLabel = statusItem?.label ?? card.status;
  const statusChipVars = makeChipVars(color);
  const categoryChipVars = card.category_color ? makeChipVars(card.category_color) : undefined;

  if (editingId === card.id) {
    return (
      <CardInlineEdit
        card={card}
        categories={categories}
        isSubmitting={isEditSubmitting}
        onSave={data => handleSaveEdit(card.id, data)}
        onCancel={onCancelEdit}
        onRegisterSave={onRegisterSave}
        onEditorReady={editor => onEditorReady?.(card.id, editor)}
        onRegisterHandlers={onRegisterHandlers}
      />
    );
  }

  return (
    <>
      {linkCard && createPortal(
        <LinkViewDialog cardId={linkCard.id} cardTitle={linkCard.title} onClose={() => setLinkCard(null)} />,
        document.body
      )}
      {techDocId !== null && createPortal(
        <TechDocPreviewModal docId={techDocId} onClose={() => setTechDocId(null)} />,
        document.body
      )}
      <div
        className={`rounded-xl border overflow-hidden bg-white transition-colors dark:bg-slate-900 v2:rounded-lg v2:bg-[var(--v2-panel)] v2:shadow-none ${
          isRepresentative
            ? 'border-amber-300/90 ring-1 ring-amber-200/60 shadow-[0_2px_8px_-2px_rgba(217,119,6,0.12)] dark:border-amber-400/45 dark:ring-amber-400/15 dark:shadow-none v2:border-amber-400/55'
            : 'border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.05)] hover:border-slate-300 dark:border-slate-700/85 dark:shadow-none dark:hover:border-slate-600 v2:border-[var(--v2-line)]'
        }`}
      >
        <div
          className={`flex items-center gap-2.5 px-4 py-2.5 cursor-pointer transition flex-wrap gap-y-2 ${
            expanded ? 'border-b border-slate-200/80 dark:border-slate-700/80 v2:border-[var(--v2-line-soft)]' : ''
          } ${
            isRepresentative
              ? 'bg-amber-50/45 hover:bg-amber-50/75 dark:bg-slate-800/85 dark:hover:bg-slate-800 v2:bg-[var(--v2-sub)] v2:hover:bg-[var(--v2-hover)]'
              : 'bg-slate-50/90 hover:bg-slate-100/80 dark:bg-slate-800/70 dark:hover:bg-slate-800 v2:bg-[var(--v2-sub)] v2:hover:bg-[var(--v2-hover)]'
          }`}
          onClick={() => setExpanded(e => !e)}
        >
          {index !== undefined && (
            <span className="rounded bg-slate-200/75 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-slate-600 shrink-0 dark:bg-slate-700/80 dark:text-slate-300">
              {String(index).padStart(2, '0')}
            </span>
          )}
          <span
            className="sw-dyn-chip inline-flex items-center gap-1.5 text-[12px] px-2.5 py-0.5 rounded-full border font-bold shrink-0"
            style={statusChipVars}
          >
            <span className="h-[6px] w-[6px] rounded-full shrink-0" style={{ backgroundColor: color }} />
            {statusLabel}
          </span>
          {isRepresentative && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 shrink-0 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-300">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
              </svg>
              대표카드
            </span>
          )}
          {card.category_name && (
            <span
              className={`text-[12px] font-semibold px-2.5 py-0.5 rounded-md border shrink-0 ${
                categoryChipVars
                  ? 'sw-dyn-chip'
                  : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
              }`}
              style={categoryChipVars}
            >
              {card.category_name}
            </span>
          )}
          <span className="font-bold text-slate-900 text-[15.5px] flex-1 min-w-[140px] truncate dark:text-slate-100">
            {highlightMentions(card.title)}
          </span>
          <div className="flex items-center gap-1.5 shrink-0 v2:gap-[6px]" onClick={e => e.stopPropagation()}>
            <select
              value={card.status}
              onChange={e => onStatusChange(card.id, e.target.value)}
              disabled={!canEdit}
              className={`h-[28px] min-w-[84px] text-[12.5px] font-medium px-2.5 border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-400/40 disabled:bg-slate-100 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:disabled:bg-slate-800 dark:disabled:text-slate-400 dark:focus:ring-cyan-400/40 ${V2_INPUT} v2:text-[var(--v2-text)]`}
              title="카드 상태 변경"
            >
              {pickableStatuses(statuses, card.status).map(s => (
                <option key={s.key} value={s.key}>{s.label}</option>
              ))}
            </select>
            {(canEdit || (logDate && onRegisterInquiry)) && (
              <span aria-hidden="true" className="mx-[2px] h-[16px] w-px bg-slate-200 dark:bg-slate-700 v2:bg-[var(--v2-line)]" />
            )}
            {canEdit && (
              <button
                onClick={() => onStartEdit(card.id)}
                disabled={editingId !== null && editingId !== card.id}
                title={editingId !== null && editingId !== card.id ? '다른 카드 수정 중입니다' : undefined}
                className={`inline-flex h-[28px] min-w-[54px] items-center justify-center text-[12px] font-semibold px-2.5 bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 rounded-md border border-slate-200 hover:border-blue-300 transition disabled:opacity-40 disabled:cursor-not-allowed dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200 dark:hover:border-sky-400/45 dark:hover:bg-sky-500/15 dark:hover:text-sky-300 ${V2_BTN}`}
              >
                수정
              </button>
            )}
            {canEdit && card.status !== 'done' && onCarryOver && (
              <button
                onClick={() => onCarryOver(card.id)}
                disabled={editingId !== null && editingId !== card.id}
                title="이 카드를 오늘 일지로 이월합니다"
                className={`inline-flex h-[28px] min-w-[54px] items-center justify-center text-[12px] font-semibold px-2.5 bg-amber-50/80 hover:bg-amber-100/80 text-amber-800 rounded-md border border-amber-200 transition disabled:opacity-40 disabled:cursor-not-allowed dark:bg-amber-500/10 dark:border-amber-400/35 dark:text-amber-300 dark:hover:bg-amber-500/20 ${V2_BTN}`}
              >
                이월
              </button>
            )}
            {logDate && onRegisterInquiry && (
              <button
                onClick={onRegisterInquiry}
                disabled={editingId !== null && editingId !== card.id}
                className={`inline-flex h-[28px] min-w-[70px] items-center justify-center text-[12px] font-semibold px-2.5 bg-emerald-50/80 hover:bg-emerald-100/80 text-emerald-700 rounded-md border border-emerald-200 transition disabled:opacity-40 disabled:cursor-not-allowed dark:bg-emerald-500/10 dark:border-emerald-400/35 dark:text-emerald-300 dark:hover:bg-emerald-500/20 ${V2_BTN}`}
              >
                문의등록
              </button>
            )}
            {canEdit && onDelete && (
              <button
                onClick={() => onDelete(card.id)}
                className={`inline-flex h-[28px] min-w-[52px] items-center justify-center text-[12px] font-semibold px-2 bg-white/80 hover:bg-red-50 text-red-600 rounded-md border border-red-200/80 hover:border-red-300 transition dark:bg-slate-900 dark:border-red-400/30 dark:text-red-300 dark:hover:border-red-400/35 dark:hover:bg-red-500/15 ${V2_DANGER}`}
              >
                삭제
              </button>
            )}
          </div>
          <span className="inline-flex h-[28px] w-[28px] items-center justify-center rounded-md text-slate-500 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-700/60 shrink-0">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              className={`transition-transform ${expanded ? 'rotate-90' : ''}`}
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </span>
        </div>
        {expanded && (
          <div className="px-6 py-5 space-y-4 bg-white dark:bg-slate-900 v2:bg-[var(--v2-panel)]">
            {card.content ? (
              <div
                className="text-[16px] text-slate-700 sw-content dark:text-slate-200"
                style={{ lineHeight: '1.9' }}
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(injectTechDocLinks(injectLogLinks(wrapMentionsInHTML(card.content)))) }}
                onClick={handleContentClick}
              />
            ) : (
              <p className="text-[14px] text-slate-500 italic dark:text-slate-400">내용 없음</p>
            )}
            {((card.status === 'done' && card.completed_by_name) || card.last_edited_by_name) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-100 pt-3 text-[12px] dark:border-slate-800">
                {card.status === 'done' && card.completed_by_name && (
                  <div className="flex items-center gap-1.5 font-medium text-sky-700 dark:text-sky-300">
                    <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                      완료
                    </span>
                    <span>{card.completed_by_name} · {card.completed_at?.slice(0, 16) ?? ''}</span>
                  </div>
                )}
                {card.last_edited_by_name && (
                  <div className="text-slate-500 dark:text-slate-400">
                    최근 수정: {card.last_edited_by_name} · {formatDateTimeISO(card.updated_at)}
                  </div>
                )}
              </div>
            )}
            <CardAttachSection cardId={card.id} canDelete={canEdit} />
            {chainLoading && (
              <div className="border-t border-slate-100 pt-2 text-[12px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                이력 확인 중...
              </div>
            )}
            {chainNodes && chainNodes.length > 0 && (() => {
              const flatten = (nodes: CardChainNode[]): CardChainNode[] =>
                nodes.flatMap(n => [n, ...flatten(n.children)]);
              const all = flatten(chainNodes).sort((a, b) => a.log_date.localeCompare(b.log_date));
              if (all.length < 2) return null;
              return (
                <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="mb-2 text-[11.5px] font-bold text-slate-600 dark:text-slate-300">
                    업무 이력 ({all.length}건)
                  </div>
                  <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5 space-y-1.5 dark:border-slate-700/70 dark:bg-slate-800/45">
                    {all.map(n => {
                      const isCurrent = n.card_id === card.id;
                      const isDone = n.status === 'done';
                      const dotColor = isCurrent ? 'bg-blue-600 dark:bg-sky-400' : isDone ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-slate-400 dark:bg-slate-500';
                      return (
                        <div key={n.card_id} className={`flex flex-wrap items-center gap-2 rounded-md px-2 py-1 text-[12px] ${isCurrent ? 'bg-blue-50/80 font-semibold dark:bg-sky-500/10' : ''}`}>
                          <span className={`h-[7px] w-[7px] shrink-0 rounded-full ${dotColor}`} />
                          <span className="tabular-nums text-slate-500 dark:text-slate-400 shrink-0">{n.log_date}</span>
                          <span className={`min-w-0 flex-1 truncate ${isCurrent ? 'text-blue-700 dark:text-sky-300' : 'text-slate-700 dark:text-slate-200'}`}>
                            {n.card_title}
                          </span>
                          {n.log_author && (
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                              {n.log_shift_type} · {n.log_author}
                            </span>
                          )}
                          {isDone && <span className="shrink-0 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">완료</span>}
                          {isCurrent && <span className="shrink-0 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-sky-500/20 dark:text-sky-300">현재</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </>
  );
}
