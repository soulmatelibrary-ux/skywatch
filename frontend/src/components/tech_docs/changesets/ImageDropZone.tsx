// 그림 넣는 칸 (2-13 H): tabindex 0·role button, 점선 2px. 누른 뒤 Ctrl+V / 끌어 놓기 / [파일 고르기], Enter 로도 파일 고르기.
// 그림이 있으면 그 그림 + [빼기], 다시 붙여 넣으면 바뀐다. 그림 아닌 것을 붙이면 안내 문구.
// FileDropSlot 은 파일 칸(끌어 놓기 또는 [파일 고르기], 이름·크기·[빼기]).
import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type KeyboardEvent } from 'react';
import { IMAGE_ACCEPT, fileSize, isImageFile } from '../../../utils/rowFiles';
import { BTN_SM, LINK, MUTED, STRONG } from './csStyles';

const NOT_IMAGE = '붙여 넣은 내용에 그림이 없습니다. 화면 캡처 후 다시 붙여 넣으세요.';
const ZONE = 'relative flex aspect-[240/150] flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border-2 border-dashed p-2 text-center text-[12.5px] outline-none transition v2:rounded-md';
const IDLE = `border-slate-200/90 bg-slate-50/80 focus:border-blue-500 focus:bg-blue-50/50 dark:border-slate-700 dark:bg-slate-800/60 dark:focus:border-sky-400 dark:focus:bg-sky-500/15 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] v2:focus:border-[var(--v2-accent)] v2:focus:bg-[var(--v2-accent-soft)] ${MUTED}`;
const OVER = 'border-blue-500 bg-blue-50/60 dark:border-sky-400 dark:bg-sky-500/15 v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)]';

/** 아직 안 올린 그림 미리보기 — 주소는 보일 때만 만들고 사라지거나 바뀌면 놓아 준다(상태에 두지 않음) */
function FilePreview({ file, alt }: { file: File; alt: string }) {
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (img.current) img.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <img ref={img} alt={alt} className="h-full w-full object-contain" />;
}

interface ZoneProps {
  label: '전' | '후';
  /** 올린 그림 주소 또는 고른(안 올린) 그림 파일 */
  src: string | File | null;
  onFile: (f: File) => void;
  onClear: () => void;
}

export function ImageDropZone({ label, src, onFile, onClear }: ZoneProps) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [msg, setMsg] = useState('');
  const take = (f: File | null | undefined) => {
    if (f && isImageFile(f)) { setMsg(''); onFile(f); } else setMsg(f ? '그림 파일(png·jpg·gif·webp·bmp)만 넣을 수 있습니다.' : NOT_IMAGE);
  };
  const onPaste = (e: ClipboardEvent) => {
    e.preventDefault();
    take(Array.from(e.clipboardData.files).find(isImageFile) ?? null);
  };
  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); };
  const onKey = (e: KeyboardEvent) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); input.current?.click(); } };

  return (
    <div className="min-w-0">
      <div tabIndex={0} role="button" onPaste={onPaste} onKeyDown={onKey} onDrop={onDrop}
        onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        aria-label={src ? `${label} 그림 (누른 뒤 Ctrl+V 로 바꾸기)` : `${label} 그림 넣기: 누른 뒤 Ctrl+V 또는 끌어 놓기`}
        className={`${ZONE} ${over ? OVER : src ? 'border-solid border-slate-300 bg-[#F4F7FA] p-0 focus:border-sky-600 dark:border-slate-600 dark:focus:border-sky-400' : IDLE}`}>
        {src ? (
          <>
            {typeof src === 'string'
              ? <img src={src} alt={`${label} 그림`} className="h-full w-full object-contain" />
              : <FilePreview file={src} alt={`${label} 그림`} />}
            <span className="absolute bottom-1 right-1"><button type="button" onClick={() => { setMsg(''); onClear(); }} className={BTN_SM}>빼기</button></span>
          </>
        ) : (
          <>
            <b className={`text-[13px] ${STRONG}`}>{label} 그림</b>
            <span>여기를 누르고 Ctrl+V, 또는 끌어 놓기</span>
            <button type="button" onClick={() => input.current?.click()} className={`${LINK} text-[12px]`}>파일 고르기</button>
          </>
        )}
        <input ref={input} type="file" accept={IMAGE_ACCEPT} hidden onChange={e => { take(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      {msg && <p role="alert" className="mt-1 text-[12px] text-amber-700 dark:text-amber-300">{msg}</p>}
    </div>
  );
}

interface SlotProps {
  label: '전' | '후';
  file: { name: string; size: number | null } | null;
  onFile: (f: File) => void;
  onClear: () => void;
}

export function FileDropSlot({ label, file, onFile, onClear }: SlotProps) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) onFile(f); }}
      className={`min-h-[58px] min-w-0 rounded-lg border-2 px-2.5 py-2 text-[12.5px] transition v2:rounded-md ${over ? OVER : file ? 'border-solid border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]' : `border-dashed ${IDLE}`}`}>
      {file ? (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={MUTED}>{label}</span>
          <b className={`break-all ${STRONG}`}>{file.name}</b>
          <small className={MUTED}>{fileSize(file.size)}</small>
          <button type="button" onClick={onClear} className={LINK}>빼기</button>
        </span>
      ) : (
        <span><b className={STRONG}>{label} 파일</b> 끌어 놓기 또는{' '}
          <button type="button" onClick={() => input.current?.click()} className={LINK}>파일 고르기</button>
        </span>
      )}
      <input ref={input} type="file" hidden aria-label={`${label} 파일 고르기`} onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }} />
    </div>
  );
}
