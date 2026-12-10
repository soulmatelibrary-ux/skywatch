// 대상 이력 (2-4·2-13 D, ?target=종류|이름): 머리(마지막 기록값 30px 또는 마지막 상태 24px, 마지막 기록 정의, 안내)
// → 값 계단선(조건 맞을 때만) → 바뀐 기록 [최근 순|오래된 순] → 줄. [엑셀로 내려받기]. 입력 칸 없음(현재값은 계산).
import { useEffect, useState } from 'react';
import { useTargetHistory } from '../../../hooks/useChangeSetQueries';
import { useChangeSetExcel } from '../../../hooks/useChangeSetExcel';
import { setWindowTitle } from '../../../utils/popupGeometry';
import { canStepChart } from '../../../utils/stepChart';
import { ChangeSetPaneHeader } from './ChangeSetPaneHeader';
import { PaneMessage } from './PaneMessage';
import { TargetHistoryHead } from './TargetHistoryHead';
import { TargetHistoryRow } from './TargetHistoryRow';
import { ValueStepChart } from './ValueStepChart';
import { BTN_SM, SEG_WRAP, STRONG, segBtn, CLOSE_LABEL } from './csStyles';

interface Props {
  kind: string;
  name: string;
  back: { label: string; onClick: () => void } | null;
  onOpenSet: (id: number) => void;
  onOpenDoc: (techDocId: number) => void;
  /** 기록이 있는 대상을 열면 "최근 본 대상"에 넣는다 */
  onSeen?: (kind: string, name: string) => void;
}

export function TargetHistory({ kind, name, back, onOpenSet, onOpenDoc, onSeen }: Props) {
  const { data, status, reload } = useTargetHistory(kind, name);
  const excel = useChangeSetExcel();
  const [desc, setDesc] = useState(true);
  const rows = data?.rows ?? [];
  const shownKind = data?.target_kind ?? kind;
  const shownName = data?.target_name ?? name;

  useEffect(() => { setWindowTitle(`대상 이력 · ${shownKind} ${shownName}`); }, [shownKind, shownName]);
  useEffect(() => { if (data?.count) onSeen?.(data.target_kind, data.target_name); }, [data, onSeen]);

  const oldestFirst = [...rows].reverse();
  const points = oldestFirst.map(r => ({ date: r.date, before: r.val_before, after: r.val_after, action: r.action }));

  let body;
  if (status === 'error') {
    body = <PaneMessage error title="대상 이력을 불러오지 못했습니다." text="서버 연결을 확인한 뒤 다시 불러오세요." action={{ label: '다시 불러오기', onClick: reload }} />;
  } else if (!data) {
    body = <PaneMessage title="불러오는 중…" />;
  } else if (!rows.length) {
    body = <PaneMessage title={`${shownKind} "${shownName}"은 아직 기록된 변경이 없습니다.`} text={'변경 건의 "수정" 칸에서 이 대상으로 변경 줄을 적으면 여기에 쌓입니다.'} />;
  } else {
    body = (
      <div className="@container min-h-0 flex-1 overflow-y-auto px-5 pb-10 pt-4 text-[14px]">
        <TargetHistoryHead kind={shownKind} name={shownName} rows={rows} />
        {canStepChart(points) && <ValueStepChart points={points} />}
        <div className="mb-1 mt-3.5 flex flex-wrap items-center gap-2">
          <h3 className={`text-[15px] font-bold ${STRONG}`}>바뀐 기록</h3>
          <span className="flex-1" />
          <span role="group" aria-label="정렬" className={SEG_WRAP}>
            <button type="button" aria-pressed={desc} onClick={() => setDesc(true)} className={segBtn(desc)}>최근 순</button>
            <button type="button" aria-pressed={!desc} onClick={() => setDesc(false)} className={segBtn(!desc)}>오래된 순</button>
          </span>
        </div>
        <div role="list" aria-label="바뀐 기록">
          {(desc ? rows : oldestFirst).map(r => (
            <TargetHistoryRow key={r.id} row={r} latest={r === rows[0]} onOpenSet={onOpenSet} onOpenDoc={onOpenDoc} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <ChangeSetPaneHeader back={back} title={back && back.label !== CLOSE_LABEL ? undefined : '대상 이력'}>
        {rows.length > 0 && (
          <button type="button" disabled={excel.busy} onClick={() => void excel.historyExcel(shownKind, shownName)} className={BTN_SM}>
            {excel.busy ? '만드는 중…' : '엑셀로 내려받기'}
          </button>
        )}
      </ChangeSetPaneHeader>
      {body}
    </>
  );
}
