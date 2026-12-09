// 그림 전·후 크게 보기 (2-13 B·I): max-w 940, [나란히|겹쳐 보기]. 겹쳐 보기는 후 그림을 clip-path 로 잘라 경계선·슬라이더(키보드 가능).
// 한쪽만 있으면 겹쳐 보기를 끄고 안내. 그림은 테마와 무관하게 원래 색(옅은 회색 바탕), 경계선·딱지는 #0f172a + 흰 글자. Esc 로 닫힘.
import { useState } from 'react';
import { DialogShell } from './ChangeSetDialogs';
import { BTN, MUTED, SEG_WRAP, segBtn } from './csStyles';

interface Props {
  title: string;
  before: string | null;
  after: string | null;
  onClose: () => void;
}

const IMG_BOX = 'overflow-hidden rounded-lg border border-slate-200 bg-[#F4F7FA] dark:border-slate-600 v2:rounded-md v2:border-[var(--v2-line)]';
const TAG = 'absolute top-1.5 rounded bg-[#0f172a] px-1.5 py-[1px] text-[12px] font-bold text-white';

function Side({ label, src, none }: { label: string; src: string | null; none: string }) {
  return (
    <figure className="m-0 min-w-0">
      <figcaption className={`mb-1 text-[12px] font-semibold ${MUTED}`}>{label}</figcaption>
      {src ? <div className={IMG_BOX}><img src={src} alt={`${label} 그림`} className="block h-auto w-full" /></div>
        : <div className={`flex aspect-[240/150] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-2 text-center text-[12.5px] dark:border-slate-600 dark:bg-slate-800/60 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] ${MUTED}`}>{none}</div>}
    </figure>
  );
}

export function ImageCompareDialog({ title, before, after, onClose }: Props) {
  const both = !!before && !!after;
  const [mode, setMode] = useState<'side' | 'over'>('side');
  const [pos, setPos] = useState(50);
  const over = both && mode === 'over';

  return (
    <DialogShell title={title} wide onClose={onClose} footer={<button type="button" onClick={onClose} className={BTN}>닫기</button>}>
      <div className="flex flex-wrap items-center gap-2.5">
        <span role="group" aria-label="보기 방식" className={SEG_WRAP}>
          <button type="button" aria-pressed={!over} onClick={() => setMode('side')} className={segBtn(!over)}>나란히</button>
          <button type="button" aria-pressed={over} disabled={!both} onClick={() => setMode('over')} className={`${segBtn(over)} disabled:opacity-40`}>겹쳐 보기</button>
        </span>
        {!both && <span className={`text-[12.5px] ${MUTED}`}>한쪽 그림만 있어 겹쳐 볼 수 없습니다.</span>}
      </div>
      {!over ? (
        <div className="@container mb-1 mt-3">
          <div className="grid grid-cols-[minmax(0,1fr)_18px_minmax(0,1fr)] items-center gap-2 @max-[600px]:grid-cols-1">
            <Side label="전" src={before} none="전 그림 없음 (새로 넣은 그림)" />
            <span aria-hidden className={`text-center ${MUTED}`}><span className="@max-[600px]:hidden">→</span><span className="hidden @max-[600px]:inline">↓</span></span>
            <Side label="후" src={after} none="후 그림 없음 (그림 뺌)" />
          </div>
        </div>
      ) : (
        <div className="mb-1 mt-3">
          <div className={`relative mx-auto max-w-[760px] ${IMG_BOX}`}>
            <img src={before ?? ''} alt="전 그림" className="block h-auto w-full" />
            <img src={after ?? ''} alt="후 그림" className="absolute inset-0 block h-full w-full object-contain object-left-top"
              style={{ clipPath: `inset(0 0 0 ${pos}%)` }} />
            <span aria-hidden className="absolute bottom-0 top-0 w-[2px] bg-[#0f172a] shadow-[0_0_0_1px_#fff]" style={{ left: `${pos}%` }} />
            <span className={`${TAG} left-1.5`}>전</span>
            <span className={`${TAG} right-1.5`}>후</span>
          </div>
          <label className="mx-auto mt-2.5 flex max-w-[760px] items-center gap-2.5 text-[13px]">
            전<input type="range" min={0} max={100} value={pos} onChange={e => setPos(Number(e.target.value))} aria-label="전·후 경계 위치" className="flex-1 accent-blue-600 dark:accent-sky-400" />후
          </label>
        </div>
      )}
    </DialogShell>
  );
}
