// 1년 보기 한 줄 (작업 024 2-1): 배포일 · 종류 · 심의 건(근거 칩) · 배포 근거 칩 + 상태. 누르면 그 자리 아래 근거 문서 펼침.
// 960(오른쪽 768) 이하 = 두 열(날짜 | 나머지 세로), 가로 스크롤 없음.
import { useEffect, useRef, type CSSProperties } from 'react';
import type { CommitteeChip, DeployDocRole, DeployRow as Row, UploadKind } from '../../../types/deploySet';
import { noLabel } from '../../../utils/committeeNo';
import { md, weekday } from '../../../utils/deployStatus';
import { V2_ROW } from '../../common/v2Styles';
import { DeployKindChip, DeployStatusBadge, EvidenceChip } from './DeployChips';
import { VersionChip } from './ChangeSetChips';
import { MUTED, STRONG, TEXT } from './csStyles';

export const YEAR_GRID = 'grid grid-cols-[76px_150px_minmax(260px,1fr)_210px] gap-x-3 @max-[900px]:grid-cols-[60px_minmax(0,1fr)] @max-[900px]:gap-y-2';
const WIDE_ONLY = '@max-[900px]:col-start-2';
/** 오른쪽 칸에 보이는 줄: 왼쪽 굵은 띠(v2 는 --edge 띠를 V2_ROW 가 그림) */
const SELECTED = 'shadow-[inset_4px_0_0_#2563eb] dark:shadow-[inset_4px_0_0_#38bdf8]';

export type MissingTarget = { deploySetId: number; kind: UploadKind } | { changeSetId: number; kind: UploadKind };
const ROLE_KIND: Record<DeployDocRole, UploadKind> = { plan: 'plan', result: 'applied', confirm: 'confirm', other: 'applied' };

interface Props {
  row: Row;
  open: boolean;
  /** 오른쪽 칸에 이 줄의 묶음·심의 건이 보이는 중(작업 032) */
  selected?: boolean;
  onToggle: () => void;
  onOpenDoc: (techDocId: number) => void;
  onMissing?: (t: MissingTarget) => void;
}

/** evidence = 요청·결과 칩(심의 건에만 뜻이 있음 — 배포일 없음의 다른 출처 건은 false, 작업 033) */
export function SetChipLine({ s, onOpenDoc, onMissing, evidence = true }: { s: CommitteeChip; onOpenDoc: (id: number) => void; onMissing?: (t: MissingTarget) => void; evidence?: boolean }) {
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px]">
      {s.doc_no && <span className={`text-[13px] font-bold tabular-nums ${STRONG}`}>{noLabel(s.doc_no)}</span>}
      <span className={`min-w-0 font-semibold ${STRONG}`}>{s.title}</span>
      {s.item_place && <span className={`text-[12px] ${MUTED}`}>{s.item_place}</span>}
      {evidence && <SetEvidence s={s} onOpenDoc={onOpenDoc} onMissing={onMissing} className="ml-auto @max-[900px]:ml-0" />}
    </span>
  );
}

/** 심의 건 근거 칩(요청·결과) — 줄 단추 밖에 따로 둘 때도 쓴다(배포일 없음, 037) */
export function SetEvidence({ s, onOpenDoc, onMissing, className = '' }: { s: CommitteeChip; onOpenDoc: (id: number) => void; onMissing?: (t: MissingTarget) => void; className?: string }) {
  const miss = (kind: UploadKind) => (onMissing ? () => onMissing({ changeSetId: s.id, kind }) : undefined);
  return (
    <span className={`inline-flex shrink-0 gap-1 ${className}`}>
      <EvidenceChip label="요청" what="심의 요청" docs={s.request_docs} onOpenDoc={onOpenDoc} onMissing={miss('request')} />
      <EvidenceChip label="결과" what="심의 결과" docs={s.result_docs} onOpenDoc={onOpenDoc} onMissing={miss('result')} />
    </span>
  );
}

export function DeployEvidence({ row, onOpenDoc, onMissing }: { row: Row; onOpenDoc: (id: number) => void; onMissing?: (t: MissingTarget) => void }) {
  const of = (role: DeployDocRole) => row.docs.filter(d => d.role === role && !d.doc_deleted);
  const miss = (role: DeployDocRole) => (onMissing && row.id ? () => onMissing({ deploySetId: row.id ?? 0, kind: ROLE_KIND[role] }) : undefined);
  return (
    <span className="inline-flex flex-wrap gap-1">
      <EvidenceChip label="계획" what="적용 계획" docs={of('plan')} onOpenDoc={onOpenDoc} onMissing={miss('plan')} />
      <EvidenceChip label="결과" what="적용 결과" docs={of('result')} marked={!!row.applied_mark_at} onOpenDoc={onOpenDoc} onMissing={miss('result')} />
      <EvidenceChip label="2주" what="2주 확인" docs={of('confirm')} na={row.kind === 'non_skyline' || row.legacy}
        marked={!!row.confirmed_mark_at} onOpenDoc={onOpenDoc} onMissing={miss('confirm')} />
    </span>
  );
}

export function DeployYearRow({ row, open, selected = false, onToggle, onOpenDoc, onMissing }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  // 다른 곳(2주 알림·자세히 안 링크)에서 연 묶음도 목록에서 보이게
  useEffect(() => { if (selected) ref.current?.scrollIntoView({ block: 'nearest' }); }, [selected]);
  return (
    // 줄 전체 누르기는 마우스 편의, 키보드·화면 읽기는 날짜 칸의 펼침 버튼 하나(버튼 안 버튼 중첩 없음 — 리뷰 F9)
    <div ref={ref} onClick={onToggle} aria-current={selected || undefined}
      style={{ '--edge': open || selected ? 'var(--v2-accent)' : 'transparent' } as CSSProperties}
      className={`${YEAR_GRID} w-full cursor-pointer items-start border-b border-slate-100 px-4 py-2.5 text-left dark:border-slate-800/90 ${selected ? SELECTED : ''} ${open || selected
        ? 'bg-blue-50/85 dark:bg-sky-500/15 v2:bg-[var(--v2-sel)]' : 'bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/60 v2:bg-[var(--v2-panel)]'} ${V2_ROW}`}>
      <button type="button" aria-expanded={open} onClick={e => { e.stopPropagation(); onToggle(); }}
        aria-label={`${row.applied_date ?? '배포일 미정'} ${row.name} 근거 문서 ${open ? '접기' : '펼치기'}`}
        className={`self-start rounded text-left text-[15px] font-bold leading-tight tabular-nums hover:underline ${STRONG}`}>
        {row.applied_date ? md(row.applied_date) : '미정'}
        <small className={`block text-[12px] font-medium ${MUTED}`}>{weekday(row.applied_date)}</small>
      </button>
      <span className={`flex flex-col items-start gap-1 text-[13px] font-semibold @max-[900px]:flex-row @max-[900px]:flex-wrap @max-[900px]:items-center ${TEXT}`}>
        <DeployKindChip kind={row.kind} />
        {row.name && <span className="break-all">{row.name}</span>}
        {!row.legacy && row.adapt_version && row.adapt_version !== row.name && <VersionChip version={row.adapt_version} />}
      </span>
      <span className={`flex min-w-0 flex-col gap-1.5 ${WIDE_ONLY}`}>
        {row.items.length
          ? row.items.map(s => <SetChipLine key={s.id} s={s} onOpenDoc={onOpenDoc} onMissing={onMissing} />)
          : <span className={`text-[12.5px] ${MUTED}`}>심의 건 없음</span>}
      </span>
      <span className={`flex flex-col items-start gap-1.5 @max-[900px]:flex-row @max-[900px]:flex-wrap @max-[900px]:items-center ${WIDE_ONLY}`}>
        <DeployEvidence row={row} onOpenDoc={onOpenDoc} onMissing={onMissing} />
        <DeployStatusBadge s={row} />
      </span>
    </div>
  );
}
