// 근무 날씨 칸 (작업 018) — 근무일지 쓰기 머리 · 기존 업무일지 작성 창이 같이 쓴다.
// 칩 "☀ 맑음 ×" → "❄ 눈 ×", [＋ 날씨 / ＋ 날씨 바뀜], 누르면 바로 저장되고 "저장됨" 2초.
import { Fragment, useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useShiftWeather } from '../../hooks/useShiftWeather';
import type { ShiftType } from '../../types/shiftLog';
import { weatherLabel, weatherTip } from '../../utils/weatherCodes';
import { FxIcon } from '../fx/FxIcons';
import { InheritedWeather } from '../fx/WeatherLine';
import { WeatherDeleteConfirm, WeatherPicker } from './WeatherPopover';

const MUTED = 'text-[12px] text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]';
const CHIP = 'inline-flex h-[26px] items-center gap-1 rounded-full border border-slate-200 bg-white pl-2 pr-0.5 text-[13px] text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:text-[var(--v2-text)]';
const DEL = 'inline-flex h-[22px] w-[22px] items-center justify-center rounded-full text-[14px] text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-red-500/15 dark:hover:text-red-300';
const ADD = 'h-[26px] rounded-full border border-dashed border-slate-300 bg-transparent px-2.5 text-[12px] font-semibold text-slate-600 hover:border-solid disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-600 dark:text-slate-300 v2:border-[var(--v2-line)] v2:text-[var(--v2-text)]';

interface Props {
  date: string;
  shift: ShiftType;
  /** 일지가 아직 저장되지 않은 새 일지(기존 업무일지 작성) — 고른 날씨를 들고 있다가 저장 뒤 저장 */
  deferred?: boolean;
  readOnly?: boolean;
  /** 상단 바 "날씨 미입력"으로 왔으면 고르기 창을 바로 연다 (근무일지 쓰기 화면) */
  openFromNav?: boolean;
  /** deferred 일 때 고른 날씨 코드 (작성 창이 일지 저장 뒤 savePendingWeather 로 저장) */
  onPending?: (codes: string[]) => void;
}

export function ShiftWeatherField({ date, shift, deferred = false, readOnly = false, openFromNav = false, onPending }: Props) {
  const { items, inherited, busy, status, add, remove, meId } = useShiftWeather(date, shift, deferred);
  const [pop, setPop] = useState<'pick' | number | null>(null);
  const [flash, setFlash] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const addBtn = useRef<HTMLButtonElement>(null);
  const lblId = useId();
  const location = useLocation();

  useEffect(() => { if (deferred) onPending?.(items.map(i => i.code)); }, [deferred, items, onPending]);

  const close = (focus = true) => { setPop(null); if (focus) addBtn.current?.focus(); };

  useEffect(() => {
    if (pop === null) return;
    const onDown = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setPop(null); };
    // Esc 는 이 작은 창만 닫는다 (먼저 받아서 작성 창 전체 닫기로 넘어가지 않게)
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setPop(null); addBtn.current?.focus(); } };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey, true);
    return () => { document.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey, true); };
  }, [pop]);

  // 상단 바 "날씨 미입력"으로 왔으면 고르기 창을 연다 (주소 이동마다 한 번, 렌더 중 상태 조정)
  const [navKey, setNavKey] = useState<string | null>(null);
  if (openFromNav && !readOnly && location.key !== navKey) {
    setNavKey(location.key);
    if ((location.state as { openWeather?: boolean } | null)?.openWeather) { setPop('pick'); setFlash(true); }
  }
  useEffect(() => {
    if (!flash) return;
    wrap.current?.scrollIntoView({ block: 'center' });
    const t = window.setTimeout(() => setFlash(false), 1200);
    return () => window.clearTimeout(t);
  }, [flash]);

  function onDelete(i: number) {
    const w = items[i];
    if (w.by != null && meId != null && w.by !== meId) { setPop(i); return; }
    remove(i);
    addBtn.current?.focus();
  }

  const confirmEntry = typeof pop === 'number' ? items[pop] : null;
  return (
    <span ref={wrap} className={`relative inline-flex flex-wrap items-center gap-1 rounded-lg transition-shadow ${flash ? 'ring-[3px] ring-blue-500/55' : ''}`}>
      <span id={lblId} className="text-[12px] font-bold text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]">날씨</span>
      {items.length === 0 && (inherited ? <InheritedWeather w={inherited} /> : <span className={MUTED}>날씨 미입력</span>)}
      {items.map((w, i) => (
        <Fragment key={`${w.code}-${w.at}-${i}`}>
          {i > 0 && <span aria-hidden className={MUTED}>→</span>}
          <span className={CHIP} title={weatherTip(w)}>
            <FxIcon code={w.code} size={16} />{weatherLabel(w.code)}
            {!readOnly && (
              <button type="button" className={DEL} disabled={busy} onClick={() => onDelete(i)} aria-label={`${weatherLabel(w.code)} 지우기 (${weatherTip(w)})`}>×</button>
            )}
          </span>
        </Fragment>
      ))}
      {!readOnly && (
        <button ref={addBtn} type="button" className={ADD} disabled={busy} aria-haspopup="dialog" aria-expanded={pop === 'pick'} aria-describedby={lblId}
          title={inherited ? '야간 날씨를 따로 넣습니다 (주간에서 이어진 날씨는 넣지 않음)' : undefined}
          onClick={() => setPop(p => (p === 'pick' ? null : 'pick'))}>
          {items.length ? '＋ 날씨 바뀜' : '＋ 날씨'}
        </button>
      )}
      <span role="status" aria-live="polite"
        className={`min-w-[4em] text-[12px] ${status?.kind === 'error' ? 'text-red-700 dark:text-red-300' : 'text-teal-700 dark:text-teal-300'}`}>
        {status?.text ?? (deferred && items.length ? '일지 저장 때 함께 저장' : '')}
      </span>
      {pop === 'pick' && <WeatherPicker items={items} onPick={c => { add(c); close(); }} />}
      {confirmEntry && <WeatherDeleteConfirm entry={confirmEntry} onKeep={() => close()} onDelete={() => { remove(pop as number); close(); }} />}
    </span>
  );
}
