import { useCallback, useEffect, useRef, useState } from 'react';

export interface UndoNotice { id: number; message: string; undo?: () => void }

const SHOW_MS = 6000;

/** 확인창 대신 되돌리기 알림 (작업 024, 결정 7) — 6초 동안 "[되돌리기]". 새 알림이 오면 바꿔 단다.
 *  마우스를 올리거나 포커스가 있는 동안은 시간이 멈춘다(pause/resume, 리뷰 F12). */
export function useUndoNotice() {
  const [notice, setNotice] = useState<UndoNotice | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const start = useCallback(() => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setNotice(null), SHOW_MS); }, []);
  const clear = useCallback(() => { window.clearTimeout(timer.current); setNotice(null); }, []);
  const show = useCallback((message: string, undo?: () => void) => {
    setNotice({ id: Date.now(), message, undo });
    start();
  }, [start]);
  const pause = useCallback(() => window.clearTimeout(timer.current), []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return { notice, show, clear, pause, resume: start };
}

export type UndoNoticeApi = ReturnType<typeof useUndoNotice>;
