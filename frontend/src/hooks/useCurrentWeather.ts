// 지금 근무 날씨 (작업 018) — 상단 바 효과용. 창에 포커스가 올 때·5분마다 다시 읽고,
// 이 창이나 다른 창(업무일지 작성 새 창 등)에서 날씨를 저장하면(utils/weatherBus, 작업 022) 바로 다시 읽는다.
import { useCallback, useEffect, useState } from 'react';
import { shiftWeatherApi } from '../services/api/shiftWeatherApi';
import type { ShiftWeather } from '../types/shiftLog';
import { claimWeatherFx, onWeatherSaved } from '../utils/weatherBus';

const REFRESH_MS = 5 * 60 * 1000;

/** onSaved: 지금 근무 날씨를 새로 넣은 경우(다시 읽은 뒤) 넣은 코드와 함께 부른다.
 *  지난 근무 날씨면 아이콘만 바뀌고, 메인 창이 여럿이면 보이는 창 하나만(claimWeatherFx) 부른다. */
export function useCurrentWeather(onSaved?: (code: string) => void) {
  const [data, setData] = useState<ShiftWeather | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [tick, setTick] = useState(0);   // 다시 읽을 때마다 바뀜 (날짜가 바뀌었는지 다시 보게)

  const load = useCallback((): Promise<ShiftWeather | null> => shiftWeatherApi.current()
    .then(r => { const d = r.data.data ?? null; setData(d); return d; })
    .catch(() => null)   // 읽지 못하면 이전 값 유지 (효과만 안 바뀜)
    .finally(() => { setLoaded(true); setTick(t => t + 1); }), []);

  useEffect(() => {
    void load();
    const onFocus = () => { void load(); };
    const id = window.setInterval(() => { if (!document.hidden) void load(); }, REFRESH_MS);
    window.addEventListener('focus', onFocus);
    return () => { window.clearInterval(id); window.removeEventListener('focus', onFocus); };
  }, [load]);

  useEffect(() => onWeatherSaved(d => {
    void load().then(cur => {
      if (!d.code || !cur || cur.date !== d.date || cur.shift_type !== d.shift) return;
      if (document.hidden || !claimWeatherFx(d.id)) return;
      onSaved?.(d.code);
    });
  }), [load, onSaved]);

  return { data, loaded, tick };
}
