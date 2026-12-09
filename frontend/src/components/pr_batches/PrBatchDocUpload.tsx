import { useRef, useState } from 'react';
import type { PrBatchDocType } from '../../types/prBatch';
import { PR_INPUT, PR_PRIMARY_SM } from '../issues/PrSectionBar';

interface Props {
  types: PrBatchDocType[];
  uploading: boolean;
  onUpload: (files: File[], type: PrBatchDocType) => void;
}

// 문서 올리기: 종류를 고르고 파일을 끌어 놓거나 선택한다 (여러 개 한 번에 가능).
export function PrBatchDocUpload({ types, uploading, onUpload }: Props) {
  const [type, setType] = useState<PrBatchDocType>(types[0]);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const send = (list: FileList | null) => {
    const files = list ? Array.from(list) : [];
    if (files.length && !uploading) onUpload(files, type);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => { e.preventDefault(); setDragging(false); send(e.dataTransfer.files); }}
      className={`rounded-xl border border-dashed p-3.5 transition v2:rounded-md ${
        dragging
          ? 'border-blue-500 bg-blue-50/70 dark:border-sky-400 dark:bg-sky-500/15 v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)]'
          : 'border-slate-300/90 bg-slate-50/55 dark:border-slate-700 dark:bg-slate-800/45 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <label className="flex items-center gap-1.5 text-[12.5px] font-medium text-slate-700 dark:text-slate-200">
          문서 종류
          <select value={type} onChange={e => setType(e.target.value as PrBatchDocType)} className={PR_INPUT}>
            {types.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className={`h-[32px] px-3 ${PR_PRIMARY_SM}`}>
          {uploading ? '올리는 중…' : '파일 선택'}
        </button>
        <span className="text-[12px] text-slate-500 dark:text-slate-400">
          또는 여기로 끌어 놓으세요. 여러 파일을 한 번에 올릴 수 있고, 파일당 20MB까지입니다.
        </span>
      </div>
      <input ref={fileRef} type="file" multiple className="hidden" onChange={e => send(e.target.files)} />
    </div>
  );
}
