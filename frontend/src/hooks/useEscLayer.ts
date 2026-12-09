// 겹쳐 뜨는 창(일지 보기·작성 창, 카드 미리보기·링크 체인·참고 일지 등)의 Esc 처리 (작업 022·023).
// Esc 1번 = 맨 위 창 하나: 가장 나중에 열린(받을 수 있는) 창만 Esc 를 받아 닫고 preventDefault 한다.
// window 캡처 단계라 document 에 단 기존 Esc 처리보다 먼저 돈다(그쪽은 defaultPrevented 를 보고 건너뛴다).
// - onEsc 가 false 를 돌려주면 그 창은 이번 Esc 를 넘긴다(preventDefault 안 함) — 안쪽 확인창이 직접 받게 할 때.
// - scope 를 주면 그 창 안에 포커스가 있거나 마지막으로 누른 곳이 그 창일 때만 받는다(막 없는 떠 있는 창).
import { useEffect, useRef, type RefObject } from 'react';

interface Layer { id: symbol; accepts: () => boolean }
const stack: Layer[] = [];

let lastDown: EventTarget | null = null;
if (typeof window !== 'undefined') window.addEventListener('pointerdown', e => { lastDown = e.target; }, true);

const inside = (el: HTMLElement | null) => !!el
  && ((document.activeElement instanceof Node && el.contains(document.activeElement))
    || (lastDown instanceof Node && el.contains(lastDown)));

export function useEscLayer(onEsc: () => boolean | void, enabled = true, scope?: RefObject<HTMLElement | null>): void {
  const ref = useRef(onEsc);
  useEffect(() => { ref.current = onEsc; });

  useEffect(() => {
    if (!enabled) return;
    const id = Symbol('esc-layer');
    stack.push({ id, accepts: () => !scope || inside(scope.current) });
    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing) return;
      let top: Layer | undefined;
      for (let i = stack.length - 1; i >= 0 && !top; i -= 1) if (stack[i].accepts()) top = stack[i];
      if (top?.id !== id) return;
      if (ref.current() === false) return;
      e.preventDefault();
    };
    window.addEventListener('keydown', handler, true);
    return () => {
      window.removeEventListener('keydown', handler, true);
      const i = stack.findIndex(l => l.id === id);
      if (i >= 0) stack.splice(i, 1);
    };
  }, [enabled, scope]);
}
