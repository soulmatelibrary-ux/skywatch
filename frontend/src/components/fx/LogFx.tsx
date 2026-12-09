// 일지 창 날씨·기념일 효과 (작업 023) — 머리 막대(LogDetailHeader) 안의 효과 층과 아이콘 묶음.
// 부품·문구는 상단 바(BarFx.tsx)와 같고, "지금 근무" 대신 "그 근무 날씨"로 쓴다. 날씨·기념일이 없으면 둘 다 그리지 않는다.
import type { LogFxState } from '../../hooks/useLogFx';
import { weatherLabel, weatherSummary } from '../../utils/weatherCodes';
import { FxIcon } from './FxIcons';

/** 머리 막대 첫 자식 — 막대 밖으로 그려지지 않고 클릭을 막지 않는다 */
export function LogFxLayer({ fx }: { fx: LogFxState }) {
  const { bindCanvas, canPlay } = fx;
  if (!canPlay) return null;
  return (
    <div aria-hidden className="sw-fx-layer pointer-events-none absolute inset-0 overflow-hidden">
      <canvas ref={bindCanvas} className="block h-full w-full" />
    </div>
  );
}

const ICO = 'relative grid h-[30px] w-[30px] shrink-0 place-items-center rounded-md';
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-sky-400 v2:focus-visible:ring-[var(--v2-accent)]';
const NAME = 'ml-0.5 whitespace-nowrap text-[12px] font-semibold text-slate-700 dark:text-slate-200 v2:text-[var(--v2-text)] max-[720px]:sr-only';

/** 기념일·날씨 아이콘 — 누르면 이 창에서 다시 보기(재생 중이면 멈춤). 현충일은 누를 수 없는 조기 아이콘 */
export function LogFxIcons({ fx }: { fx: LogFxState }) {
  const { holiday, weather, inherited, weatherCode, playing, off, canPlay, replay, bindProgress } = fx;
  if (!holiday && !weatherCode) return null;
  const memorial = holiday?.code === 'memorial';
  const from = inherited ? ` (${inherited.from_shift}에서 이어짐)` : '';
  const wxText = weatherCode ? `${inherited ? weatherLabel(weatherCode) : weatherSummary(weather)}${from}` : '';
  const wxTip = `그 근무 날씨: ${wxText}`;
  const mainHoliday = holiday && !memorial ? holiday : null;
  const mainCode = mainHoliday ? mainHoliday.code : weatherCode;
  const mainName = mainHoliday ? mainHoliday.label : wxTip;
  const tip = playing ? `${mainName} — 누르면 멈춤` : off ? `${mainName} — 효과 꺼짐, 누르면 이 창에서 한 번 보기` : `${mainName} — 누르면 다시 보기`;
  const wxAria = weatherCode ? `${weatherLabel(weatherCode)}${inherited ? `(${inherited.from_shift}에서 이어짐)` : ''}` : '';
  const what = mainHoliday ? [mainHoliday.label, wxAria].filter(Boolean).join('·') : `날씨 ${wxAria}`;
  return (
    // 메인 앱 떠 있는 창은 머리 막대가 끌기 손잡이 — 아이콘을 누를 때 창이 끌리지 않게
    <span className="inline-flex shrink-0 items-center gap-0.5" onMouseDown={e => e.stopPropagation()}>
      {memorial && (
        <>
          <span role="img" aria-label="현충일" title="현충일 — 순국선열과 호국영령을 기리는 날" className={ICO}><FxIcon code="memorial" /></span>
          <span aria-hidden className={NAME}>{holiday?.label}</span>
        </>
      )}
      {mainCode && canPlay && (
        // 라벨은 고정, 재생 중인지는 aria-pressed 로만. 꺼짐 흐림은 아이콘 그래픽 3:1 이 남는 80%
        <button type="button" onClick={replay} aria-pressed={playing} title={tip} aria-label={`${what} 효과 보기`}
          className={`${ICO} ${FOCUS} hover:bg-slate-500/10 ${off && !playing ? 'opacity-80' : ''}`}>
          <FxIcon code={mainCode} />
          <span ref={bindProgress} hidden={!playing} style={{ transform: 'scaleX(0)' }}
            className="absolute bottom-[2px] left-1.5 right-1.5 h-[2px] origin-left rounded bg-current opacity-55" />
        </button>
      )}
      {mainHoliday && canPlay && <span aria-hidden className={NAME}>{mainHoliday.label}</span>}
      {weatherCode && (memorial || !canPlay || mainCode !== weatherCode) && (
        <span role="img" aria-label={wxTip} title={wxTip} className={ICO}><FxIcon code={weatherCode} size={16} /></span>
      )}
    </span>
  );
}
