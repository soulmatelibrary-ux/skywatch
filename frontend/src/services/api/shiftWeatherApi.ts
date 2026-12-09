// 근무 날씨 기록 API (작업 018)
import { apiClient } from './client';
import type { ApiResponse } from '../../types';
import type { ShiftType, ShiftWeather } from '../../types/shiftLog';

/** 화면이 보내는 항목 — 기존 항목은 (code, at) 그대로, 새로 넣은 날씨는 at 없이 */
export interface WeatherKey {
  code: string;
  at?: string | null;
}

const path = (date: string, shift: ShiftType) => `/shift-logs/${date}/${encodeURIComponent(shift)}/weather`;

export const shiftWeatherApi = {
  get: (date: string, shift: ShiftType) =>
    apiClient.get<ApiResponse<ShiftWeather>>(path(date, shift)),

  /** expected 가 서버 값과 다르면 409 */
  put: (date: string, shift: ShiftType, weather: WeatherKey[], expected: WeatherKey[]) =>
    apiClient.put<ApiResponse<ShiftWeather>>(path(date, shift), { weather, expected }),

  /** KST 지금 근무(자정 넘은 야간은 전날 야간)의 날씨 */
  current: () =>
    apiClient.get<ApiResponse<ShiftWeather>>('/shift-logs/current-weather'),
};
