// 접수 칸 내용 — 출처별 (2-13 F): 전산개발위 / 요청부서 / 자체 수정 / 제작사 수정본
import type { ReactNode } from 'react';
import type { ChangeSetDetail } from '../../../types/changeSet';
import { dshort } from '../../../utils/changeSetFormat';
import { PrBaseBox } from './PrBaseBox';
import { EMPTY_BOX, MUTED, SUB_BOX, TEXT } from './csStyles';

/** 두 쌍씩 놓는 이름:값 표 — 칸이 좁으면(760 미만) 한 쌍씩 */
export function KeyValues({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="mb-2.5 grid grid-cols-[auto_1fr_auto_1fr] gap-x-3.5 gap-y-1 text-[13px] @max-[760px]:grid-cols-[auto_1fr]">
      {items.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className={MUTED}>{k}</dt>
          <dd className={`min-w-0 break-words ${TEXT}`}>{v || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

export function IntakeBySource({ d, docs }: { d: ChangeSetDetail; docs: ReactNode }) {
  if (d.source === 'request') {
    return (
      <>
        <KeyValues items={[['요청 부서', d.request_dept], ['요청일', dshort(d.request_date)], ['요청 문서번호', d.doc_no], ['유형', d.change_type], ['회신', d.reply]]} />
        {docs}
      </>
    );
  }
  if (d.source === 'self') {
    return (
      <>
        <div className={`${SUB_BOX} mb-2.5 px-3.5 py-2.5 text-[13px] ${TEXT}`}>
          자체 수정 — 접수 문서 없음.{d.proposer_name && <> 발의 <b>{d.proposer_name}</b></>}{d.change_type && <span className={MUTED}> · {d.change_type}</span>}
        </div>
        {docs}
      </>
    );
  }
  if (d.source === 'vendor') {
    return (
      <>
        <PrBaseBox baseVersion={d.base_version} summary={d.pr_summary} />
        {docs}
      </>
    );
  }
  if (!d.stages.intake) {
    return <div className={EMPTY_BOX}>원본 문서·문서번호가 없습니다. 나중에 받은 심의결과가 있으면 연결하세요.</div>;
  }
  return (
    <>
      <KeyValues items={[['문서번호', d.doc_no], ['회의일', dshort(d.meeting_date)], ['유형', d.change_type], ['심의 결과', d.review_result]]} />
      {docs}
    </>
  );
}
