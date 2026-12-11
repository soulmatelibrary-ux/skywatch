// SkyNet 목록 위 "이번 알림" 띠 (작업 040) — 알림 한 건(수집분)을 5건 제한 없이 표와 같은 순서(등록일 최신)로 짧게.
// 문서 목록·게시판 공용. 줄을 누르면 문서는 원문 창, 게시글은 게시글 상세(onRow 가 정함).
import type { SkynetAlertDetail, SkynetAlertItem } from '../../types/skynet';
import type { AlertBandStatus } from '../../hooks/skynet/useSkynetAlertParam';
import { alertTime } from '../../utils/skynetAlertText';
import { V2_GHOST_BTN } from '../common/v2Styles';

interface Props {
  status: AlertBandStatus;
  detail: SkynetAlertDetail | null;
  onClear: () => void;
  onRow: (item: SkynetAlertItem) => void;
}

const MUTED = 'text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]';

function headText(status: AlertBandStatus, d: SkynetAlertDetail | null): string {
  if (status === 'loading') return '알림 문서를 불러오는 중…';
  if (status === 'missing') return '이 알림을 찾을 수 없습니다. 오래된 알림은 지워질 수 있습니다.';
  if (status === 'error' || !d) return '알림 문서를 불러오지 못했습니다.';
  const what = d.kind === 'docs' ? '문서' : '게시글';
  if (d.total === 0) return `${alertTime(d.finished_at)} 수집분의 ${d.kind === 'docs' ? '문서가' : '게시글이'} 목록에서 빠졌습니다.`;
  return `${alertTime(d.finished_at)} 수집에서 들어온 키워드 ${what} ${d.total}건`;
}

export function SkynetAlertBand({ status, detail, onClear, onRow }: Props) {
  const board = detail?.kind === 'board';
  const items = status === 'ok' ? detail?.items ?? [] : [];
  return (
    <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 shadow-[inset_4px_0_0_#D97706] dark:border-amber-500/30 dark:bg-amber-500/10 dark:shadow-[inset_4px_0_0_#F59E0B] v2:rounded-md">
      <div className="flex items-center gap-[8px] py-[6px] pl-[16px] pr-[8px]">
        <span className="min-w-0 flex-1 text-[13px] font-bold text-amber-800 dark:text-amber-200">{headText(status, detail)}</span>
        <button type="button" onClick={onClear}
          className={`h-[28px] shrink-0 rounded-md border border-slate-300 bg-white px-[10px] text-[12px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 ${V2_GHOST_BTN}`}>
          알림 표시 지우기
        </button>
      </div>
      {items.length > 0 && (
        <ul className="max-h-[240px] overflow-y-auto pb-[6px] pl-[16px] pr-[8px]">
          {items.map((it, i) => {
            const link = board || !!it.detail_url;
            const date = board ? (it.reg_dt ?? '').slice(0, 16) : (it.reg_date ?? '').slice(0, 10);
            return (
              <li key={`${it.id ?? it.atcl_id ?? i}`} className="flex min-h-[28px] items-center gap-[8px]">
                {it.keyword && <span className="shrink-0 text-[11px] font-semibold text-amber-700 dark:text-amber-300">{it.keyword}</span>}
                {link ? (
                  <button type="button" onClick={() => onRow(it)} title={it.title ?? ''}
                    className="min-w-0 flex-1 truncate text-left text-[13px] text-blue-700 hover:underline dark:text-blue-400">
                    {it.title || '(제목 없음)'}
                  </button>
                ) : (
                  <span title={it.title ?? ''} className="min-w-0 flex-1 truncate text-[13px] text-slate-700 dark:text-slate-200">{it.title || '(제목 없음)'}</span>
                )}
                <span className={`max-w-[160px] shrink-0 truncate text-[12px] ${MUTED}`}>{(board ? it.brd_name : it.dept) || '-'}</span>
                <span className={`shrink-0 text-[12px] tabular-nums ${MUTED}`}>{date}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
