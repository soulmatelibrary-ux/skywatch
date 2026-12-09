// 야간 날씨 칸이 이어받는 중일 때 (작업 023) — 같은 날 주간 날씨 저장 알림(utils/weatherBus)이 오면 숫자를 올려
// 날씨 칸(useShiftWeather)이 다시 읽게 한다. 야간 자기 기록이 있으면 듣지 않는다.
import { useEffect, useState } from 'react';
import { onWeatherSaved } from '../utils/weatherBus';

export function useDayWeatherTick(date: string, shift: string, inheriting: boolean): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!inheriting || shift !== '야간') return;
    return onWeatherSaved(d => { if (d.date === date && d.shift === '주간') setTick(t => t + 1); });
  }, [date, shift, inheriting]);
  return tick;
}
