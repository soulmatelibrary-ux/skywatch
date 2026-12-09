/**
 * 대상 이름 저장·비교 규칙 normName (작업 014) — 서버 `backend/app/utils/adapt_text.py` 의 norm_name 과 같다.
 * 제어문자·BOM 제거 → 공백류를 빈칸 하나로 → 앞뒤 빈칸 제거 → 영문 소문자만 대문자로
 * (한글·그 밖 글자는 그대로, 이름 안 공백은 유지). 공백류·제어문자는 Python·JS 의 \s 차이가 없도록 글자를 직접 적는다.
 */
// eslint-disable-next-line no-control-regex -- 이름에 섞인 제어문자를 지우는 것이 목적
const NAME_CTRL = /[\x00-\x08\x0e-\x1f\x7f-\x9f\ufeff]/g;
const NAME_SPACES = /[\t\n\v\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+/g;

export function normName(value: string | null | undefined): string {
  return (value ?? '')
    .replace(NAME_CTRL, '')
    .replace(NAME_SPACES, ' ')
    .replace(/^ +| +$/g, '')
    .replace(/[a-z]+/g, m => m.toUpperCase());
}
