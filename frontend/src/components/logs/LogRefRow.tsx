// 참고 일지 목록의 일지 한 줄 + (펼친/검색 일치) 카드 미리보기 줄
import DOMPurify from 'dompurify';
import type { Log, LogCard, LogDetail } from '../../types/log';
import { STATUS_CLS, STATUS_LABEL } from './LogRefShared';

interface Props {
  log: Log;
  detail: LogDetail | null;
  cards: LogCard[];
  keyword: string;
  onSelect: (log: Log) => void;
  onOpenCard: (log: LogDetail | null, card: LogCard, keyword: string) => void;
}

export function LogRefRow({ log, detail, cards, keyword, onSelect, onOpenCard }: Props) {
  return (
    <div
      className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2.5 transition hover:border-slate-300 hover:bg-slate-50/80 dark:border-slate-700/80 dark:bg-slate-900 dark:hover:border-slate-600 dark:hover:bg-slate-800/70 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:hover:bg-[var(--v2-hover)]"
    >
      <button type="button" onClick={() => onSelect(log)} className="w-full text-left">
        <div className="flex items-center gap-2">
          <span className="v2-ref-date shrink-0 text-[13px] tabular-nums text-slate-500 dark:text-slate-400 w-[86px]">{log.date}</span>
          <span data-shift={log.shift_type} className="v2-shift inline-block shrink-0 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {log.shift_type}
          </span>
          <span className="flex-1 min-w-0 text-[14.5px] font-semibold text-slate-800 truncate dark:text-slate-100 v2:text-[14px]">
            {log.title || `[${log.date}] ${log.shift_type} 일지`}
          </span>
          <span className="v2-ref-author shrink-0 text-[13px] text-slate-500 dark:text-slate-400 max-w-[64px] truncate text-right">{log.primary_worker_name ?? ''}</span>
        </div>
      </button>

      {cards.length > 0 && (
        <div className="mt-2.5 space-y-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
          {cards.map(card => (
            <button
              key={card.id}
              type="button"
              onClick={() => onOpenCard(detail, card, keyword)}
              className="block w-full rounded-lg border border-slate-200/85 bg-slate-50/80 px-3 py-2 text-left transition hover:border-blue-300 hover:bg-white dark:border-slate-700/80 dark:bg-slate-800/55 dark:hover:border-sky-400/45 dark:hover:bg-slate-800 v2:rounded-md v2:border-[var(--v2-line-soft)] v2:bg-[var(--v2-sub)] v2:hover:border-[var(--v2-line)] v2:hover:bg-[var(--v2-hover)]"
            >
              <div className="flex items-center gap-1.5 mb-1">
                <span className={`text-[10.5px] px-2 py-0.5 rounded-full font-semibold v2:text-[11.5px] ${STATUS_CLS[card.status] ?? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
                  {STATUS_LABEL[card.status] ?? card.status}
                </span>
                {card.category_name && (
                  <span className="text-[10.5px] px-2 py-0.5 rounded-md border border-slate-200 bg-white font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 v2:text-[11.5px]">
                    {card.category_name}
                  </span>
                )}
              </div>
              <div className="text-[12.5px] font-semibold text-slate-800 dark:text-slate-100">{card.title}</div>
              {card.content && (
                <div className="sw-content sw-ref-preview mt-1 text-[11.5px] text-slate-500 line-clamp-2 dark:text-slate-400 v2:text-[12px]" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(card.content) }} />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
