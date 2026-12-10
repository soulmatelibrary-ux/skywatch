// 자리 비움 화면 효과 (작업 031) — 모든 SkyWatch 창(메인·보기·작성 팝업)의 입력을 듣고 idleBus 로 알린다.
// 듣기만 한다: capture·passive, preventDefault·stopPropagation 없음 → 첫 입력도 그대로 화면에 들어간다.
import { useEffect } from 'react';
import { noteActivity } from '../utils/fx/idleBus';

const EVENTS = ['pointerdown', 'wheel', 'scroll', 'keydown', 'touchstart'] as const;

export function useActivityReport(): void {
  useEffect(() => {
    let x = NaN, y = NaN;
    // 화면이 바뀌어 브라우저가 만든 제자리 mousemove 는 세지 않는다(효과가 뜨자마자 꺼지지 않게)
    const onMove = (e: MouseEvent) => {
      if (!e.isTrusted || (e.clientX === x && e.clientY === y)) return;
      x = e.clientX; y = e.clientY;
      noteActivity();
    };
    const onInput = (e: Event) => { if (e.isTrusted) noteActivity(); };
    const onShow = () => { if (!document.hidden) noteActivity(); };   // 창을 다시 띄움 = 손을 댐
    const opt = { capture: true, passive: true } as const;
    window.addEventListener('mousemove', onMove, opt);
    EVENTS.forEach(t => window.addEventListener(t, onInput, opt));
    document.addEventListener('visibilitychange', onShow);
    return () => {
      window.removeEventListener('mousemove', onMove, opt);
      EVENTS.forEach(t => window.removeEventListener(t, onInput, opt));
      document.removeEventListener('visibilitychange', onShow);
    };
  }, []);
}
