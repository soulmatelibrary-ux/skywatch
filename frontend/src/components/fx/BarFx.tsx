// 상단 바 날씨·기념일 효과 (작업 018) — 효과 층(canvas, 글자·버튼 뒤) · 아이콘 · 끄기 단추.
// 상단 바(header)는 첫 자식으로 BarFxLayer 를 두고, BAR_FX_HOST(fxPrefs)로 나머지 자식에 relative 를 줘서 글자가 효과 위에 오게 한다.
import { useNavigate } from 'react-router-dom';
import type { BarFxState } from '../../hooks/useBarFx';
import { weatherLabel, weatherSummary } from '../../utils/weatherCodes';
import { FxIcon } from './FxIcons';

/** 상단 바 첫 자식 — 바 밖으로 그려지지 않고(overflow hidden) 클릭을 막지 않는다 */
export function BarFxLayer({ fx }: { fx: BarFxState }) {
  const { bindCanvas } = fx;
  return (
    <div aria-hidden className="sw-fx-layer pointer-events-none absolute inset-0 overflow-hidden">
      <canvas ref={bindCanvas} className="block h-full w-full" />
    </div>
  );
}

const ICO = 'relative grid h-[30px] w-[30px] shrink-0 place-items-center rounded-md';
const BUBBLE = 'whitespace-nowrap rounded-full border border-slate-200 bg-white px-2 py-px text-[11px] font-semibold text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:text-[var(--v2-text)]';

interface Props {
  fx: BarFxState;
  /** 새 화면만 "날씨 미입력" 단추를 보인다 */
  showMissing?: boolean;
}

/** 기념일·날씨 아이콘 — 누르면 이 창에서 다시 보기(재생 중이면 멈춤). 현충일은 누를 수 없는 조기 아이콘 */
export function BarFxIcons({ fx, showMissing = false }: Props) {
  const navigate = useNavigate();
  const { holiday, weather, inherited, weatherCode, playing, off, current, canPlay, loaded, replay, bindProgress } = fx;
  const memorial = holiday?.code === 'memorial';
  const mainCode = holiday && !memorial ? holiday.code : weatherCode;
  const from = inherited ? ` (${inherited.from_shift}에서 이어짐)` : '';   // 야간 미입력 → 주간 마지막 날씨 (작업 023)
  const mainName = holiday && !memorial ? holiday.text : weatherCode ? `지금 근무 날씨 ${weatherLabel(weatherCode)}${from}` : '';
  const wxTip = `지금 근무 날씨: ${inherited ? weatherLabel(inherited.code) : weatherSummary(weather)}${from}`;
  const tip = playing ? `${mainName} — 누르면 멈춤` : off ? `${mainName} — 효과 꺼짐, 누르면 이 창에서 한 번 보기` : `${mainName} — 누르면 다시 보기`;
  return (
    <span className="inline-flex items-center gap-0.5 align-middle">
      {memorial && (
        <span role="img" aria-label={holiday?.text} title={holiday?.phase === 'day' ? '현충일 — 순국선열과 호국영령을 기리는 날' : holiday?.text} className={ICO}>
          <FxIcon code="memorial" />
        </span>
      )}
      {mainCode && canPlay && (
        <button type="button" onClick={replay} aria-pressed={playing} title={tip} aria-label={`${mainName} 효과 ${playing ? '멈추기' : '다시 보기'}`}
          className={`${ICO} hover:bg-slate-500/10 ${off && !playing ? 'opacity-80' : ''}`}>
          <FxIcon code={mainCode} />
          <span ref={bindProgress} hidden={!playing} style={{ transform: 'scaleX(0)' }}
            className="absolute bottom-[2px] left-1.5 right-1.5 h-[2px] origin-left rounded bg-current opacity-55" />
        </button>
      )}
      {holiday && weatherCode && (!canPlay || mainCode !== weatherCode) && (
        <span role="img" aria-label={wxTip} title={wxTip} className={ICO}><FxIcon code={weatherCode} size={16} /></span>
      )}
      {holiday?.phase === 'pre' && <span className={BUBBLE} title={holiday.text}>{holiday.text}</span>}
      {showMissing && loaded && current && !weather.length && (   // 이어받는 중이면 "야간 날씨 넣기" (작업 023)
        <button type="button" title={`지금 근무(${current.date.slice(5).replace('-', '/')} ${current.shift_type})의 날씨를 넣으러 쓰기 화면으로`}
          onClick={() => navigate(`/shift/write?date=${current.date}&shift=${encodeURIComponent(current.shift_type)}`, { state: { openWeather: true } })}
          className="ml-1 min-h-[26px] whitespace-nowrap rounded-md border border-dashed border-[var(--v2-line)] px-2 text-[12px] text-[var(--v2-muted)] hover:border-solid hover:text-[var(--v2-text)]">
          {inherited ? '야간 날씨 넣기' : '날씨 미입력'}
        </button>
      )}
    </span>
  );
}

/** 끄기 — 이 PC 의 모든 창, 다음 날에도 유지. 기념일·날씨가 없으면 숨김 */
export function BarFxOff({ fx, className = '' }: { fx: BarFxState; className?: string }) {
  if (!fx.holiday && !fx.weatherCode) return null;
  const label = fx.off ? '날씨·기념일 효과 켜기' : '날씨·기념일 효과 끄기';
  return (
    <button type="button" onClick={fx.toggleOff} aria-pressed={fx.off} aria-label={label}
      title={fx.off ? '효과 켜기 — 이 PC의 모든 창' : '효과 끄기 — 이 PC의 모든 창, 다음 날에도 유지'}
      className={`${ICO} hover:bg-slate-500/10 ${fx.off ? 'text-[#B42318] dark:text-[#FDA29B]' : 'text-slate-500 dark:text-slate-400'} ${className}`}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2" />
        {fx.off && <path d="M4 20 20 4" />}
      </svg>
    </button>
  );
}
