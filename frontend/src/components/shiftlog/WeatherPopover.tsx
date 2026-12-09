// 날씨 칸의 작은 창 (작업 018) — 고르기(3×3) / 남의 날씨 지우기 확인. ShiftWeatherField 가 연다.
import { useEffect, useRef } from 'react';
import type { WeatherEntry } from '../../types/shiftLog';
import { WEATHER_CODES, WEATHER_LABEL, WEATHER_MAX, fmtWeatherAt, weatherLabel } from '../../utils/weatherCodes';
import { FxIcon } from '../fx/FxIcons';

const BOX = 'absolute left-0 top-[calc(100%+6px)] z-40 rounded-lg border border-slate-200 bg-white p-2.5 text-slate-800 shadow-[0_8px_24px_rgba(15,23,42,.18)] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:text-[var(--v2-text)]';
const SUB = 'mb-2 mt-0.5 text-[12px] text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]';

interface PickProps {
  items: WeatherEntry[];
  onPick: (code: string) => void;
}

/** 날씨 고르기 — 고른 순서대로 이어짐, 3개까지, 마지막 날씨와 같은 것은 못 고름 */
export function WeatherPicker({ items, onPick }: PickProps) {
  const ref = useRef<HTMLDivElement>(null);
  const full = items.length >= WEATHER_MAX;
  const last = items[items.length - 1]?.code;
  useEffect(() => { ref.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus(); }, []);
  return (
    <div ref={ref} role="dialog" aria-label="날씨 넣기" className={`${BOX} w-[300px]`}>
      <h3 className="text-[13px] font-bold">{items.length ? '바뀐 날씨 넣기' : '지금 날씨 넣기'}</h3>
      <p className={SUB}>고른 순서대로 이어집니다. 근무당 3개까지, 누르면 바로 저장됩니다.</p>
      <div className="grid grid-cols-3 gap-1">
        {WEATHER_CODES.map(c => (
          <button key={c} type="button" disabled={full || c === last} onClick={() => onPick(c)}
            title={c === last ? '지금 마지막 날씨와 같습니다' : undefined}
            className="inline-flex h-[40px] items-center justify-center gap-1 rounded-md border border-slate-200 text-[13px] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent dark:border-slate-700 dark:hover:bg-slate-700/50 v2:border-[var(--v2-line)] v2:hover:bg-[var(--v2-hover)]">
            <FxIcon code={c} size={18} />{WEATHER_LABEL[c]}
          </button>
        ))}
      </div>
      {full && <p className="mt-2 text-[12px] text-amber-800 dark:text-amber-300">3개까지 넣을 수 있습니다. 하나를 지운 뒤 넣으세요.</p>}
    </div>
  );
}

interface ConfirmProps {
  entry: WeatherEntry;
  onKeep: () => void;
  onDelete: () => void;
}

/** 다른 사람이 넣은 날씨를 지울 때 한 번 묻는다 */
export function WeatherDeleteConfirm({ entry, onKeep, onDelete }: ConfirmProps) {
  const keep = useRef<HTMLButtonElement>(null);
  useEffect(() => { keep.current?.focus(); }, []);
  return (
    <div role="alertdialog" aria-label="날씨 지우기 확인" className={`${BOX} w-[280px]`}>
      <h3 className="text-[13px] font-bold">{entry.by_name ?? '다른 근무자'} 님이 넣은 날씨를 지울까요?</h3>
      <p className={SUB}>{fmtWeatherAt(entry.at)}에 넣은 &lsquo;{weatherLabel(entry.code)}&rsquo;이 지워집니다.</p>
      <div className="flex justify-end gap-1.5">
        <button ref={keep} type="button" onClick={onKeep}
          className="rounded-md border border-slate-200 px-3 py-1 text-[12px] text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700/50">그대로 두기</button>
        <button type="button" onClick={onDelete}
          className="rounded-md bg-[#B42318] px-3 py-1 text-[12px] font-bold text-white hover:brightness-110 dark:bg-[#F97066] dark:text-[#1B0A08]">지우기</button>
      </div>
    </div>
  );
}
