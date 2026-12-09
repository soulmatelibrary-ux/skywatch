import { useEffect, useState } from 'react';
import { issueApi } from '../../services/api/issueApi';
import type { IssueListItem } from '../../types/issue';
import { PR_BTN, PR_INPUT, PR_MODAL_BACKDROP, PR_MODAL_PANEL, PR_PRIMARY, PR_SOFT_BTN, PrSearchIcon } from '../issues/PrSectionBar';

const normVersion = (v: string | null | undefined) => (v ?? '').toLowerCase().replace(/skyline|\s/g, '');

interface Props {
  version: string;
  excludeIssueIds: number[];
  onAdd: (issues: IssueListItem[]) => void;
  onClose: () => void;
}

export function PrBatchIssuePicker({ version, excludeIssueIds, onAdd, onClose }: Props) {
  const [keyword, setKeyword] = useState('');
  const [openOnly, setOpenOnly] = useState(true);
  const [items, setItems] = useState<IssueListItem[]>([]);
  // 검색어를 바꿔도 앞서 고른 PR이 유지되도록 선택한 PR 자체를 보관한다.
  const [selected, setSelected] = useState<Map<number, IssueListItem>>(new Map());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      issueApi.list({ keyword: keyword || undefined, status: openOnly ? '진행중' : undefined, limit: 500 })
        .then(r => setItems(r.data.data?.items ?? []))
        .catch(() => setItems([]))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [keyword, openOnly]);

  const available = items.filter(i => !excludeIssueIds.includes(i.id));
  const versionMatches = available.filter(i => normVersion(i.mod_version) === normVersion(version));
  const toggle = (issue: IssueListItem) => setSelected(s => {
    const next = new Map(s);
    if (next.has(issue.id)) next.delete(issue.id); else next.set(issue.id, issue);
    return next;
  });
  const selectAll = (list: IssueListItem[]) => setSelected(s => new Map([...s, ...list.map(i => [i.id, i] as const)]));

  return (
    <div className={`${PR_MODAL_BACKDROP} z-[70]`} onClick={onClose}>
      <div className={`${PR_MODAL_PANEL} max-h-[85vh] w-full max-w-2xl`} onClick={e => e.stopPropagation()}>
        <div className="space-y-2.5 border-b border-slate-200/90 bg-slate-50/80 px-5 py-3.5 dark:border-slate-700/85 dark:bg-slate-800/70 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
          <h3 className="text-[14.5px] font-bold text-slate-800 dark:text-slate-100">개별 PR 목록에서 이번 버전({version}) PR 선택</h3>
          <div className="relative">
            <PrSearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              autoFocus
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              placeholder="PR번호·제목·키워드 검색"
              className={`w-full pl-8 ${PR_INPUT}`}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5 text-[12px]">
            <label className="flex cursor-pointer items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <input type="checkbox" className="accent-blue-600" checked={openOnly} onChange={e => setOpenOnly(e.target.checked)} />
              진행중(미수정) PR만
            </label>
            {versionMatches.length > 0 && (
              <button type="button" onClick={() => selectAll(versionMatches)} className={PR_SOFT_BTN.replace('h-[30px]', 'h-[26px]').replace('text-[12px]', 'text-[11.5px]')}>
                수정버전이 {version}인 PR {versionMatches.length}건 모두 선택
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 space-y-0.5 overflow-y-auto p-2.5">
          {loading && <p className="py-8 text-center text-[12.5px] text-slate-500 dark:text-slate-400">검색 중…</p>}
          {!loading && !available.length && <p className="py-8 text-center text-[12.5px] text-slate-500 dark:text-slate-400">검색 결과가 없습니다.</p>}
          {!loading && available.map(issue => {
            const checked = selected.has(issue.id);
            return (
              <label
                key={issue.id}
                className={`flex cursor-pointer items-start gap-2.5 rounded-lg px-3 py-2 transition ${
                  checked
                    ? 'bg-blue-50/75 dark:bg-sky-500/15 v2:bg-[var(--v2-accent-soft)]'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/70 v2:hover:bg-[var(--v2-hover)]'
                }`}
              >
                <input type="checkbox" className="mt-1 accent-blue-600" checked={checked} onChange={() => toggle(issue)} />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                    <span className="font-mono font-bold text-blue-700 dark:text-sky-300">{issue.kac_pr_no || issue.lm_pr_no || `#${issue.id}`}</span>
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">{issue.status}</span>
                    {(issue.version || issue.mod_version) && (
                      <span className="font-mono text-slate-500 dark:text-slate-400">{issue.version ?? '-'} → {issue.mod_version ?? '-'}</span>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-[13px] font-medium text-slate-800 dark:text-slate-100">{issue.title}</span>
                </span>
              </label>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200/90 bg-slate-50/70 px-5 py-3 dark:border-slate-700/85 dark:bg-slate-800/60 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
          <span className="text-[12.5px] font-medium text-slate-600 dark:text-slate-300">{selected.size}건 선택됨</span>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={PR_BTN}>취소</button>
            <button type="button" onClick={() => onAdd([...selected.values()])} disabled={!selected.size} className={PR_PRIMARY}>
              선택 PR 등록
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
