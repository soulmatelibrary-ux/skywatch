/**
 * 정의(텍스트) 전·후 비교 (작업 014). 색만으로 구분하지 않도록 줄마다 기호(+ / −)를 준다.
 * 항상 줄 단위 LCS 를 먼저 하고, 이웃한 −/+ 묶음 안에서만 순서대로 짝지어 바뀐 낱말을 표시(del/ins)한다.
 */
export type DiffSign = ' ' | '+' | '-';
export interface DiffPart { text: string; changed: boolean }
export interface DiffLine { sign: DiffSign; parts: DiffPart[]; /** 생략한 같은 줄 수(collapseSame) */ skipped?: number }

/** 표가 너무 크면(줄 수 곱이 이 값 초과) LCS 대신 전부 지움·전부 추가로 보인다 */
const MAX_CELLS = 2_000_000;
/** 정의 한 건 전체에서 낱말 비교에 쓰는 칸 수 합계 한도. 넘으면 나머지 짝은 줄 단위로만 보인다 */
const WORD_BUDGET = 3_000_000;

/** 앞뒤 같은 줄은 표 밖에서 떼어 내 큰 파일도 LCS 로 비교한다 */
function trimSame(a: string[], b: string[]): [number, number] {
  let p = 0;
  while (p < a.length && p < b.length && a[p] === b[p]) p++;
  let q = 0;
  while (q < a.length - p && q < b.length - p && a[a.length - 1 - q] === b[b.length - 1 - q]) q++;
  return [p, q];
}

/** 앞뒤 같은 것을 뗀 뒤 LCS 표 칸 수(표를 만들지 않는 경우는 0) */
function lcsCells(a: string[], b: string[]): number {
  const [p, q] = trimSame(a, b);
  const cells = (a.length - p - q) * (b.length - p - q);
  return cells > MAX_CELLS ? 0 : cells;
}

function lcs(a: string[], b: string[]): [DiffSign, string][] {
  const [p, q] = trimSame(a, b);
  if (p === 0 && q === 0) return lcsCore(a, b);
  const same = (t: string) => [' ', t] as [DiffSign, string];
  return [...a.slice(0, p).map(same), ...lcsCore(a.slice(p, a.length - q), b.slice(p, b.length - q)), ...a.slice(a.length - q).map(same)];
}

function lcsCore(a: string[], b: string[]): [DiffSign, string][] {
  const n = a.length;
  const m = b.length;
  // 한쪽이 비었거나 표가 너무 크면 표를 만들지 않는다
  if (!n || !m || n * m > MAX_CELLS) return [...a.map(t => ['-', t] as [DiffSign, string]), ...b.map(t => ['+', t] as [DiffSign, string])];
  const L: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  }
  const out: [DiffSign, string][] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { out.push([' ', a[i]]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) out.push(['-', a[i++]]);
    else out.push(['+', b[j++]]);
  }
  while (i < n) out.push(['-', a[i++]]);
  while (j < m) out.push(['+', b[j++]]);
  return out;
}

const splitWords = (v: string) => v.split(/(\s+)/);

function wordParts(wa: string[], wb: string[]): [DiffPart[], DiffPart[]] {
  const ops = lcs(wa, wb);
  const left = ops.filter(o => o[0] !== '+').map(([s, t]) => ({ text: t, changed: s === '-' && !!t.trim() }));
  const right = ops.filter(o => o[0] !== '-').map(([s, t]) => ({ text: t, changed: s === '+' && !!t.trim() }));
  return [left, right];
}

const splitLines = (v: string | null | undefined) => (v ? v.replace(/\r\n?/g, '\n').split('\n') : []);

const plain = (sign: DiffSign, text: string): DiffLine => ({ sign, parts: [{ text, changed: false }] });

export function diffDefinition(before: string | null | undefined, after: string | null | undefined): DiffLine[] {
  const ops = lcs(splitLines(before), splitLines(after));
  const out: DiffLine[] = [];
  let budget = WORD_BUDGET;
  let i = 0;
  while (i < ops.length) {
    if (ops[i][0] === ' ') { out.push(plain(' ', ops[i][1])); i++; continue; }
    const dels: string[] = [];
    const adds: string[] = [];
    for (; i < ops.length && ops[i][0] !== ' '; i++) (ops[i][0] === '-' ? dels : adds).push(ops[i][1]);
    const pairs = Math.min(dels.length, adds.length);
    for (let k = 0; k < pairs; k++) {
      const wa = splitWords(dels[k]);
      const wb = splitWords(adds[k]);
      const cost = lcsCells(wa, wb);
      if (cost > budget) { out.push(plain('-', dels[k]), plain('+', adds[k])); continue; }
      budget -= cost;
      const [l, r] = wordParts(wa, wb);
      out.push({ sign: '-', parts: l }, { sign: '+', parts: r });
    }
    dels.slice(pairs).forEach(t => out.push(plain('-', t)));
    adds.slice(pairs).forEach(t => out.push(plain('+', t)));
  }
  return out;
}

/** 대상 이력 줄 요약(2-13 D): 정의에서 더해진·빠진 낱말 앞 4개 "+XX603 −TEVOK". 추가·삭제 동작은 첫 줄만 */
export function defTokens(action: 'add' | 'change' | 'delete', before: string | null, after: string | null): string {
  const first = (v: string | null) => (v ?? '').replace(/\r\n?/g, '\n').split('\n')[0].slice(0, 44);
  if (action === 'add') return after ? `+ ${first(after)}` : '';
  if (action === 'delete') return before ? `− ${first(before)}` : '';
  if (!before && !after) return '';
  const words = (v: string | null) => (v ?? '').split(/[\s–\n]+/).filter(Boolean);
  const changed = lcs(words(before), words(after)).filter(([s]) => s !== ' ').slice(0, 4);
  return changed.map(([s, t]) => `${s === '-' ? '−' : '+'}${t}`).join('  ') || '정의 바뀜';
}

/** 파일 바뀐 줄 보기: 바뀐 줄 앞뒤 context 줄만 남기고 긴 같은 줄 묶음은 "같은 줄 N줄" 한 줄로 */
export function collapseSame(lines: DiffLine[], context: number): DiffLine[] {
  const keep = lines.map(l => l.sign !== ' ');
  const near = lines.map((_, i) => keep.slice(Math.max(0, i - context), i + context + 1).some(Boolean));
  const out: DiffLine[] = [];
  let run = 0;
  const flush = () => { if (run) out.push({ sign: ' ', parts: [{ text: `… 같은 줄 ${run}줄 …`, changed: false }], skipped: run }); run = 0; };
  lines.forEach((l, i) => { if (near[i]) { flush(); out.push(l); } else run++; });
  flush();
  return out;
}
