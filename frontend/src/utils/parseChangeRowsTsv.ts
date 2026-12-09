/**
 * 엑셀에서 복사한 표 → 변경 줄 (작업 014, 2-14 D). 열 순서: 대상 종류 · 동작 · 대상 이름 · 시스템 · 전 · 후 · 단위 · 사유.
 * 첫 줄이 머리글이면 건너뛴다. 칸 안 줄바꿈(엑셀이 "…" 로 감싸 복사)도 읽는다.
 * 형식: 단위가 있거나 적힌 전·후가 모두 숫자면 값, 그 밖은 정의. 대상 이름은 normName.
 */
import type { ChangeRowInput, RowAction } from '../types/changeSet';
import { TARGET_KINDS } from '../constants/changeTargets';
import { normName } from './targetName';

export type PasteStatus = 'ok' | 'warn' | 'skip';

export interface PastedRow {
  /** 붙여 넣은 표의 몇 번째 줄(머리글 뺌) */
  n: number;
  status: PasteStatus;
  notes: string[];
  kind: string;
  /** 동작 칸 원래 글(건너뛴 줄 표시용) */
  actionText: string;
  action: RowAction;
  name: string;
  system: string;
  before: string;
  after: string;
  unit: string;
  reason: string;
  fmt: 'val' | 'def';
}

const ACTION_WORDS: Record<string, RowAction> = {
  추가: 'add', '+': 'add', add: 'add', 신규: 'add',
  변경: 'change', '~': 'change', change: 'change', 수정: 'change',
  삭제: 'delete', '-': 'delete', '−': 'delete', delete: 'delete', 폐지: 'delete',
};

/** 칸 첫 글자 " 부터 엑셀 따옴표 칸이면 [칸 글, 닫는 " 위치], 아니면 null(짝이 안 맞으면 " 는 그냥 글자) */
function quotedCell(src: string, start: number): [string, number] | null {
  let out = '';
  for (let j = start + 1; j < src.length; j++) {
    if (src[j] !== '"') { out += src[j]; continue; }
    if (src[j + 1] === '"') { out += '"'; j++; continue; }
    return j + 1 === src.length || src[j + 1] === '\t' || src[j + 1] === '\n' ? [out, j] : null;
  }
  return null;
}

/** 엑셀 TSV 를 칸 배열로. 칸 전체가 "…" 로 감싸이고 안의 " 가 "" 일 때만 따옴표 칸(탭·줄바꿈 포함) */
export function splitTsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  const src = text.replace(/\r\n?/g, '\n');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    const q = ch === '"' && cell === '' ? quotedCell(src, i) : null;
    if (q) { cell = q[0]; i = q[1]; } else if (ch === '\t') { row.push(cell); cell = ''; } else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else cell += ch;
  }
  row.push(cell);
  rows.push(row);
  return rows.filter(r => r.some(c => c.trim()));
}

/** 서버 칸 길이(backend/app/schemas/adapt_change.py). 종류·이름이 넘으면 건너뜀, 시스템·단위는 앞부분만, 값은 정의로 */
export const PASTE_MAX = { kind: 50, name: 200, system: 20, value: 200, unit: 30 } as const;

const isNum = (v: string) => v !== '' && !Number.isNaN(Number(v));
/** 글자(코드 포인트) 단위로 자른다 — 그림 글자 같은 서로게이트 짝을 반으로 가르지 않게 */
const cut = (v: string, n: number) => Array.from(v).slice(0, n).join('');

function parseLine(cells: string[], n: number): PastedRow {
  const c = [...cells, '', '', '', '', '', '', '', ''].map(x => x.trim());
  const [rawKind, actionText, rawName, rawSystem, rawBefore, rawAfter, rawUnit] = c;
  const reason = c[7];
  const notes: string[] = [];
  let status: PasteStatus = 'ok';
  const warn = (msg: string) => { notes.push(msg); status = 'warn'; };
  let before = rawBefore;
  let after = rawAfter;
  const system = cut(rawSystem, PASTE_MAX.system);
  const unit = cut(rawUnit, PASTE_MAX.unit);
  const base = { n, actionText, system, unit, reason };
  const skip = (msg: string, name = rawName): PastedRow => ({ ...base, status: 'skip', notes: [msg], kind: rawKind, action: 'change', name, before, after, fmt: 'def' });
  if (!normName(rawName)) return skip('대상 이름이 없어 건너뜁니다', '');
  // 종류·이름은 잘라 넣으면 다른 대상이 되므로 건너뛴다
  if (normName(rawName).length > PASTE_MAX.name) return skip(`대상 이름이 ${PASTE_MAX.name}자를 넘어 건너뜁니다`, `${cut(rawName, 24)}…`);
  if (rawKind.length > PASTE_MAX.kind) return skip(`대상 종류가 ${PASTE_MAX.kind}자를 넘어 건너뜁니다`);
  if (system !== rawSystem) warn(`시스템은 ${PASTE_MAX.system}자까지라 앞 ${PASTE_MAX.system}자만 넣습니다`);
  if (unit !== rawUnit) warn(`단위는 ${PASTE_MAX.unit}자까지라 앞 ${PASTE_MAX.unit}자만 넣습니다`);
  let action = ACTION_WORDS[actionText.toLowerCase()];
  if (!action) { warn(`동작 "${actionText || '빈칸'}"을 알 수 없어 "변경"으로 둡니다`); action = 'change'; }
  let kind = rawKind;
  if (!kind) { kind = '기타'; warn('대상 종류가 비어 "기타"로 둡니다'); } else if (!TARGET_KINDS.includes(kind)) warn(`"${kind}"는 기본 목록에 없는 종류 — 직접 쓴 종류로 저장`);
  if (action === 'add' && before) { warn('추가인데 전 값이 있어 전 값은 버립니다'); before = ''; }
  if (action === 'delete' && after) { warn('삭제인데 후 값이 있어 후 값은 버립니다'); after = ''; }
  const name = normName(rawName);
  if (name !== rawName) notes.push(`이름을 "${name}"로 저장`);
  const filled = [before, after].filter(Boolean);
  let fmt: PastedRow['fmt'] = unit || (filled.length > 0 && filled.every(isNum)) ? 'val' : 'def';
  if (fmt === 'val' && filled.some(v => v.length > PASTE_MAX.value)) {  // 값 칸은 200자 — 긴 글은 정의로
    fmt = 'def';
    warn(`값이 ${PASTE_MAX.value}자를 넘어 정의(긴 글)로 넣습니다${unit ? '(단위는 넣지 않음)' : ''}`);
  }
  return { ...base, status, notes, kind, action, name, before, after, fmt };
}

export function parseChangeRowsTsv(text: string): PastedRow[] {
  const lines = splitTsv(text);
  if (lines.length && /대상\s*종류|^\s*종류\s*$/.test(lines[0][0] ?? '')) lines.shift();
  return lines.map((cells, i) => parseLine(cells, i + 1));
}

/** 넣을 줄(건너뜀 제외) → 서버로 보낼 변경 줄 */
export function pastedToInput(r: PastedRow): ChangeRowInput {
  const val = r.fmt === 'val';
  return {
    target_kind: r.kind, action: r.action, target_name: r.name, system: r.system || null,
    val_before: val && r.before ? r.before : null, val_after: val && r.after ? r.after : null, unit: val && r.unit ? r.unit : null,
    def_before: !val && r.before ? r.before : null, def_after: !val && r.after ? r.after : null,
    reason: r.reason || null,
  };
}
