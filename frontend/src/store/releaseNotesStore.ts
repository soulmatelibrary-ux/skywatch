// 변경 내역 창 열림 상태 (작업 020) — 상단 바 버튼과 앱 틀의 창이 같이 쓴다
import { create } from 'zustand';

interface ReleaseNotesState {
  isOpen: boolean;
  /** 보여 줄 공지 날짜. null 이면 가장 최근 공지 */
  date: string | null;
  show: (date?: string | null) => void;
  hide: () => void;
}

export const useReleaseNotesStore = create<ReleaseNotesState>((set) => ({
  isOpen: false,
  date: null,
  show: (date = null) => set({ isOpen: true, date }),
  hide: () => set({ isOpen: false, date: null }),
}));
