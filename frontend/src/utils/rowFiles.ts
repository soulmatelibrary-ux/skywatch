/** 변경 줄 그림·파일(작업 014 4단계) — 칸 찾기·크기 표기·텍스트 여부·올릴 것 목록 */
import type { ChangeRowFile, RowAction } from '../types/changeSet';

export type FileSide = ChangeRowFile['side'];
export type FileKind = ChangeRowFile['file_kind'];
export type SlotKey = `${FileKind}:${FileSide}`;

/** 화면에서 고른(아직 안 올린) 파일. 미리보기 주소는 그림 칸(ImageDropZone)이 보일 때만 만들고 놓아 준다 */
export interface PendingFile { file: File }
/** 칸마다 새 파일, null = 있던 것 빼기 */
export type PendingSlots = Partial<Record<SlotKey, PendingFile | null>>;

/** 서버에 보낼 일: 올리기 또는 빼기 */
export type FileOp = { side: FileSide; kind: FileKind; file: File } | { removeId: number };

export const SIDES: FileSide[] = ['before', 'after'];
export const SIDE_LABEL: Record<FileSide, string> = { before: '전', after: '후' };
export const slotKey = (kind: FileKind, side: FileSide): SlotKey => `${kind}:${side}`;

export const IMAGE_EXTS = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp'];
const TEXT_EXTS = ['dat', 'txt', 'cfg', 'ini', 'csv', 'xml'];
const TEXT_MAX = 200 * 1024;
export const IMAGE_ACCEPT = IMAGE_EXTS.map(e => `.${e}`).join(',');

const extOf = (name: string) => (name.includes('.') ? name.split('.').pop() ?? '' : '').toLowerCase();

export const isImageFile = (f: File) => IMAGE_EXTS.includes(extOf(f.name)) || /^image\/(png|jpeg|gif|webp|bmp)$/.test(f.type);

/** 바뀐 줄 보기를 할 수 있는 텍스트 파일(.dat .txt .cfg .ini .csv .xml, 200KB 미만) */
export const isTextRowFile = (f: ChangeRowFile | null | undefined) =>
  !!f && TEXT_EXTS.includes((f.file_extension ?? extOf(f.original_name)).toLowerCase()) && (f.size_bytes ?? 0) < TEXT_MAX;

export function fileSize(bytes: number | null | undefined): string {
  if (bytes == null) return '';
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

/** 그림 보기·파일 내려받기 주소(GET /api/adapt-changes/row-files/{id}, 쿠키 로그인이라 a·img 에 바로 쓴다) */
export const rowFileUrl = (fileId: number, download = false) => `/api/adapt-changes/row-files/${fileId}${download ? '?download=1' : ''}`;

export const rowFile = (files: ChangeRowFile[] | undefined, kind: FileKind, side: FileSide) =>
  files?.find(f => f.file_kind === kind && f.side === side) ?? null;

export const hasKind = (files: ChangeRowFile[] | undefined, kind: FileKind) => !!files?.some(f => f.file_kind === kind);

/** 동작에 따라 쓸 수 있는 쪽 — 추가는 전 없음, 삭제는 후 없음 */
export const sideOpen = (action: RowAction, side: FileSide) => (side === 'before' ? action !== 'add' : action !== 'delete');

/** 칸에 새 파일을 고르거나(null = 빼기) 바꾼다. 상태 업데이터 안에서 불려도 되도록 부수 효과 없음 */
export function pickSlot(slots: PendingSlots, key: SlotKey, file: File | null): PendingSlots {
  return { ...slots, [key]: file ? { file } : null };
}

/** 고른 칸 → 서버 일. kinds 에 없는 종류·동작상 없는 쪽은 버린다. existing 이 있으면 null 칸은 빼기 */
export function slotOps(slots: PendingSlots, action: RowAction, kinds: Record<FileKind, boolean>, existing: ChangeRowFile[] = []): FileOp[] {
  const ops: FileOp[] = [];
  (['image', 'file'] as FileKind[]).forEach(kind => SIDES.forEach(side => {
    const old = rowFile(existing, kind, side);
    const v = slots[slotKey(kind, side)];
    const usable = kinds[kind] && sideOpen(action, side);
    if (v && usable) ops.push({ side, kind, file: v.file });
    else if (old && (v === null || !usable)) ops.push({ removeId: old.id });
  }));
  return ops;
}
