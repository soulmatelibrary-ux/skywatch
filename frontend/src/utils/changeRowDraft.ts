/** 변경 줄 입력 카드의 작성 중 값 (작업 014, 2-13 H). 그림·파일은 줄을 저장한 뒤 줄 id 로 올린다 */
import type { ChangeRowInput, RowAction, TargetSuggestion } from '../types/changeSet';
import { ACTION_KEYS, ACTIONS, defaultFormats, type RowFormats } from '../constants/changeTargets';
import { dshort } from './changeSetFormat';
import { normName } from './targetName';
import { slotOps, type FileOp, type PendingSlots } from './rowFiles';

export interface DraftRow {
  key: string;
  target_kind: string;
  action: RowAction;
  target_name: string;
  system: string;
  fmt: RowFormats;
  /** 고른 그림·파일(저장 뒤 올림) */
  slots: PendingSlots;
  val_before: string;
  val_after: string;
  unit: string;
  def_before: string;
  def_after: string;
  reason: string;
  /** 자동완성으로 채운 뒤 안내 글 */
  hint: string;
  /** 처음 쓰는 대상(자동완성 결과에 정확히 같은 이름 없음) */
  isNew: boolean;
}

let seq = 0;
export function emptyDraft(kind = ''): DraftRow {
  seq += 1;
  return {
    key: `d${seq}`, target_kind: kind, action: 'change', target_name: '', system: '', fmt: defaultFormats(kind),
    val_before: '', val_after: '', unit: '', def_before: '', def_after: '', reason: '', hint: '', isNew: false, slots: {},
  };
}

export const isFilled = (d: DraftRow) => !!d.target_name.trim();

const opt = (v: string) => (v.trim() ? v.trim() : null);
const optText = (v: string) => (v.trim() ? v : null);

/** 서버로 보낼 줄 — 추가면 전, 삭제면 후를 비운다(서버도 같은 규칙) */
export function draftToInput(d: DraftRow): ChangeRowInput {
  const before = d.action !== 'add';
  const after = d.action !== 'delete';
  return {
    target_kind: d.target_kind.trim() || '기타',
    action: d.action,
    target_name: normName(d.target_name),
    system: opt(d.system),
    val_before: d.fmt.val && before ? opt(d.val_before) : null,
    val_after: d.fmt.val && after ? opt(d.val_after) : null,
    unit: d.fmt.val ? opt(d.unit) : null,
    def_before: d.fmt.def && before ? optText(d.def_before) : null,
    def_after: d.fmt.def && after ? optText(d.def_after) : null,
    reason: opt(d.reason),
  };
}

/** 이 줄을 저장한 뒤 올릴 그림·파일(꺼 둔 형식·동작상 없는 쪽은 버림) */
export const draftFileOps = (d: DraftRow): FileOp[] => slotOps(d.slots, d.action, { image: d.fmt.img, file: d.fmt.file });

/** 그림·파일을 하나라도 골랐는지 */
export const hasDraftFiles = (d: DraftRow) => draftFileOps(d).length > 0;

/** 자동완성에서 고른 대상으로 시스템·단위·전 칸을 채운다. 마지막이 삭제면 "추가"로 */
export function applySuggestion(d: DraftRow, s: TargetSuggestion): DraftRow {
  const next: DraftRow = {
    ...d, target_kind: s.target_kind, target_name: s.target_name, system: s.system ?? d.system, unit: s.unit ?? d.unit, isNew: false,
    fmt: { ...d.fmt, val: d.fmt.val || s.last_val_after != null, def: d.fmt.def || !!s.last_def_after },
  };
  if (s.last_action === 'delete') {
    return { ...next, action: 'add', hint: `이 대상은 ${dshort(s.last_date)}에 삭제됨으로 기록돼 있습니다. 다시 넣는 것이면 동작을 "추가"로 고르세요.` };
  }
  return {
    ...next, val_before: s.last_val_after ?? '', def_before: s.last_def_after ?? '',
    hint: `마지막 기록(${dshort(s.last_date)})의 후 내용을 전 칸에 채웠습니다.`,
  };
}

/** 저장 막대 글: "변경 줄 2줄 (변경 1, 삭제 1), 새 대상 1개" */
export function draftSummary(drafts: DraftRow[]): string {
  const filled = drafts.filter(isFilled);
  if (!filled.length) return '변경 줄 없음';
  const parts = ACTION_KEYS.map(k => [k, filled.filter(d => d.action === k).length] as const).filter(([, n]) => n)
    .map(([k, n]) => `${ACTIONS[k].label} ${n}`);
  const fresh = filled.filter(d => d.isNew).length;
  return `변경 줄 ${filled.length}줄 (${parts.join(', ')})${fresh ? `, 새 대상 ${fresh}개` : ''}`;
}

/** 엑셀 붙여넣기로 받은 줄 → 입력 카드 (새 건 초안). 새 대상 여부는 카드의 자동완성이 다시 판단한다 */
export function draftFromInput(r: ChangeRowInput): DraftRow {
  const d = emptyDraft(r.target_kind ?? '');
  const val = r.val_before != null || r.val_after != null || !!r.unit;
  const def = r.def_before != null || r.def_after != null;
  return {
    ...d, action: r.action ?? 'change', target_name: r.target_name, system: r.system ?? '',
    fmt: val || def ? { val, def, img: false, file: false } : d.fmt,
    val_before: r.val_before ?? '', val_after: r.val_after ?? '', unit: r.unit ?? '',
    def_before: r.def_before ?? '', def_after: r.def_after ?? '', reason: r.reason ?? '',
  };
}
