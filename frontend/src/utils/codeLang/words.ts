// 코드 칸 색칠 규칙 공용 (작업 028) — [토큰 종류, sticky 정규식] 목록을 앞에서부터 맞춰 본다
export type CodeRule = readonly [kind: string, re: RegExp];

const join = (s: string) => s.trim().split(/\s+/).join('|');
/** 낱말 목록 → 대소문자 구분 sticky 정규식 */
export const kw = (s: string) => new RegExp('\\b(?:' + join(s) + ')\\b', 'y');
/** 낱말 목록 → 대소문자 무시 sticky 정규식 (SQL) */
export const kwi = (s: string) => new RegExp('\\b(?:' + join(s) + ')\\b', 'iy');
