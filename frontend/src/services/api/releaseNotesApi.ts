// 변경 내역(패치 공지) API (작업 020) — 로그인한 누구나 읽기만
import { apiClient } from './client';
import type { ReleaseNote, ReleaseNoteSummary } from '../../types/releaseNote';

export const releaseNotesApi = {
  /** 날짜 내림차순 [{date, title}] */
  list: () => apiClient.get<ReleaseNoteSummary[]>('/release-notes'),

  /** 그날 공지 본문 — 없으면 404 */
  get: (date: string) => apiClient.get<ReleaseNote>(`/release-notes/${encodeURIComponent(date)}`),
};
