/** 전산개발위 심의 번호 표시·비교 (작업 024) — 저장은 "2026-3호", 화면은 "제2026-3호".
 * 비교 키는 서버 adapt_deploy_common.doc_no_key 와 같은 규칙(공백·"제"·"호" 빼고 대시 뒤 0 제거·소문자). */

export function noKey(no: string | null | undefined): string {
  if (!no) return '';
  return no.replace(/\s+/g, '').replace(/[－–—]/g, '-').replace(/^제/, '').replace(/호$/, '')
    .replace(/-0+(\d)/g, '-$1').toLowerCase();
}

/** 2026-3호 → 제2026-3호 (번호 꼴이 아니면 그대로) */
export function noLabel(no: string | null | undefined): string {
  if (!no) return '';
  return /^\d{4}-\d{1,3}호$/.test(no.trim()) ? `제${no.trim()}` : no;
}
