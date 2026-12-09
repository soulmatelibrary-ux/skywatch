// 변경 줄 그림 전·후 (2-13 B): 섬네일(240:150) 나란히, 칸 폭 600 미만이면 위아래(↓). 누르면 크게 보기(나란히|겹쳐 보기).
// 한쪽만 있으면 점선 칸 "전 그림 없음 (새로 넣은 그림)" / "후 그림 없음 (그림 뺌)". 그림은 테마와 무관하게 원래 색.
// ImageMini 는 대상 이력 줄의 72px 섬네일 전→후.
import { useState } from 'react';
import type { ChangeRowFile } from '../../../types/changeSet';
import { rowFile, rowFileUrl } from '../../../utils/rowFiles';
import { ImageCompareDialog } from './ImageCompareDialog';
import { MUTED, NONE_BOX, PAIR, THUMB } from './csStyles';

interface Props {
  files: ChangeRowFile[];
  name: string;
}

export function PairArrow() {
  return <span aria-hidden className={`text-center ${MUTED}`}><span className="@max-[600px]:hidden">→</span><span className="hidden @max-[600px]:inline">↓</span></span>;
}

/** 대상 이력 줄 72px 섬네일(테두리·바탕은 THUMB 과 같음) */
const MINI = 'block w-[72px] overflow-hidden rounded-md border border-slate-200/90 bg-[#F4F7FA] p-0 transition hover:border-blue-400 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:hover:border-sky-400 v2:border-[var(--v2-line)]';

const urls = (files: ChangeRowFile[]) => {
  const b = rowFile(files, 'image', 'before');
  const a = rowFile(files, 'image', 'after');
  return { before: b ? rowFileUrl(b.id) : null, after: a ? rowFileUrl(a.id) : null };
};

export function ImagePair({ files, name }: Props) {
  const [open, setOpen] = useState(false);
  const { before, after } = urls(files);
  const box = (src: string | null, label: '전' | '후') => (
    <figure className="m-0 min-w-0">
      <figcaption className={`mb-[3px] text-[12px] font-semibold ${MUTED}`}>{label}</figcaption>
      {src ? (
        <button type="button" onClick={() => setOpen(true)} aria-label={`${name} ${label} 그림 크게 보기`} className={THUMB}>
          <img src={src} alt="" loading="lazy" className="block aspect-[240/150] w-full object-contain" />
        </button>
      ) : <div className={NONE_BOX}>{label} 그림 없음<br />{label === '전' ? '(새로 넣은 그림)' : '(그림 뺌)'}</div>}
    </figure>
  );
  return (
    <>
      <div className={PAIR}>{box(before, '전')}<PairArrow />{box(after, '후')}</div>
      {open && <ImageCompareDialog title={`${name} 그림 전·후`} before={before} after={after} onClose={() => setOpen(false)} />}
    </>
  );
}

export function ImageMini({ files, name }: Props) {
  const [open, setOpen] = useState(false);
  const { before, after } = urls(files);
  if (!before && !after) return null;
  const mini = (src: string | null, label: string) => (src
    ? <button type="button" onClick={() => setOpen(true)} aria-label={`${name} ${label} 그림 크게 보기`} className={MINI}>
      <img src={src} alt="" loading="lazy" className="block aspect-[240/150] w-full object-contain" />
    </button>
    : <span className={`text-[12px] ${MUTED}`}>그림 없음</span>);
  return (
    <span className="inline-flex items-center gap-1.5">
      {mini(before, '전')}<span aria-label="에서" className={MUTED}>→</span>{mini(after, '후')}
      {open && <ImageCompareDialog title={`${name} 그림 전·후`} before={before} after={after} onClose={() => setOpen(false)} />}
    </span>
  );
}
