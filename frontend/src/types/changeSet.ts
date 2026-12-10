/** 적응자료 변경 건 (작업 014) — 백엔드 `/api/adapt-changes` 응답·입력 형식. */
import type { DeployStatus, DeployKind, SetDeployInfo } from './deploySet';

export type ChangeSetSource = 'committee' | 'request' | 'self' | 'vendor';
export type ChangeType = '개선요청' | '긴급변경' | '정기변경';
export type ReviewResult = '승인' | '반려' | '보류';
export type DocRole = '원본' | '검토자료' | '수정내역' | '결과문서' | '기타' | '심의요청' | '심의결과';
export type RowAction = 'add' | 'change' | 'delete';

export interface ChangeSetStages {
  intake: boolean;
  review: boolean;
  /** 작업 내용·변경 줄·수정내역 문서 중 하나 */
  work: boolean;
  release: boolean;
  /** 자체 수정 건 — 접수 문서가 없어도 정상("자체 수정 — 접수 문서 없음") */
  intake_self: boolean;
  has_work_note: boolean;
}

export interface ChangeSetBrief {
  id: number;
  source: ChangeSetSource;
  doc_no: string | null;
  title: string;
  change_type: ChangeType | null;
  review_result: ReviewResult | null;
  meeting_date: string | null;
  work_date: string | null;
  applied_date: string | null;
  request_dept: string | null;
  base_version: string | null;
  adapt_version: string | null;
  pr_batch_id: number | null;
  /** 대표 날짜: 수정일 → 적용일 → 회의일 → 요청일 → 만든 날 */
  rep_date: string;
  updated_at: string;
}

export interface ChangeSetListItem extends ChangeSetBrief {
  stages: ChangeSetStages;
  row_count: number;
  action_counts: Record<RowAction, number>;
  /** 변경 줄의 대상 종류(나온 순) */
  target_kinds: string[];
  doc_count: number;
  proposer_name: string | null;
  worker_name: string | null;
  /** 찾기(q)로 불렀을 때 작업 내용에서 찾은 말 앞뒤 발췌 */
  work_note_excerpt: string | null;
  /** 작업 024 — 담긴 배포 묶음(적용일 최신 순) */
  deploys?: { id: number; applied_date: string | null; kind: DeployKind; name: string; status: DeployStatus; days_left: number | null }[];
  no_deploy?: boolean;
}

/** 문서 상세 "묶인 변경 건" 한 줄 */
export interface DocLinkedChangeSet extends ChangeSetListItem {
  role: DocRole;
}

export interface ChangeRowFile {
  id: number;
  side: 'before' | 'after';
  file_kind: 'image' | 'file';
  original_name: string;
  stored_name: string;
  file_extension: string | null;
  size_bytes: number | null;
}

export interface ChangeRowFileText {
  id: number;
  encoding: string;
  text: string;
}

export interface ChangeRowFields {
  target_kind: string;
  action: RowAction;
  target_name: string;
  system: string | null;
  val_before: string | null;
  val_after: string | null;
  unit: string | null;
  def_before: string | null;
  def_after: string | null;
  reason: string | null;
}

export interface ChangeRow extends ChangeRowFields {
  id: number;
  change_set_id: number;
  sort_order: number;
  created_by: number | null;
  created_by_name: string | null;
  updated_by: number | null;
  updated_by_name: string | null;
  created_at: string;
  updated_at: string;
  files: ChangeRowFile[];
}

export interface LinkedDocAttachment {
  id: number;
  original_name: string;
  file_extension: string | null;
  /** 첨부 본문을 꺼냈는지(hwp 추출 전이면 false) */
  has_text: boolean;
}

export interface LinkedDoc {
  link_id: number;
  tech_doc_id: number;
  role: DocRole;
  sort_order: number;
  linked_by: number | null;
  linked_at: string;
  title: string | null;
  record_date: string | null;
  project_code: string | null;
  category_code: string | null;
  doc_deleted: boolean;
  attachments: LinkedDocAttachment[];
}

export interface SameTargetSet {
  change_set_id: number;
  source: ChangeSetSource;
  doc_no: string | null;
  title: string;
  date: string;
  position: 'before' | 'after';
  row_id: number;
  target_kind: string;
  target_name: string;
  action: RowAction;
  val_before: string | null;
  val_after: string | null;
  unit: string | null;
  adapt_version: string | null;
}

/** 베이스 변경 건의 PR 수정본 현황(열 때마다 실시간 조회). 실패하면 error 에 문구 */
export interface PrBaseSummary {
  batch_id: number;
  batch_no?: string;
  sw_version?: string;
  previous_version?: string | null;
  pr_count?: number;
  verified_count?: number;
  remaining_count?: number;
  error: string | null;
}

export interface ChangeSetDetail extends ChangeSetBrief, SetDeployInfo {
  request_date: string | null;
  reply: string | null;
  review_note: string | null;
  work_note: string | null;
  proposer_id: number | null;
  proposer_name: string | null;
  worker_id: number | null;
  worker_name: string | null;
  created_by: number | null;
  created_by_name: string | null;
  created_at: string;
  updated_by: number | null;
  updated_by_name: string | null;
  stages: ChangeSetStages;
  docs: LinkedDoc[];
  rows: ChangeRow[];
  same_target_sets: SameTargetSet[];
  pr_summary: PrBaseSummary | null;
}

export interface ChangeSetListParams {
  source?: ChangeSetSource[];
  change_type?: ChangeType[];
  review_result?: ReviewResult;
  system?: string[];
  target_kind?: string;
  adapt_version?: string;
  base_version?: string;
  date_from?: string;
  date_to?: string;
  q?: string;
  page?: number;
  per_page?: number;
  /** 배포일 없는 건만(1년 보기 "배포일 없음"과 같은 규칙, 작업 033) */
  undeployed?: boolean;
}

export interface Pagination {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

/** 입력용 변경 줄 — 빈 칸은 생략 가능, 대상 이름은 서버가 normName 으로 맞춘다 */
export type ChangeRowInput = Partial<Omit<ChangeRowFields, 'target_name'>> & { target_name: string };

export interface ChangeSetFieldsInput {
  doc_no?: string | null;
  change_type?: ChangeType | null;
  meeting_date?: string | null;
  review_result?: ReviewResult | null;
  request_dept?: string | null;
  request_date?: string | null;
  reply?: string | null;
  proposer_id?: number | null;
  review_note?: string | null;
  work_note?: string | null;
  worker_id?: number | null;
  work_date?: string | null;
  base_version?: string | null;
  pr_batch_id?: number | null;
  adapt_version?: string | null;
  applied_date?: string | null;
}

export interface DocLinkInput {
  tech_doc_id: number;
  role?: DocRole;
  sort_order?: number;
}

export interface CreateChangeSetInput extends ChangeSetFieldsInput {
  source: ChangeSetSource;
  title: string;
  docs?: DocLinkInput[];
  rows?: ChangeRowInput[];
}

/** 보낸 칸만 바뀐다(null 은 비움). expected_updated_at 이 다르면 409 */
export interface UpdateChangeSetInput extends ChangeSetFieldsInput {
  source?: ChangeSetSource;
  title?: string;
  expected_updated_at?: string;
}

export type UpdateChangeRowInput = Partial<ChangeRowFields> & { expected_updated_at?: string };

export interface TargetSuggestion {
  target_kind: string;
  target_name: string;
  count: number;
  last_action: RowAction;
  last_date: string;
  last_set_id: number;
  last_val_after: string | null;
  last_def_after: string | null;
  unit: string | null;
  system: string | null;
}

export interface TargetHistoryRow extends ChangeRow {
  date: string;
  set: {
    id: number;
    source: ChangeSetSource;
    doc_no: string | null;
    title: string;
    request_dept: string | null;
    adapt_version: string | null;
    base_version: string | null;
    applied_date: string | null;
  };
  origin_doc_ids: number[];
  result_doc_ids: number[];
}

export interface TargetHistory {
  target_kind: string;
  target_name: string;
  count: number;
  /** 최근 순 */
  rows: TargetHistoryRow[];
}

export interface VersionCounts {
  set_count: number;
  row_count: number;
  first_date: string;
  last_date: string;
}

/** 베이스 변경 건 = 제작사 수정본 건. 연결된 PR 버전의 이전 버전·PR 수 */
export interface BaseChangeSet {
  id: number;
  title: string;
  doc_no: string | null;
  base_version: string | null;
  pr_batch_id: number | null;
  previous_version: string | null;
  pr_count: number;
}

export interface BaseVersionGroup extends VersionCounts {
  /** null = 베이스 미기록(적응자료 버전만 있음) */
  base_version: string | null;
  vendor_sets: BaseChangeSet[];
  /** 같은 이름의 PR 버전 검증 버전(없으면 null) */
  base_batch_id: number | null;
  adapt_versions: (VersionCounts & { adapt_version: string | null })[];
}

export interface ChangeSetVersions {
  /** 첫 적용일 최신 순 */
  bases: BaseVersionGroup[];
  /** 적응자료·베이스 버전 둘 다 빈 건 */
  unrecorded: { set_count: number; row_count: number };
}

export interface ChangeSetSuggestions {
  request_depts: string[];
  adapt_versions: string[];
  /** 건이 하나라도 있는 출처(작업 036, 거르기에서 예전 출처 숨김). 받기 전에는 없음 */
  sources?: ChangeSetSource[];
  base_versions: {
    sw_version: string;
    batch_id: number;
    batch_no: string;
    previous_version: string | null;
    agreed_date: string;
  }[];
}

export interface ChangeSetPrefill {
  tech_doc_id: number;
  tech_doc_title: string | null;
  record_date: string | null;
  category_code: string | null;
  /** 첨부 본문(추출 글)이 하나라도 있는지 */
  text_available: boolean;
  /** YYYY-NN호 꼴일 때만, 아니면 null */
  doc_no: string | null;
  title: string | null;
  meeting_date: string | null;
  change_type: ChangeType | null;
  /** "본문에서 찾음" 칩에 보여 줄 원문 한 줄 */
  found_lines: {
    doc_no: string | null;
    meeting_date: string | null;
    change_type: string | null;
  };
}

/** 번호 대신 이름(setLabel)을 만들 수 있는 건 요약 */
export interface SetLabelBrief {
  id: number;
  source: ChangeSetSource;
  doc_no: string | null;
  request_dept: string | null;
  base_version: string | null;
}

/** 찾기 결과 — 대상 한 줄 */
export interface TargetSearchItem {
  target_kind: string;
  target_name: string;
  system: string | null;
  count: number;
  /** 이름이 찾는 말과 정확히 같음(띄어쓰기·대소문자 무시) */
  exact: boolean;
  last_action: RowAction;
  last_val_after: string | null;
  unit: string | null;
  last_date: string;
  last_set: SetLabelBrief & { adapt_version: string | null };
}

/** 찾기 결과 — 문서 본문 한 줄 */
export interface DocSearchItem {
  tech_doc_id: number;
  title: string | null;
  record_date: string | null;
  category_code: string | null;
  excerpt: string | null;
  /** "본문" 또는 첨부 이름 */
  excerpt_from: string | null;
  linked_sets: (SetLabelBrief & { title: string; role: DocRole })[];
}

export interface ChangeSetSearchResult {
  q: string;
  targets: { items: TargetSearchItem[]; total: number };
  sets: { items: ChangeSetListItem[]; total: number };
  docs: { items: DocSearchItem[]; total: number };
}

/** 연결 문서 본문 미리보기 (첨부마다 앞 2만 자) */
export interface DocText {
  tech_doc_id: number;
  title: string | null;
  content_text: string | null;
  content_truncated: boolean;
  attachments: { id: number; original_name: string; has_text: boolean; text: string | null; truncated: boolean }[];
}

export interface VersionSummaryRow extends ChangeRow {
  set: SetLabelBrief & { title: string };
  origin_doc_ids: number[];
  result_doc_ids: number[];
}

/** 적응자료 버전 모아 보기 */
export interface VersionSummary {
  adapt_version: string;
  base_versions: string[];
  base_batch_id: number | null;
  applied_dates: string[];
  base_changes: BaseChangeSet[];
  sets: ChangeSetListItem[];
  rows: VersionSummaryRow[];
}
