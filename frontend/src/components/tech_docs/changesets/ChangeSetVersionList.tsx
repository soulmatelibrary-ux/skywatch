// 목록 [버전별] 3단: 메인화면 월별/그룹 머리줄 스타일로 통일 (이중선 제거)
import type { ChangeSetListItem, ChangeSetVersions } from '../../../types/changeSet';
import { ChangeSetListRow } from './ChangeSetListRow';
import { LINK, MUTED, STRONG, TEXT } from './csStyles';

interface Props {
  items: ChangeSetListItem[];
  versions: ChangeSetVersions | null;
  selectedId: number | null;
  selectedVersion: string | null;
  onOpen: (id: number) => void;
  onOpenVersion: (version: string) => void;
}

const BASE_GROUP = 'border-t border-slate-200/90 first:border-t-0 dark:border-slate-700/85 v2:border-[var(--v2-line)]';
const BASE_HEAD = 'border-b border-slate-200/90 bg-slate-100/80 px-3.5 py-2 dark:border-slate-700/85 dark:bg-slate-800/80 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]';
const VER_HEAD = 'sticky top-0 z-[1] flex w-full items-baseline gap-2.5 border-b border-slate-200/80 py-1.5 pl-6 pr-3.5 text-left transition dark:border-slate-800 v2:border-[var(--v2-line-soft)]';
const VER_BG = 'bg-slate-50/90 dark:bg-slate-800/45 v2:bg-[var(--v2-panel)]';
const VER_ON = 'bg-blue-50/85 dark:bg-sky-500/15 v2:bg-[var(--v2-sel)]';

const uniq = <T,>(list: T[]) => [...new Set(list)];

export function ChangeSetVersionList({ items, versions, selectedId, selectedVersion, onOpen, onOpenVersion }: Props) {
  const recorded = items.filter(s => s.base_version || s.adapt_version);
  const none = items.filter(s => !s.base_version && !s.adapt_version);
  const order = versions?.bases ?? [];
  const bases = uniq([...order.map(b => b.base_version), ...recorded.map(s => s.base_version)])
    .filter(b => recorded.some(s => s.base_version === b));
  const rows = (list: ChangeSetListItem[]) => list.map(s => <ChangeSetListRow key={s.id} item={s} selected={s.id === selectedId} onOpen={onOpen} />);

  return (
    <>
      {bases.map(base => {
        const inBase = recorded.filter(s => s.base_version === base);
        const info = order.find(b => b.base_version === base);
        const vendor = info?.vendor_sets[0];
        const adapts = uniq([...(info?.adapt_versions.map(a => a.adapt_version) ?? []), ...inBase.map(s => s.adapt_version)])
          .filter(a => inBase.some(s => s.adapt_version === a));
        return (
          <div key={base ?? '-'} role="group" aria-label={base ? `베이스 ${base}` : '베이스 미기록'} className={BASE_GROUP}>
            <div className={BASE_HEAD}>
              {base
                ? <div className="flex items-center gap-1.5"><span className={`text-[11.5px] font-semibold ${MUTED}`}>베이스</span><span className={`text-[13.5px] font-bold ${STRONG}`}>{base}</span></div>
                : <span className={`text-[13.5px] font-bold ${STRONG}`}>베이스 미기록</span>}
              {vendor && (
                <div className={`mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12px] ${TEXT}`}>
                  <span>베이스 변경: {vendor.previous_version ?? '이전 베이스'} → {base} (PR {vendor.pr_count}건)</span>
                  <button type="button" onClick={() => onOpen(vendor.id)} className={LINK}>베이스 변경 건</button>
                </div>
              )}
            </div>
            {adapts.map(a => {
              const list = inBase.filter(s => s.adapt_version === a);
              const counts = `건 ${list.length} · 변경 ${list.reduce((t, s) => t + s.row_count, 0)}줄`;
              return (
                <div key={a ?? '-'}>
                  {a ? (
                    <button type="button" onClick={() => onOpenVersion(a)} aria-current={selectedVersion === a ? 'true' : undefined}
                      className={`${VER_HEAD} ${selectedVersion === a ? VER_ON : `${VER_BG} hover:bg-slate-100/80 dark:hover:bg-slate-800 v2:hover:bg-[var(--v2-hover)]`}`}>
                      <span className={`text-[13px] font-bold tabular-nums ${selectedVersion === a ? 'text-blue-700 dark:text-sky-300' : STRONG}`}>{a}</span>
                      <span className={`text-[11.5px] ${MUTED}`}>{counts} · 모아 보기</span>
                    </button>
                  ) : (
                    <div className={`${VER_HEAD} ${VER_BG}`}>
                      <span className={`text-[12.5px] font-semibold ${MUTED}`}>적응자료 버전 미기록</span>
                      <span className={`text-[11.5px] ${MUTED}`}>{counts}</span>
                    </div>
                  )}
                  {rows(list)}
                </div>
              );
            })}
          </div>
        );
      })}
      {none.length > 0 && (
        <div role="group" aria-label="버전 미기록" className={BASE_GROUP}>
          <div className={BASE_HEAD}>
            <span className={`text-[13.5px] font-bold ${STRONG}`}>버전 미기록</span>
            <div className={`mt-0.5 text-[12px] ${MUTED}`}>결과배포가 비어 있는 건 (반려·보류 포함)</div>
          </div>
          {rows(none)}
        </div>
      )}
    </>
  );
}
