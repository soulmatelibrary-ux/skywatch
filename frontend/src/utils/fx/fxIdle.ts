// 자리 비움 화면 효과 장면 (작업 031) — 창 맨 위 "하늘 띠"(상단 바 효과를 k배 확대)와 창 전체(떨어지는 날씨만) 두 층.
// 큰 그림(태극기·해·달·썰매)은 띠 안에만 그려 화면 가운데를 덮지 않는다. 두 층 입자 합계 120개 이하.
import type { HolidayState } from '../holidays';
import { buildScene, type FxLayer } from './fxEngine';

export const IDLE_AFTER_MS = 10 * 60 * 1000;   // 10분 — 관리 화면에서 바꾸지 않는다
export const IDLE_PLAY_MS = 15000;
export const IDLE_ALPHA = 0.6;
export const IDLE_DPR_MAX = 1.5;
/** 하늘 날씨(띠 안) / 떨어지는 날씨(창 전체) */
export const SKY_WX = ['clear', 'clouds', 'overcast', 'fog'];
export const FALL_WX = ['rain', 'snow', 'dust', 'wind', 'storm'];

const BAR_H = 56;   // 띠는 상단 바 높이 56px 로 그린 뒤 확대
const MAX_DOTS = 120;
/** 종류별 기본 입자 수(scale 1) — 두 캔버스 합계를 맞출 때만 쓴다 */
const DOTS: Record<string, number> = {
  rain: 55, snow: 50, dust: 60, wind: 12, storm: 44, clouds: 5, overcast: 9, fog: 6,
  newyear: 10, children: 9, buddha: 8, hangul: 22, christmas: 48, seollal: 3, chuseok: 3,
};
const dots = (ls: FxLayer[]) => ls.reduce((n, l) => n + (DOTS[l.kind] ?? 0) * l.scale, 0);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export interface IdleScene { band: FxLayer[]; field: FxLayer[]; zoom: number }

/** 띠 높이 = clamp(120px, 16vh, 168px) — IdleFxLayer 의 띠 클래스와 같은 규칙 */
export const bandZoom = (H: number) => clamp(H * 0.16, 120, 168) / BAR_H;

/** 기념일 당일(현충일 제외) + 지금 근무 날씨 → 두 층. W·H 는 창 CSS 크기. 그 밖의 날은 빈 장면 */
export function buildIdleScene(holiday: HolidayState | null, weather: string | null, W: number, H: number): IdleScene {
  const zoom = bandZoom(H);
  if (!holiday || holiday.phase !== 'day' || holiday.code === 'memorial') return { band: [], field: [], zoom };
  const fall = weather && FALL_WX.includes(weather) ? weather : null;
  const sky = weather && SKY_WX.includes(weather) ? weather : null;
  const band = buildScene(holiday, sky).map(l => ({ ...l, dur: IDLE_PLAY_MS }));
  // 떨어지는 날씨가 있으면 그것 하나(성탄절이어도 눈이 두 겹 되지 않게), 없으면 성탄절만 약한 눈
  const kind = fall ?? (holiday.code === 'christmas' ? 'snow' : null);
  if (!kind) return { band, field: [], zoom };
  const s = clamp((W * H) / 800000, 0.6, 1.8);
  const room = Math.max(0, MAX_DOTS - dots(band)) / (DOTS[kind] ?? 1);
  const scale = Math.min((fall ? 0.8 : 0.5) * s, room);
  return { band, field: scale > 0.05 ? [{ kind, scale, alpha: 1, dur: IDLE_PLAY_MS }] : [], zoom };
}
