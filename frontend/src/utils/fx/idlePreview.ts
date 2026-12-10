// 자리 비움 화면 미리 보기 (작업 031) — 관리 → 상단 바 효과 버튼에서 메인 틀(AppLayout)의 자리 비움 층으로 요청. 같은 창 안에서만.
import type { HolidayCode } from '../holidays';

export interface IdlePreviewReq { code: HolidayCode; weather: string | null }

const requests = new Set<(r: IdlePreviewReq | null) => void>();
const listeners = new Set<() => void>();
let playing = false;

/** r = 미리 보기 시작, null = 멈추기 */
export const requestIdlePreview = (r: IdlePreviewReq | null) => requests.forEach(cb => cb(r));
export function onIdlePreviewRequest(cb: (r: IdlePreviewReq | null) => void): () => void {
  requests.add(cb);
  return () => { requests.delete(cb); };
}

/** 미리 보기 재생 중인지 — 관리 화면 버튼이 [멈추기]로 바뀐다 (useSyncExternalStore 용) */
export const idlePreviewPlaying = () => playing;
export function setIdlePreviewPlaying(on: boolean): void {
  if (on === playing) return;
  playing = on;
  listeners.forEach(cb => cb());
}
export function subscribeIdlePreview(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}
