import { useCallback, useState, type ReactNode } from 'react';
import type { Log } from '../../types/log';
import { highlightMentions } from '../../utils/mentionHighlight';
import { formatDateTimeISO } from '../../utils/dateUtils';

const SHIFT_STYLE: Record<string, { pill: string; dot: string }> = {
  주간: {
    pill: 'bg-amber-50 text-amber-800 border-amber-200/90 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/35',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
  야간: {
    pill: 'bg-indigo-50 text-indigo-800 border-indigo-200/90 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/35',
    dot: 'bg-indigo-500 dark:bg-indigo-400',
  },
  주야: {
    pill: 'bg-teal-50 text-teal-800 border-teal-200/90 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-400/35',
    dot: 'bg-teal-500 dark:bg-teal-400',
  },
  비번: {
    pill: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    dot: 'bg-slate-400 dark:bg-slate-500',
  },
  당직: {
    pill: 'bg-emerald-50 text-emerald-800 border-emerald-200/90 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/35',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
  },
  공지: {
    pill: 'bg-rose-50 text-rose-700 border-rose-200/90 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/35',
    dot: 'bg-rose-500 dark:bg-rose-400',
  },
};

const DEFAULT_SHIFT = {
  pill: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  dot: 'bg-slate-400 dark:bg-slate-500',
};

interface Props {
  log: Log;
  onClick: (log: Log) => void;
  searchMethods?: Set<'keyword' | 'vector'>;
  searchSnippet?: string;
  searchQuery?: string;
  onOpenPopup?: (log: Log) => void;
  isNewNotice?: boolean;
}

function formatTeam(team: string | null): string {
  if (!team) return '';
  return team === 'day' ? '주간' : `${team.toUpperCase()}조`;
}

function highlightSearchTerms(text: string, query?: string): ReactNode {
  if (!query || !text) return text;
  const terms = query.trim().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return text;
  const pattern = new RegExp(`(${terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  const parts = text.split(pattern);
  return parts.map((part, i) =>
    pattern.test(part) ? (
      <span key={i} className="bg-yellow-200 font-semibold dark:bg-yellow-500/25">{part}</span>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

function StatIcon({ type }: { type: 'card' | 'link' | 'attach' | 'comment' }) {
  const common = 'w-3.5 h-3.5 shrink-0';
  switch (type) {
    case 'card':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="5" width="16" height="14" rx="2" />
          <path d="M8 9h8" />
          <path d="M8 13h5" />
        </svg>
      );
    case 'link':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 13a5 5 0 0 1 0-7l1.5-1.5a5 5 0 0 1 7 7L17 12" />
          <path d="M14 11a5 5 0 0 1 0 7L12.5 19.5a5 5 0 0 1-7-7L7 12" />
        </svg>
      );
    case 'attach':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12.5l-8.9 8.9a5 5 0 0 1-7.1-7.1l9.2-9.2a3.5 3.5 0 1 1 5 5l-9.2 9.2a2 2 0 1 1-2.8-2.8l8.5-8.5" />
        </svg>
      );
    case 'comment':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a4 4 0 0 1-4 4H9l-6 3 2-5a4 4 0 0 1-1-2V7a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4z" />
        </svg>
      );
  }
}

const STAT_IDLE = 'bg-slate-50/70 text-slate-500 border-slate-200/70 dark:bg-slate-800/35 dark:text-slate-400 dark:border-slate-700/60';

function StatBadge({
  label,
  count,
  activeTone,
  icon,
}: {
  label: string;
  count: number;
  activeTone: string;
  icon: 'card' | 'link' | 'attach' | 'comment';
}) {
  const cls = count > 0 ? activeTone : STAT_IDLE;
  return (
    <div
      data-zero={count > 0 ? undefined : ''}
      className={`v2-stat inline-flex h-[26px] min-w-[40px] items-center justify-center gap-1 rounded-md border px-1.5 text-[12px] font-bold leading-none transition-colors ${cls}`}
      title={label}
    >
      <StatIcon type={icon} />
      <span className="tabular-nums tracking-tight">{count}</span>
    </div>
  );
}

export function LogRow({ log, onClick, searchMethods, searchSnippet, searchQuery, onOpenPopup, isNewNotice }: Props) {
  const [copied, setCopied] = useState(false);
  const copySeq = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(`#LOG:${log.id}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [log.id]);

  const shift = SHIFT_STYLE[log.shift_type] ?? DEFAULT_SHIFT;
  const date = log.date.replace(/-/g, '.');
  const normalizedTags = (log.tags ?? []).map(t => t.trim()).filter(Boolean);
  const representativeCategory = normalizedTags.length > 0 ? normalizedTags[0] : (log.title ?? '');
  const isNotice = log.shift_type === '공지';
  const teamText = formatTeam(log.primary_worker_team ?? log.team);

  return (
    <tr
      onClick={() => onClick(log)}
      data-shift={log.shift_type}
      className={`cursor-pointer transition-colors duration-150 group [&>td]:v2:h-[44px] [&>td]:v2:py-0 [&>td]:v2:px-3 ${
        isNotice
          ? 'bg-rose-50/45 hover:bg-rose-50/85 dark:bg-rose-950/20 dark:hover:bg-rose-900/25 v2:bg-[var(--v2-pin-bg)]'
          : `hover:bg-sky-50/50 dark:hover:bg-slate-800/55 v2:hover:bg-[var(--v2-hover)] ${log.is_read ? '' : 'bg-sky-50/20 dark:bg-sky-500/5 v2:bg-transparent'}`
      }`}
    >
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-[13px] text-slate-700 dark:text-slate-200 font-mono tabular-nums tracking-tight whitespace-nowrap">{date}</span>
          <span
            data-shift={log.shift_type}
            className={`v2-shift inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold shrink-0 ${shift.pill}`}
          >
            {isNotice ? (
              <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="shrink-0">
                <path d="M16 3a1 1 0 0 1 .7.3l4 4a1 1 0 0 1-.4 1.6l-3.3 1.1-2.6 2.6.8 4.6a1 1 0 0 1-1.7.9L9.8 14.4l-5.1 5.1-1.4-1.4 5.1-5.1-3.7-3.7a1 1 0 0 1 .9-1.7l4.6.8 2.6-2.6 1.1-3.3A1 1 0 0 1 16 3z" />
              </svg>
            ) : (
              <span className={`h-[6px] w-[6px] rounded-full shrink-0 ${shift.dot}`} />
            )}
            {log.shift_type}
          </span>
          {isNotice && isNewNotice && (
            <span className="sw-keep-color px-1.5 py-0.5 rounded-full text-[10px] font-extrabold inline-block shrink-0 bg-amber-400 text-slate-900">
              NEW
            </span>
          )}
        </div>
      </td>

      <td className="px-3 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="text-[13.5px] font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">
            {log.primary_worker_name ?? log.author_name ?? '-'}
          </span>
          {teamText && (
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300 whitespace-nowrap">
              {teamText}
            </span>
          )}
          {searchMethods && searchMethods.size > 0 && (
            <div className="flex gap-1 flex-wrap">
              {searchMethods.has('vector') && (
                <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-blue-100 text-blue-700 border border-blue-300 dark:bg-blue-500/15 dark:border-blue-500/40 dark:text-blue-300">
                  벡터
                </span>
              )}
              {searchMethods.has('keyword') && (
                <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                  키워드
                </span>
              )}
            </div>
          )}
        </div>
      </td>

      <td className="px-3 py-2.5 max-w-[340px] v2:max-w-0 v2:w-full">
        <div className={`flex flex-col gap-1 min-w-0 v2:flex-row v2:items-center v2:gap-2 v2:max-w-none [&>div:first-child]:v2:truncate ${log.is_read ? '[&>div:first-child]:v2:font-medium' : ''}`}>
          <div className="flex items-center gap-2 min-w-0">
            {!log.is_read && (
              <span className="h-[7px] w-[7px] shrink-0 rounded-full bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]" title="미읽음" />
            )}
            <span className={`truncate text-[14px] ${log.is_read ? 'font-semibold text-slate-700 dark:text-slate-200' : 'font-bold text-slate-900 dark:text-slate-100'} group-hover:text-blue-700 dark:group-hover:text-sky-300 transition-colors`}>
              {highlightMentions(representativeCategory) || '-'}
            </span>
          </div>
          {searchSnippet && (
            <div className="text-[12px] text-slate-500 dark:text-slate-400 line-clamp-2 v2:hidden">
              {highlightSearchTerms(searchSnippet, searchQuery)}
            </div>
          )}
          {normalizedTags.length > 1 && (
            <div className="flex flex-wrap gap-1 v2:flex-nowrap v2:shrink-0">
              {normalizedTags.slice(1).map(tag => (
                <span key={tag} className="px-2 py-0.5 bg-slate-100/90 border border-slate-200/80 dark:bg-slate-800 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-md text-[11px] font-medium">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </td>

      <td className="px-3 py-2.5">
        <div className="flex items-center justify-center gap-1">
          <StatBadge
            label="카드 수"
            count={log.card_count}
            icon="card"
            activeTone="bg-indigo-50 text-indigo-700 border-indigo-200/90 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/35"
          />
          <StatBadge
            label="연결 카드"
            count={log.link_count}
            icon="link"
            activeTone="bg-emerald-50 text-emerald-700 border-emerald-200/90 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/35"
          />
          <StatBadge
            label="첨부파일"
            count={log.attach_count}
            icon="attach"
            activeTone="bg-amber-50 text-amber-800 border-amber-200/90 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/35"
          />
          <StatBadge
            label="코멘트"
            count={log.comment_count}
            icon="comment"
            activeTone="bg-rose-50 text-rose-700 border-rose-200/90 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/35"
          />
        </div>
      </td>

      <td className="px-3 py-2.5 text-center">
        {log.is_read ? (
          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
            <span className="h-[6px] w-[6px] rounded-full bg-slate-300 dark:bg-slate-600" />
            읽음
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700 dark:border-sky-400/35 dark:bg-sky-500/15 dark:text-sky-300 v2:border-transparent v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)] whitespace-nowrap">
            <span className="h-[6px] w-[6px] rounded-full bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]" />
            미읽음
          </span>
        )}
      </td>

      <td className="px-3 py-2.5 text-center">
        <span className="text-[11.5px] tabular-nums text-slate-500 dark:text-slate-400 font-medium v2:hidden whitespace-nowrap" title={formatDateTimeISO(log.updated_at)}>
          {formatDateTimeISO(log.updated_at).slice(2, 16)}
        </span>
        <span className="hidden whitespace-nowrap text-[12px] tabular-nums text-slate-500 dark:text-slate-400 v2:inline" title={formatDateTimeISO(log.updated_at)}>
          {formatDateTimeISO(log.updated_at).slice(5, 16)}
        </span>
      </td>

      <td className="px-3 py-2.5 text-center">
        <div className="flex flex-col items-center gap-1 v2:flex-row v2:justify-center v2:gap-2">
          {log.in_progress_count > 0
            ? <span className="inline-block px-2 py-0.5 bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300 rounded-full text-[11px] font-bold border border-orange-200 dark:border-orange-400/35 tabular-nums">{log.in_progress_count}</span>
            : <span className="text-slate-500 dark:text-slate-400 text-[12px]">-</span>}
          <div className="flex items-center gap-1">
            <button
              onClick={copySeq}
              title="로그 참조 ID 복사 (#LOG:ID)"
              className={`text-[10px] font-mono leading-none transition-colors px-1 py-0.5 rounded ${copied ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-sky-300'}`}
            >
              #{log.id}
            </button>
            {onOpenPopup && (
              <button
                onClick={e => { e.stopPropagation(); onOpenPopup(log); }}
                title="새 창으로 열기"
                className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-sky-300 p-0.5 rounded"
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </td>
    </tr>
  );
}
