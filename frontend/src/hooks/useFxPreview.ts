// 관리 → 상단 바 효과 미리 보기 (작업 031) — 한 번에 한 줄, 누른 줄 아래 띠에서 재생. 'preview' 태그라 상단 바·일지 창 자동 재생 판정과
// 하루 한 번 기록(markPlayed·markLogFxSeen)에 걸리지 않고, 끄기·움직임 줄이기와 상관없이 나온다. 자리 비움 화면은 메인 틀의 층에 요청.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { BarFx, type FxLayer, type PlayOpts } from '../utils/fx/fxEngine';
import {
  idlePreviewPlaying, requestIdlePreview, subscribeIdlePreview, type IdlePreviewReq,
} from '../utils/fx/idlePreview';

interface Req { scene: FxLayer[]; opts?: PlayOpts }

export function useFxPreview() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const fx = useRef<BarFx | null>(null);
  const pending = useRef<Req | null>(null);
  const idlePlaying = useSyncExternalStore(subscribeIdlePreview, idlePreviewPlaying);

  const last = useRef<Req | null>(null);
  const play = useCallback((r: Req) => {
    last.current = r;
    if (fx.current) setFailed(!fx.current.play(r.scene, r.opts));
  }, []);

  /** 띠가 새로 붙으면(다른 줄을 누름) 기다리던 장면을 바로 재생. 개발 서버(StrictMode)가 ref 를 뗐다 다시 붙이면
   *  뗀 엔진의 멈춤은 무시하고 재생 중이던 장면을 새 엔진으로 이어서 튼다 */
  const bindCanvas = useCallback((el: HTMLCanvasElement | null) => {
    const old = fx.current;
    const resume = old?.playing ? last.current : null;
    fx.current = null;
    old?.stop();
    if (!el) { pending.current = pending.current ?? resume; return; }
    const inst: BarFx = new BarFx(el, on => { if (fx.current === inst) setPlaying(on); }, 'preview');
    fx.current = inst;
    if (pending.current) { play(pending.current); pending.current = null; }
  }, [play]);
  const bindProgress = useCallback((el: HTMLElement | null) => {
    if (fx.current) fx.current.progressEl = el;
  }, []);

  /** 줄의 [미리 보기]/[멈추기] — 다른 줄을 누르면 이전 띠는 멈추고 닫힌다 */
  const toggle = useCallback((id: string, scene: FxLayer[], opts?: PlayOpts) => {
    if (idlePreviewPlaying()) requestIdlePreview(null);
    if (id === activeId && fx.current) {
      if (fx.current.playing) fx.current.stop(); else play({ scene, opts });
      return;
    }
    fx.current?.stop();
    pending.current = { scene, opts };
    setFailed(false);
    setActiveId(id);
  }, [activeId, play]);

  /** 자리 비움 화면 [창 전체로 미리 보기]/[멈추기] */
  const toggleIdle = useCallback((req: IdlePreviewReq) => {
    if (idlePreviewPlaying()) { requestIdlePreview(null); return; }
    fx.current?.stop();
    requestIdlePreview(req);
  }, []);

  /** 미리 볼 조합을 바꾸면 그 조합으로 재생 중인 미리 보기를 멈춘다 */
  const stopFor = useCallback((ids: string[]) => {
    if (activeId && ids.includes(activeId)) fx.current?.stop();
    if (idlePreviewPlaying()) requestIdlePreview(null);
  }, [activeId]);

  // 관리 화면을 떠나면 창 전체 미리 보기도 끝
  useEffect(() => () => { if (idlePreviewPlaying()) requestIdlePreview(null); }, []);

  const isPlaying = (id: string) => activeId === id && playing;
  return { activeId, failed, idlePlaying, isPlaying, toggle, toggleIdle, stopFor, bindCanvas, bindProgress };
}

export type FxPreview = ReturnType<typeof useFxPreview>;
