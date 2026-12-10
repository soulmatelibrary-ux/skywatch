/** 배포 묶음 상태 글자 (작업 024 2-1) — 상태·2주 예정일·남은 날은 서버가 계산(adapt_deploy_common.status), 여기서는 글자만. */
import type { DeployDoc, DeployKind, DeployRow, DeployStatusInfo } from '../types/deploySet';

const WD = ['일', '월', '화', '수', '목', '금', '토'];

/** 2026-01-16 → 01-16 */
export const md = (d: string | null | undefined) => (d ? d.slice(5, 10) : '');
/** 2026-01-16 → 금 */
export const weekday = (d: string | null | undefined) => (d ? WD[new Date(`${d.slice(0, 10)}T00:00:00`).getDay()] : '');

/** 2026-01-15 + 1 → 2026-01-16 (현지 날짜) */
export function addDays(d: string, n: number): string {
  const t = new Date(`${d.slice(0, 10)}T00:00:00`);
  t.setDate(t.getDate() + n);
  const p2 = (x: number) => String(x).padStart(2, '0');
  return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;
}

export const KIND_SHORT: Record<DeployKind, string> = { base: '베이스', adapt: '적응자료', non_skyline: '배포 아님' };
export const KIND_LONG: Record<DeployKind, string> = { base: '베이스 버전', adapt: '적응자료·프로그램', non_skyline: '스카이라인 배포 아님' };

/** 목록 배지 글자: 계획 / 2주 확인 D-3 / 2주 확인 오늘 / 2주 지남 +4일 / 확인 완료 / 적용 / 예전 기록 / 취소됨 */
export function statusText(s: DeployStatusInfo): string {
  switch (s.status) {
    case 'plan': return '계획';
    case 'done': return '확인 완료';
    case 'na': return '적용';
    case 'legacy': return '예전 기록';
    case 'cancelled': return '취소됨';
    case 'late': return `2주 지남 +${-(s.days_left ?? 0)}일`;
    default:
      if (s.days_left == null) return '적용';
      return s.days_left === 0 ? '2주 확인 오늘' : `2주 확인 D-${s.days_left}`;
  }
}

/** 오늘 기준 적용 후 지난 날(레일 막대) — 서버 days_left 로 계산(적용일 + 14 - 남은 날) */
export const elapsedDays = (s: DeployStatusInfo) => (s.days_left == null ? null : 14 - s.days_left);

export const hasRole = (docs: DeployDoc[], role: DeployDoc['role']) => docs.some(d => d.role === role && !d.doc_deleted);

/** 빠진 문서가 있는지(거르기 "빠진 문서 있음"): 계획·결과, 배포 아님이 아니면 2주 확인까지 */
export function missingDocs(r: { kind: DeployKind; docs: DeployDoc[]; legacy: boolean; status: string; applied_mark_at?: string | null; confirmed_mark_at?: string | null }): boolean {
  if (r.legacy || r.status === 'cancelled') return false;
  if (!hasRole(r.docs, 'plan')) return true;
  if (!hasRole(r.docs, 'result') && !r.applied_mark_at) return true;
  return r.kind !== 'non_skyline' && !hasRole(r.docs, 'confirm') && !r.confirmed_mark_at;
}

/** 1년 보기 왼쪽 거르기 (작업 024 2-1): 종류 · 빠진 문서 있음 · 2주 지남 */
export interface YearFilters { kinds: DeployKind[]; missing: boolean; late: boolean }
export const NO_YEAR_FILTERS: YearFilters = { kinds: [], missing: false, late: false };
export const hasYearFilters = (f: YearFilters) => f.kinds.length > 0 || f.missing || f.late;

export function filterRows<T extends Parameters<typeof missingDocs>[0]>(rows: T[], f: YearFilters): T[] {
  return rows.filter(r => (!f.kinds.length || f.kinds.includes(r.kind))
    && (!f.missing || missingDocs(r)) && (!f.late || r.status === 'late'));
}

/** 1년 보기 줄 키(펼침·선택) */
export const yearRowKey = (r: DeployRow) => (r.id ? `d${r.id}` : `l${r.legacy_key}`);

/** 1년 보기 화면 순서: 배포일 미정 → 달별(거르기 반영). 목록 그리기와 자세히의 이전/다음이 같은 순서를 쓴다(작업 032) */
export function yearRowOrder(data: { rows: DeployRow[]; undated: DeployRow[] }, f: YearFilters): DeployRow[] {
  const rows = filterRows(data.rows, f);
  const months = [...new Set(rows.map(r => (r.applied_date ?? '').slice(0, 7)))];
  return [...filterRows(data.undated, f), ...months.flatMap(m => rows.filter(r => (r.applied_date ?? '').startsWith(m)))];
}
