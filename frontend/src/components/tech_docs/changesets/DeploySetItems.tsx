// 묶음 자세히 "심의 건" 절 (작업 024 2-4): 줄 = 번호 · 제목(누르면 심의 건 자세히) · 심의 근거 칩 · [옮기기](배포일 고르기가 줄 안에) · [빼기](바로 + 되돌리기)
import { useState } from 'react';
import type { CommitteeChip, DeployOptions } from '../../../types/deploySet';
import { noLabel } from '../../../utils/committeeNo';
import { NO_PICK, pickReady, type DatePick } from '../../../utils/deployPick';
import { DeployDatePicker } from './DeployDatePicker';
import { EvidenceChip } from './DeployChips';
import { BOX, BTN_SM, MUTED, PRIMARY_SM, STRONG } from './csStyles';

interface Props {
  deployId: number;
  items: CommitteeChip[];
  options: DeployOptions | null;
  onOpenSet: (id: number) => void;
  onOpenDoc: (techDocId: number) => void;
  onRemove: (s: CommitteeChip) => void;
  onMove: (s: CommitteeChip, pick: DatePick) => Promise<boolean>;
}

export function DeploySetItems({ deployId, items, options, onOpenSet, onOpenDoc, onRemove, onMove }: Props) {
  const [moving, setMoving] = useState<number | null>(null);
  const [pick, setPick] = useState<DatePick>(NO_PICK);
  const [busy, setBusy] = useState(false);
  if (!items.length) return <p className={`text-[13px] ${MUTED}`}>담긴 심의 건이 없습니다.</p>;
  const move = async (s: CommitteeChip) => {
    setBusy(true);
    const ok = await onMove(s, pick);
    setBusy(false);
    if (ok) { setMoving(null); setPick(NO_PICK); }
  };
  return (
    <div className={BOX}>
      {items.map(s => (
        <div key={s.id} className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-b border-slate-100 px-2.5 py-2 text-[13px] last:border-b-0 dark:border-slate-800 v2:border-[var(--v2-line-soft)]">
          {s.doc_no && <span className={`text-[12.5px] font-bold tabular-nums ${STRONG}`}>{noLabel(s.doc_no)}</span>}
          <button type="button" onClick={() => onOpenSet(s.id)} className={`min-w-[140px] flex-1 text-left font-semibold hover:underline ${STRONG}`}>{s.title}</button>
          <EvidenceChip label="요청" what="심의 요청" docs={s.request_docs} onOpenDoc={onOpenDoc} />
          <EvidenceChip label="결과" what="심의 결과" docs={s.result_docs} onOpenDoc={onOpenDoc} />
          <button type="button" aria-expanded={moving === s.id} onClick={() => { setMoving(moving === s.id ? null : s.id); setPick(NO_PICK); }} className={BTN_SM}>옮기기</button>
          <button type="button" onClick={() => onRemove(s)} className={BTN_SM}>빼기</button>
          {moving === s.id && (
            <span className="flex basis-full flex-wrap items-center gap-2 pt-1">
              <DeployDatePicker options={options} value={pick} onChange={setPick} excludeId={deployId} label="옮길 배포일" />
              <button type="button" disabled={!pickReady(pick) || busy} onClick={() => void move(s)} className={PRIMARY_SM}>{busy ? '옮기는 중…' : '여기로 옮기기'}</button>
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
