// 코드 칸 색칠 (작업 028) — 새 패키지 없이 언어별 규칙으로 한 번 훑는다. 편집기 꾸밈·보기 꾸밈이 같이 쓴다
import type { CodeRule } from './codeLang/words';
import { SQL_RULES } from './codeLang/sql';
import { CSHARP_RULES } from './codeLang/csharp';
import { PYTHON_RULES } from './codeLang/python';
import { LOG_RULES } from './codeLang/log';

/** 선택 칸 순서. id '' = 텍스트(저장 class 없음) */
export const CODE_LANGS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'sql', label: 'SQL' }, { id: 'csharp', label: 'C#' }, { id: 'python', label: 'Python' },
  { id: 'log', label: '로그' }, { id: '', label: '텍스트' },
];
const ALIAS: Record<string, string> = {
  sql: 'sql', plsql: 'sql', tsql: 'sql', pgsql: 'sql', csharp: 'csharp', cs: 'csharp',
  python: 'python', py: 'python', log: 'log',
};
const RULES: Record<string, CodeRule[]> = { sql: SQL_RULES, csharp: CSHARP_RULES, python: PYTHON_RULES, log: LOG_RULES };

/** 저장된 언어 이름(별칭 포함) → 색칠 규칙 id. 모르면 '' */
export const langId = (raw: string | null | undefined) => ALIAS[(raw ?? '').toLowerCase()] ?? '';
export const langLabel = (id: string) => CODE_LANGS.find(l => l.id === id)?.label ?? '';

/** 너무 큰 칸은 색칠하지 않는다(버벅임 방지): 200KB 또는 5,000줄 초과 */
export function tooBigToPaint(text: string): boolean {
  if (text.length > 200_000) return true;
  let n = 0;
  for (let i = text.indexOf('\n'); i !== -1; i = text.indexOf('\n', i + 1)) if (++n >= 5000) return true;
  return false;
}

export type Token = [kind: string, text: string];
// 규칙을 순서대로 묶은 정규식 하나(앞 규칙 우선) + 마지막 칸은 색 없는 글자(낱말·공백·한글 덩어리, 그 밖 한 글자).
// 규칙 정규식에는 잡는 괄호가 없으므로 n번째 괄호 = n번째 규칙
const PLAIN = '([A-Za-z_0-9]+|\\s+|[^\\x00-\\x7F]+|[\\s\\S])';
const combined = new Map<string, RegExp>();
function combinedOf(id: string, rules: CodeRule[]): RegExp {
  let re = combined.get(id);
  if (!re) {
    const flags = rules.some(([, r]) => r.ignoreCase) ? 'iy' : 'y';
    re = new RegExp(rules.map(([, r]) => `(${r.source})`).join('|') + '|' + PLAIN, flags);
    combined.set(id, re);
  }
  return re;
}

/** 글자 → [종류, 글자] 조각들. 종류 '' = 색 없음. 앞에서부터 한 번 훑는다 */
export function tokenize(text: string, id: string): Token[] {
  const rules = RULES[id];
  if (!rules) return [['', text]];
  const re = combinedOf(id, rules);
  const out: Token[] = [];
  let i = 0, plain = '';
  while (i < text.length) {
    re.lastIndex = i;
    const m = re.exec(text);
    if (!m || !m[0]) { plain += text[i++]; continue; } // 빈 일치 방지(무한 반복 막기)
    let g = 1;
    while (g <= rules.length && m[g] === undefined) g++;
    if (g <= rules.length) {
      if (plain) { out.push(['', plain]); plain = ''; }
      out.push([rules[g - 1][0], m[0]]);
    } else plain += m[0];
    i += m[0].length;
  }
  if (plain) out.push(['', plain]);
  return out;
}

export const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 줄마다 <span class="sw-cl"> 로 감싼 HTML. 여러 줄 조각은 줄 끝에서 닫고 다음 줄에서 다시 연다. 줄 사이 \n 은 그대로(복사 줄바꿈 유지) */
export function highlightLines(text: string, id: string): string {
  const lines: Token[][] = [[]];
  for (const [k, t] of tokenize(text, id)) {
    t.split('\n').forEach((part, n) => {
      if (n) lines.push([]);
      if (part) lines[lines.length - 1].push([k, part]);
    });
  }
  if (lines.length > 1 && lines[lines.length - 1].length === 0) lines.pop(); // 끝 빈 줄엔 번호를 달지 않는다
  return lines.map(toks => {
    const lv = id !== 'log' ? '' : toks.some(t => t[0] === 'err') ? 'err' : toks.some(t => t[0] === 'warn') ? 'warn' : '';
    const inner = toks.map(([k, t]) => (k ? `<span class="sw-tk-${k}">${escapeHtml(t)}</span>` : escapeHtml(t))).join('');
    return `<span class="sw-cl"${lv ? ` data-lv="${lv}"` : ''}>${inner}</span>`;
  }).join('\n') + (text.endsWith('\n') ? '\n' : '');
}
