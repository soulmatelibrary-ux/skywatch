// 제작사 수정본(베이스 변경) 건의 PR 수정본 상자: border-l-4 제거, 메인화면 카드 스타일 통일
import type { PrBaseSummary } from '../../../types/changeSet';
import { openPrBatch } from '../../../utils/openChangeSetPopup';
import { BOX, BTN_SM, MUTED, STRONG } from './csStyles';

interface Props {
  baseVersion: string | null;
  summary: PrBaseSummary | null;
  loading?: boolean;
}

export function PrBaseBox({ baseVersion, summary, loading }: Props) {
  const total = summary?.pr_count ?? 0;
  const done = summary?.verified_count ?? 0;
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className={`mb-2.5 px-3.5 py-2.5 ${BOX}`}>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[11.5px] font-semibold text-blue-700 dark:bg-sky-500/15 dark:text-sky-300">제작사 수정본</span>
        <b className={`text-[14px] ${STRONG}`}>{baseVersion || summary?.sw_version || '베이스 미기록'}</b>
        {summary?.previous_version && <span className={`text-[12px] ${MUTED}`}>이전 베이스 {summary.previous_version}</span>}
        <span className="flex-1" />
        {summary && <button type="button" onClick={() => openPrBatch(summary.batch_id)} className={BTN_SM}>PR 버전 검증 열기</button>}
      </div>
      {loading && <p className={`mt-1.5 text-[12.5px] ${MUTED}`}>PR 검증 현황을 불러오는 중…</p>}
      {!loading && summary?.error && (
        <p className={`mt-1.5 text-[12.5px] ${MUTED}`}>PR 검증 현황을 불러오지 못했습니다. [PR 버전 검증 열기]로 직접 확인하세요.</p>
      )}
      {!loading && summary && !summary.error && (
        <>
          <div role="img" aria-label={`PR ${total}건 중 검증 완료 ${done}건`}
            className="mb-1 mt-2 flex h-[7px] max-w-[420px] overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <i className="block rounded-full bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]" style={{ width: `${pct}%` }} />
          </div>
          <p className={`text-[12px] tabular-nums ${MUTED}`}>
            PR {total}건 · 검증 완료 {done}건 · 남은 검증 {summary.remaining_count ?? total - done}건 (PR 버전 검증 {summary.batch_no ?? ''} 기준)
          </p>
        </>
      )}
      {!summary && !loading && <p className={`mt-1.5 text-[12px] ${MUTED}`}>PR 버전 검증과 아직 연결되지 않았습니다. 접수 [고치기]에서 베이스 버전을 고르면 연결됩니다.</p>}
    </div>
  );
}
