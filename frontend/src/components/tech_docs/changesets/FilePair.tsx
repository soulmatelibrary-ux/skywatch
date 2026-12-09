// 변경 줄 파일 전·후 (2-13 B): 상자마다 이름·크기·[내려받기]. 둘 다 텍스트(.dat .txt .cfg .ini .csv .xml, 200KB 미만)면
// [바뀐 줄 보기]/[바뀐 줄 접기] → 정의 비교(DefinitionDiff)와 같은 모양, 바뀐 줄 앞뒤 2줄만 보이고 나머지는 접는다.
import { useState } from 'react';
import type { ChangeRowFile } from '../../../types/changeSet';
import { useRowFileDiffText } from '../../../hooks/useRowFiles';
import { fileSize, isTextRowFile, rowFile, rowFileUrl } from '../../../utils/rowFiles';
import { DefinitionDiff } from './DefinitionDiff';
import { PairArrow } from './ImagePair';
import { LINK, MUTED, PAIR, STRONG, SUB_BOX } from './csStyles';

const NONE = `flex min-h-[58px] items-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-2.5 py-2 text-[12.5px] dark:border-slate-600 dark:bg-slate-800/60 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] ${MUTED}`;

function FileBox({ f, label }: { f: ChangeRowFile | null; label: '전' | '후' }) {
  if (!f) return <div className={NONE}>{label} 파일 없음 {label === '전' ? '(새로 넣은 파일)' : '(파일 뺌)'}</div>;
  return (
    <div className={`min-h-[58px] min-w-0 px-2.5 py-2 text-[13px] ${SUB_BOX}`}>
      <span className={`text-[12px] font-semibold ${MUTED}`}>{label}</span>
      <b className={`block break-all font-bold ${STRONG}`}>{f.original_name}</b>
      <small className={`mr-2 text-[12px] ${MUTED}`}>{fileSize(f.size_bytes)}</small>
      <a href={rowFileUrl(f.id, true)} download={f.original_name} className={LINK} aria-label={`${label} 파일 ${f.original_name} 내려받기`}>내려받기</a>
    </div>
  );
}

export function FilePair({ files }: { files: ChangeRowFile[] }) {
  const [open, setOpen] = useState(false);
  const b = rowFile(files, 'file', 'before');
  const a = rowFile(files, 'file', 'after');
  const canDiff = isTextRowFile(b) && isTextRowFile(a);
  const text = useRowFileDiffText(canDiff ? b?.id ?? null : null, canDiff ? a?.id ?? null : null, open);
  return (
    <>
      <div className={PAIR}><FileBox f={b} label="전" /><PairArrow /><FileBox f={a} label="후" /></div>
      {canDiff && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(v => !v)} className={`${LINK} mt-1.5`}>
          {open ? '바뀐 줄 접기' : '바뀐 줄 보기'}
        </button>
      )}
      {open && canDiff && (
        <div className="mt-1.5 max-w-[640px]">
          {text.loading ? <p className={`text-[12.5px] ${MUTED}`}>파일 본문을 불러오는 중…</p>
            : text.error ? <p className="text-[12.5px] text-red-700 dark:text-red-300">{text.error}</p>
              : text.before === text.after ? <p className={`text-[12.5px] ${MUTED}`}>두 파일의 내용이 같습니다.</p>
                : <DefinitionDiff before={text.before} after={text.after} context={2} />}
        </div>
      )}
    </>
  );
}
