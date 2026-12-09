/**
 * 변경 건 찾기 규칙(작업 014, 2-5) — 띄어 쓴 말은 각각(AND), 띄어쓰기·대소문자 무시.
 * 서버 `backend/app/services/adapt_change_match.py`·`utils/adapt_text.py` 의 search_terms/loose_pattern 과 같다.
 */

const escapeRe = (ch: string) => ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 찾기 말: 띄어 쓴 말마다 하나(앞 8개까지) */
export function searchTerms(q: string | null | undefined): string[] {
  return (q ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 8);
}

/** 말들 중 하나를 띄어쓰기 무시로 찾는 정규식(글자 사이 공백 허용). 말이 없으면 null */
export function loosePattern(terms: string[], flags = 'gi'): RegExp | null {
  const parts = terms.filter(Boolean).map(t => [...t].map(escapeRe).join('\\s*'));
  return parts.length ? new RegExp(`(${parts.join('|')})`, flags) : null;
}

/** 글자 그대로의 구절들(미리 채운 값 칠하기) — 띄어쓰기 무시 */
export function phrasePattern(phrases: string[]): RegExp | null {
  const parts = phrases.filter(Boolean).map(p => p.replace(/\s+/g, '')).filter(p => p.length > 1);
  return loosePattern(parts);
}
