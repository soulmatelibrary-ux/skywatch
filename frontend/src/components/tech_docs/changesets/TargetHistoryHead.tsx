// 대상 이력 머리: 종류 칩 + 이름 + 메타 및 마지막 기록 요약 상자 (과한 30px 포스터 숫자 제거, 메인화면 요약 카드 통일)
import type { RowAction, TargetHistoryRow } from '../../../types/changeSet';
import { dshort, setLabel } from '../../../utils/changeSetFormat';
import { KindChip } from './ChangeSetChips';
import { DefinitionDiff } from './DefinitionDiff';
import { MUTED, STRONG, SUB_BOX, TEXT } from './csStyles';

const STATE_WORD: Record<RowAction, string> = { add: '추가됨', change: '변경됨', delete: '삭제됨' };

interface Props {
  kind: string;
  name: string;
  rows: TargetHistoryRow[];
}

export function TargetHistoryHead({ kind, name, rows }: Props) {
  const last = rows[0];
  const first = rows[rows.length - 1];
  const showValue = last.action !== 'delete' && last.val_after != null;
  const where = `${setLabel(last.set)} · ${last.set.adapt_version || '버전 미기록'}`;
  const unit = rows.find(r => r.unit)?.unit;
  const system = rows.find(r => r.system)?.system;

  return (
    <header>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <KindChip text={kind} />
        <h2 className={`break-all text-[18px] font-bold leading-snug ${STRONG}`}>{name}</h2>
      </div>
      <div className={`flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] ${MUTED}`}>
        <span>시스템 <b className={`font-semibold ${TEXT}`}>{system || '—'}</b></span>
        {unit && <span>단위 <b className={`font-semibold ${TEXT}`}>{unit}</b></span>}
        <span>기록 <b className={`font-semibold tabular-nums ${TEXT}`}>{rows.length}</b>번</span>
        <span>처음 {STATE_WORD[first.action]} <b className={`font-semibold tabular-nums ${TEXT}`}>{dshort(first.date)}</b></span>
      </div>
      <div className={`mt-2.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 ${SUB_BOX}`}>
        <div>
          <span className={`block text-[11.5px] font-semibold ${MUTED}`}>{showValue ? '마지막 기록값' : '마지막 상태'}</span>
          {showValue ? (
            <span className={`mt-0.5 block text-[20px] font-bold leading-tight tabular-nums text-blue-700 dark:text-sky-300 v2:text-[var(--v2-accent)]`}>
              {last.val_after}
              {last.unit && <small className={`ml-1 text-[13px] font-semibold ${MUTED}`}>{last.unit}</small>}
            </span>
          ) : (
            <span className={`mt-0.5 block text-[17px] font-bold leading-tight ${STRONG}`}>{STATE_WORD[last.action]}</span>
          )}
          <span className={`mt-0.5 block text-[12px] tabular-nums ${MUTED}`}>{dshort(last.date)} 기록 · {where}</span>
        </div>
        <p className={`max-w-[44ch] text-[12px] leading-[1.55] ${MUTED}`}>
          변경 건에 적힌 마지막 기록입니다. 그 뒤 기록 없이 바뀌었다면 실제 시스템과 다를 수 있습니다.
        </p>
      </div>
      {last.action !== 'delete' && last.def_after && (
        <div className="mt-2.5 max-w-[640px]">
          <div className={`mb-1 text-[12px] font-semibold ${MUTED}`}>마지막 기록 정의</div>
          <DefinitionDiff before={last.def_after} after={last.def_after} />
        </div>
      )}
    </header>
  );
}
