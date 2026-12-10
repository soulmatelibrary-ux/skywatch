// 변경 건 목록 한 줄: 1줄 출처·번호·유형·심의 / 2줄 제목 / 3줄 날짜·단계 막대·동작 수·버전 / (찾기) 작업 내용 발췌
import type { CSSProperties, ReactNode } from 'react';
import type { ChangeSetListItem } from '../../../types/changeSet';
import { ACTION_KEYS, ACTIONS } from '../../../constants/changeTargets';
import { dshort, setLabel } from '../../../utils/changeSetFormat';
import { V2_ROW } from '../../common/v2Styles';
import { ReviewBadge, SourceChip, StageMeter, TypeBadge, VersionChip } from './ChangeSetChips';
import { HighlightText } from './HighlightText';
import { MUTED, STRONG } from './csStyles';
import { md } from '../../../utils/deployStatus';
import { DeployStatusBadge } from './DeployChips';

function dateText(s: ChangeSetListItem): string {
  if (s.meeting_date) return `회의 ${dshort(s.meeting_date)}`;
  if (s.work_date) return `수정 ${dshort(s.work_date)}`;
  if (s.applied_date) return `적용 ${dshort(s.applied_date)}`;
  return dshort(s.rep_date);
}

function countsText(s: ChangeSetListItem): ReactNode {
  const parts = ACTION_KEYS.filter(k => s.action_counts[k]).map(k => `${ACTIONS[k].label} ${s.action_counts[k]}`);
  if (!parts.length) return s.stages.has_work_note ? '작업 내용만' : '변경 줄 없음';
  return (s.stages.has_work_note ? ['작업 내용', ...parts] : parts).map(p => <span key={p}>{p}</span>);
}

interface Props {
  item: ChangeSetListItem;
  selected: boolean;
  q?: string;
  onOpen: (id: number) => void;
  /** 묶기 고름(작업 033 2-3). onCheck 가 없으면(버전 목록) 체크칸 없이 예전 마크업 그대로 */
  checked?: boolean;
  onCheck?: (shift: boolean) => void;
}

const SEL_BG = 'bg-blue-50/80 dark:bg-sky-500/15 v2:bg-[var(--v2-sel)]';
const HOVER_BG = 'hover:bg-slate-50/90 dark:hover:bg-slate-800/60';
/** 고른 줄은 v2 마우스 올림 바탕이 호박 바탕을 덮지 않게 왼쪽 띠·선만 */
const V2_ROW_PICKED = 'v2:shadow-[inset_3px_0_0_var(--edge,transparent)] v2:border-[var(--v2-line-soft)]';

export function ChangeSetListRow({ item: s, selected, q, onOpen, checked = false, onCheck }: Props) {
  const label = setLabel(s);
  const edge = { '--edge': selected ? 'var(--v2-accent)' : 'transparent' } as CSSProperties;
  const content = <RowContent s={s} label={label} selected={selected} q={q} />;
  if (onCheck) {
    return (
      <div style={edge} className={`flex items-stretch border-b border-slate-100 transition dark:border-slate-800/90 ${
        selected ? SEL_BG : checked ? 'bg-amber-50/55 dark:bg-amber-500/10' : HOVER_BG} ${checked && !selected ? V2_ROW_PICKED : V2_ROW}`}>
        <label className="flex w-[36px] shrink-0 cursor-pointer items-start justify-center pt-[13px]" onClick={e => e.stopPropagation()}>
          <input type="checkbox" checked={checked} readOnly onClick={e => onCheck(e.shiftKey)} aria-label={`${label || s.title} 고르기`}
            className="h-4 w-4 cursor-pointer accent-blue-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400 v2:focus-visible:outline-[var(--v2-accent)]" />
        </label>
        <button type="button" onClick={() => onOpen(s.id)} aria-current={selected ? 'true' : undefined}
          className="block min-w-0 flex-1 py-2.5 pl-0 pr-3.5 text-left">
          {content}
        </button>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={() => onOpen(s.id)}
      aria-current={selected ? 'true' : undefined}
      style={edge}
      className={`block w-full border-b border-slate-100 px-3.5 py-2.5 text-left transition dark:border-slate-800/90 ${
        selected
          ? SEL_BG
          : HOVER_BG
      } ${V2_ROW}`}
    >
      {content}
    </button>
  );
}

function RowContent({ s, label, selected, q }: { s: ChangeSetListItem; label: string; selected: boolean; q?: string }) {
  return (
    <>
      <span className="flex flex-wrap items-center gap-1.5">
        <SourceChip source={s.source} />
        <span className={`text-[12.5px] tabular-nums ${s.doc_no ? `font-bold ${STRONG}` : 'font-semibold text-slate-700 dark:text-slate-200'}`}>
          <HighlightText text={label} q={q} />
        </span>
        <TypeBadge type={s.change_type} />
        <ReviewBadge result={s.review_result} />
      </span>
      <span className={`mt-1 line-clamp-2 block text-[13.5px] font-semibold leading-snug ${selected ? 'text-blue-700 dark:text-sky-300 v2:text-[var(--v2-accent)]' : STRONG}`}>
        <HighlightText text={s.title} q={q} />
      </span>
      <span className={`mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] tabular-nums ${MUTED}`}>
        <span>{dateText(s)}</span>
        <StageMeter stages={s.stages} />
        <span className="inline-flex gap-1.5">{countsText(s)}</span>
        <VersionChip version={s.adapt_version} />
      </span>
      {s.deploys && (s.deploys.length > 0 || (s.source === 'committee' && !s.applied_date)) && (
        <span className={`mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] tabular-nums ${MUTED}`}>
          {s.deploys.length ? s.deploys.slice(0, 3).map(x => (
            <span key={x.id} className="inline-flex items-center gap-1">배포 {x.applied_date ? md(x.applied_date) : '미정'} {x.name}<DeployStatusBadge s={{ ...x, due_date: null }} /></span>
          )) : <span>{s.no_deploy ? '배포 없음' : '배포일 없음'}</span>}
        </span>
      )}
      {s.work_note_excerpt && (
        <span className={`mt-1 block text-[12px] leading-[1.5] ${MUTED}`}>작업 내용 <HighlightText text={s.work_note_excerpt} q={q} /></span>
      )}
    </>
  );
}
