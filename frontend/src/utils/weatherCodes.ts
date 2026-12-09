// 근무 날씨 기록 (작업 018) — 선택지 9개, 근무당 3개까지. 서버 schemas/shift_weather.py 와 같은 코드.
import type { WeatherEntry, WeatherInherited } from '../types/shiftLog';

export const WEATHER_CODES = ['clear', 'clouds', 'overcast', 'rain', 'snow', 'fog', 'dust', 'wind', 'storm'] as const;
export type WeatherCode = (typeof WEATHER_CODES)[number];
export const WEATHER_MAX = 3;

export const WEATHER_LABEL: Record<WeatherCode, string> = {
  clear: '맑음', clouds: '구름', overcast: '흐림', rain: '비', snow: '눈',
  fog: '안개', dust: '황사/연무', wind: '강풍', storm: '뇌우',
};

export function weatherLabel(code: string): string {
  return WEATHER_LABEL[code as WeatherCode] ?? code;
}

/** 이 창에서 날씨를 저장했다는 window 이벤트 이름 (detail: utils/weatherBus 의 WeatherSaved) */
export const WEATHER_SAVED_EVENT = 'sw-weather-saved';

const kst = (at: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', hourCycle: 'h23', ...opts });

/** "12/8 18:40" (KST) */
export function fmtWeatherAt(at: string): string {
  if (!at) return '방금';
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return at;
  const md = kst(at, { month: 'numeric', day: 'numeric' }).replace(/\.\s?/g, '/').replace(/\/$/, '');
  return `${md} ${weatherHhmm(at)}`;
}

/** "18:40" (KST) */
export function weatherHhmm(at: string): string {
  if (!at) return '';
  return kst(at, { hour: '2-digit', minute: '2-digit' }).replace(/\s/g, '');
}

/** "맑음 → 눈" */
export function weatherSummary(items: Pick<WeatherEntry, 'code'>[]): string {
  return items.map(i => weatherLabel(i.code)).join(' → ');
}

/** 칩·줄의 마우스 올림 문구: "눈 — 김민수, 12/9 03:12 넣음" */
export function weatherTip(w: WeatherEntry): string {
  return `${weatherLabel(w.code)} — ${w.by_name ?? '알 수 없음'}, ${w.at ? `${fmtWeatherAt(w.at)} 넣음` : '저장 전'}`;
}

/** 이어받은 날씨(작업 023)의 마우스 올림 문구: "눈 — 주간 일지 마지막 날씨에서 이어짐 (야간 날씨 미입력)" */
export function inheritedTip(w: WeatherInherited): string {
  return `${weatherLabel(w.code)} — ${w.from_shift} 일지 마지막 날씨에서 이어짐 (야간 날씨 미입력)`;
}
