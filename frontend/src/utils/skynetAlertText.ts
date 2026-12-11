// SkyNet 키워드 알림 글자 (작업 040) — 상자·목록 띠 공용
import type { SkynetAlert } from '../types/skynet';

/** 수집이 끝난 시각 HH:MM (이 PC 시각) */
export function alertTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export const kindLabel = (a: Pick<SkynetAlert, 'kind'>) => (a.kind === 'docs' ? '문서' : '게시판');
