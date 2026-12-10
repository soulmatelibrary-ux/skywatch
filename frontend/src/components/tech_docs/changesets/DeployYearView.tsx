// 배포 1년 보기 (작업 024 2-1, 변경 건 보기 첫 화면): 머리 [1년 보기|건 목록] → ① 파일 놓기 → 연도·2주 표시 → 배포일 없음 → 달별 줄.
import { Fragment, type ReactNode } from 'react';
import type { DeployRow, DeployYear } from '../../../types/deploySet';
import type { QueryStatus } from '../../../hooks/useChangeSetQueries';
import { filterRows, hasYearFilters, yearRowKey, type YearFilters } from '../../../utils/deployStatus';
import { openDeploySetPopup } from '../../../utils/openChangeSetPopup';
import { V2_PANEL_HEAD } from '../../common/v2Styles';
import { CommitteeDropZone } from './CommitteeDropZone';
import { DeployRowDocs } from './DeployRowDocs';
import { DeployYearRow, YEAR_GRID, type MissingTarget } from './DeployYearRow';
import { DueSummary } from './DueSummary';
import { PaneMessage } from './PaneMessage';
import { INPUT, MUTED, SEG_WRAP, STRONG, segBtn } from './csStyles';

interface Props {
  data: DeployYear | null;
  status: QueryStatus;
  reload: () => void;
  onYear: (y: number) => void;
  /** 고른 연도(없으면 올해)·고를 수 있는 연도 — 다시 읽는 동안에도 유지 */
  year: number | null;
  years: number[];
  filters: YearFilters;
  onClearFilters: () => void;
  onLateFilter: (lateYears: number[]) => void;
  openKey: string | null;
  /** 줄 누르기(좁은 창 = 펼침, 넓은 창 = 펼침 + 오른쪽 자세히) */
  onRow: (key: string, row: DeployRow) => void;
  /** 오른쪽 칸에 보이는 줄 */
  isSelected: (row: DeployRow) => boolean;
  pending: ReactNode;
  onGroupList: () => void;
  onFiles: (files: File[]) => void;
  onOpenDoc: (techDocId: number) => void;
  onOpenDeploy: (id: number) => void;
  onOpenSet: (id: number) => void;
  onMissing: (t: MissingTarget) => void;
}

const MON = `sticky top-0 z-[1] border-b border-slate-200 bg-slate-50 px-4 py-1.5 text-[13px] font-bold dark:border-slate-700 dark:bg-slate-800 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] ${STRONG}`;

export function DeployYearView(p: Props) {
  const { data, status } = p;
  const rows = data ? filterRows(data.rows, p.filters) : [];
  const undated = data ? filterRows(data.undated, p.filters) : [];
  const months = [...new Set(rows.map(r => (r.applied_date ?? '').slice(0, 7)))];
  const showDue = () => {
    const late = data?.due.late ?? [];
    if (late.length === 1) p.onOpenDeploy(late[0].id);
    else if (late.length) p.onLateFilter([...new Set(late.map(x => Number(x.applied_date.slice(0, 4))))]);
    else if (data?.due.soon.length) p.onOpenDeploy(data.due.soon[0].id);
  };
  const renderRow = (r: DeployRow) => {
    const key = yearRowKey(r);
    const open = p.openKey === key;
    return (
      <Fragment key={key}>
        <DeployYearRow row={r} open={open} selected={p.isSelected(r)} onToggle={() => p.onRow(key, r)} onOpenDoc={p.onOpenDoc} onMissing={p.onMissing} />
        {open && <DeployRowDocs row={r} onOpenDoc={p.onOpenDoc}
          onDetail={() => (r.id ? p.onOpenDeploy(r.id) : r.items[0] && p.onOpenSet(r.items[0].id))}
          onPopup={r.id ? () => openDeploySetPopup(r.id ?? 0) : undefined} />}
      </Fragment>
    );
  };

  let body: ReactNode;
  if (status === 'error' && !data) {
    body = <PaneMessage error title="불러오지 못했습니다." text="서버 연결을 확인하세요. 문서 보기는 그대로 됩니다." action={{ label: '다시 불러오기', onClick: p.reload }} />;
  } else if (!data) {
    body = <PaneMessage title="불러오는 중…" />;
  } else if (!rows.length && !undated.length && hasYearFilters(p.filters)) {
    body = <>{p.pending}<PaneMessage title="조건에 맞는 배포가 없습니다." action={{ label: '조건 지우기', onClick: p.onClearFilters }} /></>;
  } else if (!rows.length && !undated.length && !data.pending.length) {
    body = <PaneMessage title={`${data.year}년 배포 기록이 없습니다.`} text="위 칸에 심의 문서를 놓으면 시작합니다." />;
  } else {
    body = (
      <>
        {p.pending}
        <div className={`${YEAR_GRID} border-b border-slate-200 bg-slate-50 px-4 py-1.5 text-[12px] font-semibold dark:border-slate-700 dark:bg-slate-800/60 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] @max-[900px]:hidden ${MUTED}`}>
          <span>배포일</span><span>종류</span><span>심의 건 · 근거</span><span>배포 근거 · 상태</span>
        </div>
        {undated.length > 0 && <><div className={MON}>배포일 미정</div>{undated.map(renderRow)}</>}
        {months.map(m => <Fragment key={m}><div className={MON}>{Number(m.slice(5, 7))}월</div>{rows.filter(r => (r.applied_date ?? '').startsWith(m)).map(renderRow)}</Fragment>)}
      </>
    );
  }

  return (
    <>
      <div className={`flex h-[44px] shrink-0 items-center gap-2 border-b border-slate-200/90 bg-slate-50/90 px-4 text-[13px] dark:border-slate-700/85 dark:bg-slate-800/85 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] ${V2_PANEL_HEAD}`}>
        <span className="h-[7px] w-[7px] shrink-0 rounded-xs bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]" />
        <b className={`font-bold ${STRONG}`}>배포 1년 보기</b>
        <span className="flex-1" />
        <span role="group" aria-label="보기" className={SEG_WRAP}>
          <button type="button" aria-pressed="true" className={segBtn(true)}>1년 보기</button>
          <button type="button" aria-pressed="false" onClick={p.onGroupList} className={segBtn(false)}>건 목록</button>
        </span>
      </div>
      <CommitteeDropZone onFiles={p.onFiles} />
      <div className="flex shrink-0 items-center gap-2.5 px-4 pb-2 pt-2.5">
        <select aria-label="연도" value={p.year ?? data?.year ?? new Date().getFullYear()} onChange={e => p.onYear(Number(e.target.value))}
          className={`${INPUT} h-[32px] text-[15px] font-bold tabular-nums ${STRONG}`}>
          {(p.years.length ? p.years : [new Date().getFullYear()]).map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <span className="flex-1" />
        {data && <DueSummary due={data.due} onShow={showDue} />}
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" aria-busy={status === 'loading'}>{body}</div>
    </>
  );
}
