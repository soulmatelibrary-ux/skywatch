// 배포 묶음 메모 (작업 036): 예전 메모·묶기 막대 한 줄은 일반 글, 고치기에서 쓴 메모는 편집기 HTML.
// 보기·편집기는 HTML 을 받으므로 일반 글이면 줄마다 문단으로 바꾼다(저장 값은 그대로).
import { escapeHtml } from './codeHighlight';

const LOOKS_HTML = /<(p|div|ul|ol|li|h[1-6]|table|pre|blockquote|img|br|strong|em|span|mark|a)\b[^>]*>/i;

export function memoHtml(value: string | null | undefined): string {
  const v = value ?? '';
  if (!v.trim() || LOOKS_HTML.test(v)) return v;
  return v.split(/\r?\n/).map(line => `<p>${escapeHtml(line)}</p>`).join('');
}
