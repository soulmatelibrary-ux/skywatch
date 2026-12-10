/** 배포 묶음·심의 문서 올리기 (작업 024) — 백엔드 `/api/adapt-deploys` 응답·입력 형식. */
import type { ReviewResult } from './changeSet';

export type DeployKind = 'base' | 'adapt' | 'non_skyline';
export type DeployDocRole = 'plan' | 'result' | 'confirm' | 'other';
/** 서버 계산 상태. legacy = 014 건에 적힌 적용일(예전 기록, 읽기만) */
export type DeployStatus = 'plan' | 'applied' | 'soon' | 'late' | 'done' | 'na' | 'cancelled' | 'legacy';
/** 올리기 표의 문서 종류: 심의 요청 / 심의 결과 / 적용 계획 / 적용 결과 / 2주 확인 */
export type UploadKind = 'request' | 'result' | 'plan' | 'applied' | 'confirm';

export interface DeployDoc {
  tech_doc_id: number;
  role: DeployDocRole;
  title: string | null;
  doc_deleted: boolean;
}

/** 근거 문서(심의 쪽) */
export interface EvidenceDoc {
  tech_doc_id: number;
  title: string | null;
  role: string;
}

/** 심의 건 칩: 번호·제목 + 요청/결과 근거 */
export interface CommitteeChip {
  id: number;
  source: string;
  doc_no: string | null;
  title: string;
  meeting_date: string | null;
  request_docs: EvidenceDoc[];
  result_docs: EvidenceDoc[];
  item_place?: string | null;
}

export interface DeployStatusInfo {
  status: DeployStatus;
  due_date: string | null;
  days_left: number | null;
}

export interface DeployBrief extends DeployStatusInfo {
  /** 예전 기록 줄은 null */
  id: number | null;
  legacy_key?: string;
  applied_date: string | null;
  kind: DeployKind;
  place: string | null;
  name: string;
  base_version: string | null;
  adapt_version: string | null;
  pr_batch_id: number | null;
  memo?: string | null;
  legacy: boolean;
  applied_mark_at?: string | null;
  applied_mark_name?: string | null;
  confirmed_mark_at?: string | null;
  confirmed_mark_name?: string | null;
  cancelled_at?: string | null;
  updated_at?: string;
  docs: DeployDoc[];
}

export interface DeployRow extends DeployBrief {
  items: CommitteeChip[];
}

export interface DeployDetail extends DeployRow {
  id: number;
  updated_at: string;
  created_by_name: string | null;
  created_at: string;
  updated_by_name: string | null;
  cancelled_by_name: string | null;
}

export interface DueRef { id: number; applied_date: string; days_left: number | null }

export interface DeployYear {
  year: number;
  today: string;
  years: number[];
  rows: DeployRow[];
  undated: DeployRow[];
  pending: CommitteeChip[];
  due: { late: DueRef[]; soon: DueRef[] };
}

export interface DeployOption extends DeployStatusInfo {
  id: number;
  applied_date: string | null;
  kind: DeployKind;
  place: string | null;
  base_version: string | null;
  adapt_version: string | null;
  /** 설명 첫 줄(80자) — 묶기 막대 읽기 표시(작업 033) */
  memo?: string | null;
}

export interface DeployOptions {
  deploys: DeployOption[];
  places: string[];
  batches: { id: number; sw_version: string; agreed_date: string }[];
}

export interface DecisionPlace {
  place: string;
  date: string | null;
  /** "24:00 이후" — 실제로는 다음날 0시 */
  next_day: boolean;
  text: string;
}

/** 파일 미리 읽기 결과(저장 없음) */
export interface FileReadResult {
  filename: string;
  doc_no: string | null;
  title: string | null;
  meeting_date: string | null;
  submit_dept: string | null;
  submit_date: string | null;
  kind: UploadKind;
  /** 칸 → 찾은 곳("파일 이름에서" 등) */
  found: Partial<Record<'doc_no' | 'title' | 'meeting_date' | 'submit_date' | 'review_result', string>>;
  /** 심의 결과 문서의 '의결 결과'에서 짐작한 결과(작업 035) */
  review_result: ReviewResult | null;
  text_available: boolean;
  decisions: DecisionPlace[];
  decision_text: string | null;
  match: { id: number; doc_no: string | null; title: string } | null;
  existing_doc: { tech_doc_id: number; title: string | null } | null;
}

export interface UploadMeta {
  kind: UploadKind;
  doc_no?: string | null;
  title?: string | null;
  meeting_date?: string | null;
  submit_dept?: string | null;
  submit_date?: string | null;
  review_result?: ReviewResult | null;
  change_set_id?: number | null;
  deploy_set_ids?: number[];
}

export interface CommitResult {
  tech_doc_id: number;
  reused_doc: boolean;
  change_set_id: number | null;
  created_set: boolean;
  warning: string | null;
}

export interface DeploySetInput {
  applied_date?: string | null;
  kind?: DeployKind;
  pr_batch_id?: number | null;
  adapt_version?: string | null;
  place?: string | null;
  memo?: string | null;
  change_set_ids?: number[];
}

export interface DeploySetUpdateInput extends DeploySetInput {
  cancelled?: boolean;
  expected_updated_at?: string;
}

/** 건 자세히 배포 절 (ChangeSetDetail 에 붙어 옴) */
export interface SetDeployInfo {
  deploys: (DeployBrief & { item_place: string | null })[];
  legacy: { applied_date: string | null; adapt_version: string | null; base_version: string | null; pr_batch_id: number | null; moved_at: string | null } | null;
  decision_places: DecisionPlace[];
  no_deploy_at: string | null;
  no_deploy_name: string | null;
  submit_dept: string | null;
  submit_date: string | null;
}

/** 문서 상세 "묶인 변경 건" 아래 배포 묶음 줄 */
export interface DocDeployLink {
  id: number;
  role: DeployDocRole;
  applied_date: string | null;
  kind: DeployKind;
  kind_label: string;
  name: string;
}
