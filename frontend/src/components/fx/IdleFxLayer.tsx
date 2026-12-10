// 자리 비움 화면 효과 층 (작업 031) — 메인 틀(AppLayout)에 한 번. 효과가 나올 때만 붙는다(평소에는 캔버스·rAF 없음).
// 창 맨 위 "하늘 띠"(기념일·하늘 날씨, 아래 35% 는 서서히 투명) + 창 전체(떨어지는 날씨). 클릭 통과, 바탕 칠 없음.
// z-[45]: 내용·상단 바 위, 확인창(z-50~)·토스트(z-[200])·알림 창 아래. data-idle-fx = 열린 확인창 판정에서 자신을 뺌.
import { useEffect, useState } from 'react';
import { useEscLayer } from '../../hooks/useEscLayer';
import { useIdleFx } from '../../hooks/useIdleFx';
import type { IdleRun } from '../../hooks/useIdleFxPlayer';
import { weatherLabel } from '../../utils/weatherCodes';
import { FxIcon } from './FxIcons';

const CHIP = 'relative flex items-center gap-2 overflow-hidden rounded-lg border border-slate-200 bg-white/95 px-3 py-2 text-[12px] text-slate-700 shadow-sm dark:border-slate-600 dark:bg-slate-900/95 dark:text-slate-200 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:text-[var(--v2-text)] v2:shadow-none';
const SUB = 'text-slate-600 dark:text-slate-300 v2:text-[var(--v2-muted)]';
const STOP = 'min-h-[28px] shrink-0 whitespace-nowrap rounded-md border border-slate-300 bg-white px-2.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:text-[var(--v2-text)] v2:hover:bg-[var(--v2-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-sky-400 v2:focus-visible:ring-[var(--v2-accent)]';

interface ChipProps { run: IdleRun; onStop: () => void; bindProgress: (el: HTMLElement | null) => void }

/** 오른쪽 아래 안내 — 자동 재생은 1초 뒤 나타나는 글자만(버튼 없음), 미리 보기는 바로 [멈추기]·남은 시간 막대 */
function IdleChip({ run, onStop, bindProgress }: ChipProps) {
  const [shown, setShown] = useState(run.preview);
  useEffect(() => {
    const t = window.setTimeout(() => setShown(true), 1000);
    return () => window.clearTimeout(t);
  }, []);
  const name = run.holiday.label + (run.preview && run.weather ? ` + ${weatherLabel(run.weather)}` : '');
  return (
    <div role="status" aria-live="polite"
      className={`fixed bottom-6 right-6 max-w-[min(360px,calc(100vw-48px))] transition-opacity duration-300 ${shown ? 'opacity-100' : 'opacity-0'} ${run.preview ? 'pointer-events-auto' : ''}`}>
      <div className={`${CHIP} ${run.preview ? 'pr-2' : ''}`}>
        <FxIcon code={run.holiday.code} size={16} />
        <span className="min-w-0">
          <span className="mr-2 font-semibold">{name}</span>
          <span className={SUB}>{run.preview ? '미리 보기 중 — Esc 로 멈춤' : '마우스를 움직이면 사라집니다'}</span>
        </span>
        {run.preview && <button type="button" onClick={onStop} className={STOP}>멈추기</button>}
        {run.preview && (
          <span ref={bindProgress} style={{ transform: 'scaleX(1)' }}
            className="absolute bottom-0 left-0 right-0 h-[2px] origin-left rounded bg-current opacity-55" />
        )}
      </div>
    </div>
  );
}

/** 기존 화면 맨 위 공지 띠가 보이면 그 높이만큼 하늘 띠를 옅게(25%) — 공지 글자가 15초 동안 가려지지 않게 */
function fadeOverNotice(el: HTMLDivElement | null) {
  const bar = el && document.querySelector('[data-notice-bar]')?.firstElementChild?.getBoundingClientRect();
  if (!el || !bar || bar.height <= 0 || bar.top > 0) return;
  const h = Math.round(bar.bottom);
  const mask = `linear-gradient(to bottom,rgba(0,0,0,.25) 0,rgba(0,0,0,.25) ${h}px,#000 ${h + 10}px,#000 65%,transparent)`;
  el.style.maskImage = mask;
  el.style.setProperty('-webkit-mask-image', mask);
}

export function IdleFxLayer() {
  const { run, fading, stop, bindBand, bindField, bindProgress } = useIdleFx();
  // 미리 보기 중에만 Esc 층을 올린다(기존 Esc 처리는 그대로)
  useEscLayer(() => { stop(); }, !!run?.preview);
  if (!run) return null;
  return (
    <div data-idle-fx className={`pointer-events-none fixed inset-0 z-[45] transition-opacity duration-[250ms] ${fading ? 'opacity-0' : 'opacity-100'}`}>
      <div aria-hidden="true" className="absolute inset-0">
        <div className="absolute inset-0"><canvas ref={bindField} className="block h-full w-full" /></div>
        <div ref={fadeOverNotice} className="absolute inset-x-0 top-0 h-[clamp(120px,16vh,168px)] [mask-image:linear-gradient(to_bottom,#000_65%,transparent)]">
          <canvas ref={bindBand} className="block h-full w-full" />
        </div>
      </div>
      <IdleChip run={run} onStop={stop} bindProgress={bindProgress} />
    </div>
  );
}
