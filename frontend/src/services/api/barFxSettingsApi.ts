// 상단 바 효과 설정 API (작업 022) — 기념일 예고 일수. 로그인한 누구나 읽고 바꾼다(모든 PC 공통)
import { apiClient } from './client';
import type { LeadDays } from '../../utils/holidays';

export interface BarFxSettings {
  lead_days: LeadDays;
  defaults: LeadDays;
}

export const barFxSettingsApi = {
  get: () => apiClient.get<BarFxSettings>('/bar-fx-settings'),
  /** 빠진 기념일은 서버가 기본값으로 채운다. 0~30 밖이면 400 */
  save: (leadDays: LeadDays) => apiClient.put<BarFxSettings>('/bar-fx-settings', { lead_days: leadDays }),
};
