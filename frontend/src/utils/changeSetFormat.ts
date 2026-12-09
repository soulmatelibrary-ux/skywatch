/** 적응자료 변경 건(작업 014) 표시용 글 만들기 */
import type { ChangeSetBrief } from '../types/changeSet';

type LabelSource = Pick<ChangeSetBrief, 'source' | 'doc_no'> & Partial<Pick<ChangeSetBrief, 'request_dept' | 'base_version'>> & { proposer_name?: string | null };

/** 번호 대신 이름(2-13 F): 전산개발위 2025-12호 / 요청 번호·부서 / 자체 수정 · 발의자 / 이전 → 새 베이스 */
export function setLabel(s: LabelSource, previousBase?: string | null): string {
  if (s.source === 'request') return s.doc_no ? `요청 ${s.doc_no}` : `요청 · ${s.request_dept ?? ''}`.replace(/\s*·\s*$/, '');
  if (s.source === 'self') return s.doc_no || `자체 수정 · ${s.proposer_name ?? ''}`.replace(/\s*·\s*$/, '');
  if (s.source === 'vendor') {
    if (s.doc_no) return s.doc_no;
    if (previousBase && s.base_version) return `${previousBase} → ${s.base_version}`;
    return `제작사 수정본 ${s.base_version ?? ''}`.trim();
  }
  return s.doc_no || '번호 없음';
}

/** 2025-12-08 → 2025.12.08 */
export const dshort = (d: string | null | undefined) => (d ? d.slice(0, 10).replaceAll('-', '.') : '');

/** 숫자 값이면 증감(−0.2 / +100), 아니면 빈 글 */
export function valueDelta(before: string | null, after: string | null): string {
  const x = Number(before);
  const y = Number(after);
  if (before == null || after == null || before.trim() === '' || after.trim() === '' || Number.isNaN(x) || Number.isNaN(y)) return '';
  const d = +(y - x).toFixed(4);
  if (!d) return '';
  return `${d > 0 ? '+' : '−'}${Math.abs(d)}`;
}

/** 서버 입력 칸 이름 → 화면 이름 (422 안내용) */
const FIELD_LABELS: Record<string, string> = {
  target_kind: '대상 종류', action: '동작', target_name: '대상 이름', system: '시스템', val_before: '전 값', val_after: '후 값',
  unit: '단위', def_before: '정의 전', def_after: '정의 후', reason: '사유', title: '제목', doc_no: '문서번호',
  request_dept: '요청 부서', reply: '회신', base_version: '베이스 버전', adapt_version: '적응자료 버전',
  review_note: '검토 메모', work_note: '작업 내용', rows: '변경 줄', docs: '연결 문서', role: '역할',
};
/** 받침이 있으면 "은", 없으면 "는" */
const josa = (w: string) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 ? '은' : '는'; };

interface ValidationItem { loc?: (string | number)[]; type?: string; ctx?: { max_length?: number } }

/** FastAPI 422 칸 오류 하나 → "4번째 줄: 시스템은 20자까지 넣을 수 있습니다" */
function validationText(v: ValidationItem): string {
  const loc = (v.loc ?? []).filter(x => x !== 'body');
  const at = loc.findIndex(x => x === 'rows');
  const line = at >= 0 && typeof loc[at + 1] === 'number' ? `${(loc[at + 1] as number) + 1}번째 줄: ` : '';
  const key = ([...loc].reverse().find(x => typeof x === 'string' && x !== 'rows') as string | undefined) ?? (at >= 0 ? 'rows' : '');
  const label = FIELD_LABELS[key] ?? (key || '입력');
  const max = v.ctx?.max_length;
  if (v.type === 'string_too_long' && max) return `${line}${label}${josa(label)} ${max.toLocaleString()}자까지 넣을 수 있습니다`;
  if (v.type === 'too_long' && max) return `${line}${label}${josa(label)} 한 번에 ${max.toLocaleString()}개까지 넣을 수 있습니다`;
  if (v.type === 'missing' || v.type === 'string_too_short') return `${line}${label}을(를) 입력해 주세요`;
  return `${line}${label} 값을 확인해 주세요`;
}

/** axios 오류 → 상태 번호·서버 문구 (422 칸 오류 목록은 읽을 수 있는 문장으로) */
export function apiError(e: unknown): { status: number; detail: string | null } {
  const r = (e as { response?: { status?: number; data?: { detail?: unknown } } })?.response;
  const detail = r?.data?.detail;
  if (Array.isArray(detail) && detail.length) {
    const lines = [...new Set((detail as ValidationItem[]).map(validationText))];
    return { status: r?.status ?? 0, detail: lines.slice(0, 3).join(' / ') + (lines.length > 3 ? ` 외 ${lines.length - 3}건` : '') };
  }
  return { status: r?.status ?? 0, detail: typeof detail === 'string' ? detail : null };
}

/** HTML 본문에 글·그림·표가 있는지 (빈 <p></p> 만이면 없음) */
export const hasHtmlContent = (html: string | null | undefined) =>
  !!html && (/<(img|table)\b/i.test(html) || !!html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim());
