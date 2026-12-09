/** 변경 건 접수·결과배포 칸 작성 중 값 (작업 014 새 건·고치기 공용) */
import type { ChangeSetDetail, ChangeSetFieldsInput, ChangeSetPrefill, ChangeSetSource, ChangeType, ReviewResult } from '../types/changeSet';

export interface SetDraft {
  source: ChangeSetSource;
  title: string;
  doc_no: string;
  change_type: ChangeType | null;
  meeting_date: string;
  review_result: ReviewResult | null;
  request_dept: string;
  request_date: string;
  reply: string;
  base_version: string;
  pr_batch_id: number | null;
  adapt_version: string;
  applied_date: string;
}

/** "본문에서 찾음" 칩 — 칸 이름 → 원문 한 줄. 근무자가 그 칸을 고치면 지운다 */
export type FoundLines = Partial<Record<'doc_no' | 'title' | 'meeting_date' | 'change_type', string>>;

export function emptySetDraft(source: ChangeSetSource): SetDraft {
  return {
    source, title: '', doc_no: '', change_type: null, meeting_date: '', review_result: null, request_dept: '', request_date: '',
    reply: '', base_version: '', pr_batch_id: null, adapt_version: '', applied_date: '',
  };
}

export function detailToDraft(d: ChangeSetDetail): SetDraft {
  return {
    source: d.source, title: d.title, doc_no: d.doc_no ?? '', change_type: d.change_type, meeting_date: d.meeting_date ?? '',
    review_result: d.review_result, request_dept: d.request_dept ?? '', request_date: d.request_date ?? '', reply: d.reply ?? '',
    base_version: d.base_version ?? '', pr_batch_id: d.pr_batch_id, adapt_version: d.adapt_version ?? '', applied_date: d.applied_date ?? '',
  };
}

/** 미리 채움(전산개발위 원본) — 찾은 값과 원문 줄 */
export function draftFromPrefill(p: ChangeSetPrefill): { draft: SetDraft; found: FoundLines } {
  const draft = { ...emptySetDraft('committee'), doc_no: p.doc_no ?? '', title: p.title ?? p.tech_doc_title ?? '', meeting_date: p.meeting_date ?? '', change_type: p.change_type };
  const found: FoundLines = {};
  if (p.doc_no && p.found_lines.doc_no) found.doc_no = p.found_lines.doc_no;
  if (p.title && p.found_lines.doc_no) found.title = p.found_lines.doc_no;
  if (p.meeting_date && p.found_lines.meeting_date) found.meeting_date = p.found_lines.meeting_date;
  if (p.change_type && p.found_lines.change_type) found.change_type = p.found_lines.change_type;
  return { draft, found };
}

const s = (v: string) => (v.trim() ? v.trim() : null);

/** 접수 칸 — 출처에 따라 쓰는 칸만 보낸다(다른 출처 칸은 비움) */
export function intakeFields(d: SetDraft): ChangeSetFieldsInput & { source: ChangeSetSource; title: string } {
  const committee = d.source === 'committee';
  const request = d.source === 'request';
  return {
    source: d.source,
    title: d.title.trim(),
    doc_no: committee || request ? s(d.doc_no) : null,
    meeting_date: committee ? s(d.meeting_date) : null,
    review_result: committee ? d.review_result : null,
    request_dept: request ? s(d.request_dept) : null,
    request_date: request ? s(d.request_date) : null,
    reply: request ? s(d.reply) : null,
    change_type: d.change_type,
    ...(d.source === 'vendor' ? { base_version: s(d.base_version), pr_batch_id: d.pr_batch_id } : {}),
  };
}

export function releaseFields(d: SetDraft): ChangeSetFieldsInput {
  return { base_version: s(d.base_version), pr_batch_id: d.pr_batch_id, adapt_version: s(d.adapt_version), applied_date: s(d.applied_date) };
}
