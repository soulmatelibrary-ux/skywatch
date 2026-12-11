// SkyNet 키워드 알림 상자의 수집분 하나 (작업 040) — "운항 스트립"처럼 왼쪽 호박색 칸(시각·건수·종류) + 오른쪽 줄.
// 펼침은 맨 위 하나, 나머지는 접힌 한 줄. 줄은 최대 5건 + "외 N건 [목록에서 보기]".
import type { SkynetAlert, SkynetAlertItem } from '../../types/skynet';
import { alertTime, kindLabel } from '../../utils/skynetAlertText';
import { V2_GHOST_BTN, V2_PRIMARY, V2_ROW } from '../common/v2Styles';

interface Props {
  alert: SkynetAlert;
  expanded: boolean;
  seen: Set<string>;
  onExpand: () => void;
  onRow: (item: SkynetAlertItem, key: string) => void;
  onGoList: () => void;
}

const MUTED = 'text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]';
const LINE = 'border-slate-100 dark:border-slate-700 v2:border-[var(--v2-line-soft)]';

function Row({ item, board, seen, onClick }: { item: SkynetAlertItem; board: boolean; seen: boolean; onClick: () => void }) {
  const date = board ? (item.reg_dt ?? '').slice(0, 16) : (item.reg_date ?? '').slice(0, 10);
  return (
    <button type="button" onClick={onClick}
      className={`block min-h-[52px] w-full border-b border-slate-100 px-[10px] py-[7px] text-left last:border-b-0 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:hover:bg-slate-800 ${V2_ROW} v2:focus-visible:outline-[var(--v2-accent)]`}>
      <span className="flex min-w-0 items-center gap-[6px]">
        {board && (
          <span className="shrink-0 rounded border border-slate-300 px-[4px] text-[11px] leading-[16px] text-slate-600 dark:border-slate-600 dark:text-slate-300 v2:border-[var(--v2-line)] v2:text-[var(--v2-muted)]">게시판</span>
        )}
        {item.keyword && <span className="shrink-0 text-[11px] font-semibold text-amber-700 dark:text-amber-300">{item.keyword}</span>}
        <span title={item.title ?? ''}
          className={`min-w-0 truncate text-[13px] leading-[20px] text-slate-800 dark:text-slate-100 v2:text-[var(--v2-text)] ${seen ? 'font-medium' : 'font-semibold'}`}>
          {item.title || '(제목 없음)'}
        </span>
      </span>
      <span className={`mt-px flex gap-[12px] text-[12px] leading-[16px] ${MUTED}`}>
        <span className="min-w-0 truncate">{(board ? item.brd_name : item.dept) || '-'}</span>
        <span className="shrink-0 tabular-nums">{date}</span>
      </span>
    </button>
  );
}

export function SkynetAlertStrip({ alert, expanded, seen, onExpand, onRow, onGoList }: Props) {
  const board = alert.kind === 'board';
  const time = alertTime(alert.finished_at);
  if (!expanded) {
    return (
      <div className={`flex min-h-[36px] items-center gap-[10px] border-b pl-[12px] pr-[8px] shadow-[inset_4px_0_0_#D97706] dark:shadow-[inset_4px_0_0_#F59E0B] ${LINE}`}>
        <span className="text-[13px] font-bold tabular-nums text-amber-800 dark:text-amber-200">{time}</span>
        <span className={`min-w-0 flex-1 truncate text-[12px] ${MUTED}`}>
          {kindLabel(alert)} {alert.total}건{alert.items[0]?.title ? `  ${alert.items[0].title}` : ''}
        </span>
        <button type="button" onClick={onExpand}
          className={`h-[26px] shrink-0 rounded-md border border-slate-300 bg-white px-[8px] text-[12px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 ${V2_GHOST_BTN}`}>
          펼치기
        </button>
      </div>
    );
  }
  const more = Math.max(0, alert.total - alert.items.length);
  return (
    <div className={`grid grid-cols-[64px_1fr] border-b ${LINE}`}>
      <div className="bg-amber-100 py-[10px] pl-[10px] pr-[2px] text-amber-800 shadow-[inset_4px_0_0_#D97706] dark:bg-amber-500/15 dark:text-amber-200 dark:shadow-[inset_4px_0_0_#F59E0B]">
        <div className="text-[20px] font-bold leading-[24px] tabular-nums">{time}</div>
        <div className="mt-[2px] text-[13px] font-bold">{alert.total}건</div>
        <div className="mt-[2px] text-[12px]">{kindLabel(alert)}</div>
      </div>
      <div className="min-w-0">
        {alert.items.length === 0 ? (
          <p className={`px-[10px] py-[12px] text-[12px] ${MUTED}`}>이 수집분의 {board ? '게시글이' : '문서가'} 목록에서 빠졌습니다.</p>
        ) : (
          <div>
            {alert.items.map((it, i) => {
              const key = `${alert.id}:${i}`;
              return <Row key={key} item={it} board={board} seen={seen.has(key)} onClick={() => onRow(it, key)} />;
            })}
          </div>
        )}
        <div className={`flex min-h-[36px] items-center justify-between gap-[8px] border-t px-[10px] py-[3px] text-[12px] ${LINE} ${MUTED}`}>
          <span>{more > 0 ? `외 ${more}건` : ''}</span>
          <button type="button" onClick={onGoList}
            className={`h-[30px] rounded-lg bg-blue-600 px-[12px] text-[12px] font-semibold text-white hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 ${V2_PRIMARY}`}>
            목록에서 보기
          </button>
        </div>
      </div>
    </div>
  );
}
