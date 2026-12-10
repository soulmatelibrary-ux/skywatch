// 관리 → 상단 바 효과 "효과 안내·미리 보기" (작업 031) — 효과마다 언제·어디서·몇 초 나오는지 + [미리 보기].
// 미리 보기는 끄기·움직임 줄이기와 상관없이 나오고 하루 한 번 기록에 남지 않는다. 예고 일수는 저장된 값(useBarFxLead).
import { useMemo, useState } from 'react';
import { useBarFxLead } from '../../hooks/useBarFxLead';
import { useCurrentWeather } from '../../hooks/useCurrentWeather';
import { useFxPreview } from '../../hooks/useFxPreview';
import { parseLead, type LeadInputs } from '../../hooks/useBarFxSettings';
import { HOLIDAY_CODES, HOLIDAY_LABEL, preText, type HolidayCode } from '../../utils/holidays';
import { WEATHER_CODES, weatherLabel } from '../../utils/weatherCodes';
import { kstToday } from '../../utils/shiftText';
import { LOG_FX_MS, buildLogScene, buildScene } from '../../utils/fx/fxEngine';
import { dayHoliday } from '../../utils/fx/idleGate';
import { prefersReducedMotion } from '../../utils/fx/fxPrefs';
import {
  DAY_ROW_TEXT, GROUP_TEXT, MEMORIAL_NOTE, MEMORIAL_TEXT, comboName, mdText, nextGeneral, nextIdleText,
  preRowText, upcomingDays, weatherRowText, whenText,
} from '../../utils/fx/fxGuideText';
import { V2_INPUT, V2_NOTICE } from '../common/v2Styles';
import { FxGuideGroup, FxGuideRow } from './FxGuideRow';
import { FxPreviewStrip } from './FxPreviewStrip';

const MUTED = 'text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]';
const SELECT = `min-h-[30px] rounded border border-slate-200 bg-white px-2 text-[13px] text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 ${V2_INPUT} v2:text-[var(--v2-text)]`;
const IDLE_CODES = HOLIDAY_CODES.filter(c => c !== 'memorial');
const LOG_LAYER_ALPHA = 0.75;   // 일지 창 실제 값(useLogFx)과 같음

interface Props { inputs: LeadInputs; status: 'loading' | 'ok' | 'error'; idleOff: boolean }

export function FxGuidePanel({ inputs, status, idleOff }: Props) {
  const p = useFxPreview();
  const { lead, ready } = useBarFxLead();
  const { data } = useCurrentWeather();
  const today = kstToday();
  const days = useMemo(() => upcomingDays(today), [today]);
  const curWx = data?.weather.length ? data.weather[data.weather.length - 1].code : data?.inherited?.code ?? null;
  const [hSel, setH] = useState<HolidayCode | null>(null);
  const [wSel, setW] = useState<string | null | undefined>(undefined);
  const h = hSel ?? [...IDLE_CODES].filter(c => days[c]).sort((a, b) => (days[a] ?? '').localeCompare(days[b] ?? ''))[0] ?? 'christmas';
  const wx = wSel === undefined ? curWx : wSel;
  const combo = comboName(h, wx);
  const notice = nextIdleText(days, today, idleOff, prefersReducedMotion());
  const dirty = status === 'ok' && HOLIDAY_CODES.some(c => parseLead(inputs[c]) !== lead[c]);
  const gen = nextGeneral(days, today);

  /** 상단 바 모양 띠 하나 */
  const barStrip = (id: string, icons: string[], name: string, hint: string, bubble?: string) => p.activeId === id && (
    <FxPreviewStrip variant="bar" icons={icons} name={name} bubble={bubble} hint={hint} failed={p.failed}
      bindCanvas={p.bindCanvas} bindProgress={p.bindProgress} />
  );
  /** 예고 줄 — 예고 0일이어도 모양은 1일 전으로 보여 준다 */
  const preRow = (code: HolidayCode, name: string, sec: number) => {
    const id = `pre:${code}`, label = HOLIDAY_LABEL[code], n = Math.max(1, lead[code]);
    const bubble = preText(label, n, n);
    const text = !ready ? '예고 일수를 불러오는 중…' : preRowText(code, lead[code]) + (status === 'error' ? ' (설정을 못 불러와 기본값으로 적었습니다)' : '');
    return (
      <FxGuideRow key={id} icons={[code]} name={name} when={days[code] ? `${label} ${mdText(days[code])}` : undefined} text={text}
        playing={p.isPlaying(id)} onToggle={() => p.toggle(id, buildScene({ code, label, phase: 'pre', daysLeft: n, text: bubble }, null))}>
        {barStrip(id, [code], label, `상단 바 모양, ${sec}초`, bubble)}
      </FxGuideRow>
    );
  };
  const pick = (next: () => void) => { p.stopFor(['combo', 'log']); next(); };
  const icons = wx ? [h, wx] : [h];

  return (
    <div className="mt-6">
      <h3 className="text-[15px] font-bold">효과 안내·미리 보기</h3>
      <p className={`mt-1 ${MUTED}`}>
        언제·어디서·몇 초 나오는지 읽고 [미리 보기]로 이 창에서 바로 볼 수 있습니다. 미리 보기는 끄기·움직임 줄이기 설정과 상관없이 나오고, 하루 한 번 기록에 남지 않습니다.
      </p>
      {notice && (
        <p className={`mt-3 rounded-lg border-l-4 border-blue-600 bg-blue-50 px-3 py-2 text-[13px] text-slate-700 dark:border-sky-400 dark:bg-sky-500/15 dark:text-slate-200 ${V2_NOTICE} v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-text)]`}>
          {notice}
        </p>
      )}

      <FxGuideGroup title="기념일 당일" count={HOLIDAY_CODES.length} icons={HOLIDAY_CODES} text={GROUP_TEXT.day} collapsible>
        {HOLIDAY_CODES.map(code => {
          const id = `day:${code}`, memorial = code === 'memorial';
          return (
            <FxGuideRow key={id} icons={[code]} name={HOLIDAY_LABEL[code]} when={whenText(code, days[code], today)}
              text={memorial ? MEMORIAL_TEXT : DAY_ROW_TEXT} note={memorial ? MEMORIAL_NOTE : undefined}
              playing={p.isPlaying(id)} onToggle={() => p.toggle(id, buildScene(dayHoliday(code), null))}>
              {barStrip(id, [code], HOLIDAY_LABEL[code], '상단 바 모양, 9초')}
            </FxGuideRow>
          );
        })}
      </FxGuideGroup>

      <FxGuideGroup title="예고" count={2} text={GROUP_TEXT.pre + (dirty ? ' (저장한 값 기준입니다)' : '')}>
        {preRow(gen, '일반 예고', 5)}
        {preRow('christmas', '성탄절 예고', 7)}
      </FxGuideGroup>

      <FxGuideGroup title="날씨" count={WEATHER_CODES.length} icons={[...WEATHER_CODES]} text={GROUP_TEXT.weather} collapsible>
        {WEATHER_CODES.map(code => (
          <FxGuideRow key={code} icons={[code]} name={weatherLabel(code)} text={weatherRowText(code)}
            playing={p.isPlaying(`wx:${code}`)} onToggle={() => p.toggle(`wx:${code}`, buildScene(null, code))}>
            {barStrip(`wx:${code}`, [code], weatherLabel(code), '상단 바 모양, 9초')}
          </FxGuideRow>
        ))}
      </FxGuideGroup>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-[13px] font-semibold">미리 볼 조합</span>
        <select aria-label="미리 볼 기념일" value={h} className={SELECT}
          onChange={e => pick(() => setH(e.target.value as HolidayCode))}>
          {IDLE_CODES.map(c => <option key={c} value={c}>{HOLIDAY_LABEL[c]}</option>)}
        </select>
        <select aria-label="미리 볼 날씨" value={wx ?? ''} className={SELECT}
          onChange={e => pick(() => setW(e.target.value || null))}>
          <option value="">없음</option>
          {WEATHER_CODES.map(c => <option key={c} value={c}>{weatherLabel(c)}</option>)}
        </select>
      </div>

      <FxGuideGroup title="함께 나올 때" text={GROUP_TEXT.combo}>
        <FxGuideRow icons={icons} name="함께 나올 때" text={`${combo}, 상단 바 9초`}
          playing={p.isPlaying('combo')} onToggle={() => p.toggle('combo', buildScene(dayHoliday(h), wx))}>
          {barStrip('combo', icons, combo, '상단 바 모양, 9초')}
        </FxGuideRow>
      </FxGuideGroup>

      <FxGuideGroup title="일지 창" text={GROUP_TEXT.log}>
        <FxGuideRow icons={icons} name="일지 창" text={`${combo}, 일지 머리 줄 ${LOG_FX_MS / 1000}초`}
          playing={p.isPlaying('log')} onToggle={() => p.toggle('log', buildLogScene(days[h] ?? today, wx), { alphaMul: LOG_LAYER_ALPHA })}>
          {p.activeId === 'log' && (
            <FxPreviewStrip variant="log" icons={icons} name={combo} date={days[h] ?? today} hint="일지 머리 줄 모양, 4초" failed={p.failed}
              bindCanvas={p.bindCanvas} bindProgress={p.bindProgress} />
          )}
        </FxGuideRow>
      </FxGuideGroup>

      <FxGuideGroup title="자리 비움 화면" text={GROUP_TEXT.idle}>
        <FxGuideRow icons={icons} name="자리 비움 화면" btn="창 전체로 미리 보기" playing={p.idlePlaying}
          onToggle={() => p.toggleIdle({ code: h, weather: wx })}
          text={<>{combo}, 창 전체 15초{idleOff && <><br />이 PC에서는 꺼 두었습니다. 미리 보기는 됩니다.</>}</>} />
      </FxGuideGroup>
    </div>
  );
}
