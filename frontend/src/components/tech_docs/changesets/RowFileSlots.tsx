// 변경 줄 입력의 그림·파일 칸 (2-13 H): 형식 알약 "그림"·"파일"을 켜면 전→후 두 칸. 동작에 따라 칸을 끈다
// (추가는 "전 그림 없음 (추가)", 삭제는 "후 … 없음 (삭제)"). 고친 칸은 저장할 때 올린다(existing 은 이미 올린 것).
import type { ChangeRowFile, RowAction } from '../../../types/changeSet';
import { SIDES, SIDE_LABEL, rowFile, rowFileUrl, sideOpen, slotKey, type FileKind, type FileSide, type PendingSlots } from '../../../utils/rowFiles';
import { FileDropSlot, ImageDropZone } from './ImageDropZone';
import { PairArrow } from './ImagePair';
import { MUTED, PAIR } from './csStyles';

interface Props {
  action: RowAction;
  kinds: Record<FileKind, boolean>;
  slots: PendingSlots;
  existing?: ChangeRowFile[];
  onPick: (kind: FileKind, side: FileSide, file: File | null) => void;
}

const OFF = `flex items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-2 text-center text-[12.5px] dark:border-slate-600 dark:bg-slate-800/60 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] ${MUTED}`;

export function RowFileSlots({ action, kinds, slots, existing = [], onPick }: Props) {
  const off = (kind: FileKind, side: FileSide) => (
    <div className={`${OFF} ${kind === 'image' ? 'aspect-[240/150]' : 'min-h-[58px]'}`}>
      {SIDE_LABEL[side]} {kind === 'image' ? '그림' : '파일'} 없음 ({action === 'add' ? '추가' : '삭제'})
    </div>
  );
  /** 고른 새 파일 → 있던 파일(빼기로 표시하지 않았으면) 순 */
  const current = (kind: FileKind, side: FileSide) => {
    const v = slots[slotKey(kind, side)];
    if (v) return { src: v.file as File | string, name: v.file.name, size: v.file.size };
    if (v === null) return null;
    const old = rowFile(existing, kind, side);
    return old ? { src: rowFileUrl(old.id) as File | string, name: old.original_name, size: old.size_bytes } : null;
  };
  const cell = (kind: FileKind, side: FileSide) => {
    if (!sideOpen(action, side)) return off(kind, side);
    const cur = current(kind, side);
    const label = SIDE_LABEL[side] as '전' | '후';
    return kind === 'image'
      ? <ImageDropZone label={label} src={cur?.src ?? null} onFile={f => onPick(kind, side, f)} onClear={() => onPick(kind, side, null)} />
      : <FileDropSlot label={label} file={cur} onFile={f => onPick(kind, side, f)} onClear={() => onPick(kind, side, null)} />;
  };
  return (
    <>
      {(['image', 'file'] as FileKind[]).filter(k => kinds[k]).map(kind => (
        <div key={kind} className="@container mt-2.5" role="group" aria-label={kind === 'image' ? '그림 전·후' : '파일 전·후'}>
          <div className={PAIR}>{cell(kind, SIDES[0])}<PairArrow />{cell(kind, SIDES[1])}</div>
        </div>
      ))}
    </>
  );
}
