/** 건 상세 단계 칸 요약 글 (2-3 StageStrip·2-14 A). 채움 여부는 서버 계산(stages)을 따른다 */
import type { ChangeSetDetail, DocRole } from '../types/changeSet';
import { sortKinds } from '../constants/changeTargets';
import { dshort, hasHtmlContent } from './changeSetFormat';

export type StageKey = 'intake' | 'review' | 'work' | 'release';
export const STAGES: { key: StageKey; name: string }[] = [
  { key: 'intake', name: '접수' }, { key: 'review', name: '검토' }, { key: 'work', name: '수정' }, { key: 'release', name: '결과배포' },
];

export interface StageSummary { filled: boolean; quiet: boolean; text: string }

export function stageSummaries(d: ChangeSetDetail): Record<StageKey, StageSummary> {
  const docs = (role: DocRole) => d.docs.filter(x => x.role === role).length;
  const join = (parts: (string | number | false | null | undefined)[]) => parts.filter(Boolean).join(', ');
  const st = d.stages;

  let intake: StageSummary;
  if (d.source === 'self') intake = { filled: true, quiet: true, text: '자체 수정 — 접수 문서 없음' };
  else if (d.source === 'request') intake = { filled: st.intake, quiet: false, text: st.intake ? `${d.request_dept ?? ''} 요청`.trim() : '비어 있음' };
  else if (d.source === 'vendor') intake = { filled: st.intake, quiet: false, text: st.intake ? `제작사 ${d.base_version ?? ''}`.trim() : '비어 있음' };
  else {
    intake = {
      filled: st.intake, quiet: false,
      text: st.intake ? join([d.review_result, docs('원본') && `원본 ${docs('원본')}`]) || '적힘' : '비어 있음 — 접수 문서 없이 바로 고친 건',
    };
  }

  const hasMemo = hasHtmlContent(d.review_note);
  const review = { filled: st.review, quiet: false, text: st.review ? join([hasMemo && '메모', docs('검토자료') && `자료 ${docs('검토자료')}`]) || '적힘' : '비어 있음 — 건너뛰어도 됩니다' };

  const kinds = sortKinds(d.rows.map(r => r.target_kind));
  const kindText = `${kinds.slice(0, 3).join(', ')}${kinds.length > 3 ? ' 등' : ''}`;
  let workText = '비어 있음';
  if (st.has_work_note && d.rows.length) workText = `작업 내용 · 변경 줄 ${d.rows.length}`;
  else if (st.has_work_note) workText = '작업 내용만';
  else if (d.rows.length) workText = `변경 줄 ${d.rows.length} (${kindText})`;
  else if (st.work) workText = '수정내역 문서';
  const work = { filled: st.work, quiet: false, text: workText };

  const release = {
    filled: st.release, quiet: false,
    text: st.release ? join([d.base_version, d.adapt_version, d.applied_date && `${dshort(d.applied_date)} 적용`]) || `결과문서 ${docs('결과문서')}` : '비어 있음',
  };
  return { intake, review, work, release };
}
