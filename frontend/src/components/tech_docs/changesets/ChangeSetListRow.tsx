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
}

export function ChangeSetListRow({ item: s, selected, q, onOpen }: Props) {
  const label = setLabel(s);
  return (
    <button
      type="button"
      onClick={() => onOpen(s.id)}
      aria-current={selected ? 'true' : undefined}
      style={{ '--edge': selected ? 'var(--v2-accent)' : 'transparent' } as CSSProperties}
      className={`block w-full border-b border-slate-100 px-3.5 py-2.5 text-left transition dark:border-slate-800/90 ${
        selected
          ? 'bg-blue-50/80 dark:bg-sky-500/15 v2:bg-[var(--v2-sel)]'
          : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/60'
      } ${V2_ROW}`}
    >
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
    </button>
  );
}
