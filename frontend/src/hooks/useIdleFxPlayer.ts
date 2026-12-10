// 자리 비움 화면 효과 (작업 031) — 두 캔버스(하늘 띠·창 전체) 재생. 효과가 있을 때만 층이 붙고(run), 끝나면 엔진을 멈추고 층을 뗀다.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { HolidayState } from '../utils/holidays';
import { BarFx } from '../utils/fx/fxEngine';
import { IDLE_ALPHA, IDLE_DPR_MAX, buildIdleScene, type IdleScene } from '../utils/fx/fxIdle';

export interface IdleRun { preview: boolean; holiday: HolidayState; weather: string | null }

const FADE_MS = 250;   // 입력으로 사라질 때 (층 duration-[250ms] 와 같음)
const OPTS = { alphaMul: IDLE_ALPHA, dprMax: IDLE_DPR_MAX, noWash: true };

/** onEnd: 끝났을 때(시간 끝·사라짐·멈춤·캔버스 못 만듦) 한 번 */
export function useIdleFxPlayer(onEnd: () => void) {
  const [run, setRun] = useState<IdleRun | null>(null);
  const [fading, setFading] = useState(false);
  const band = useRef<BarFx | null>(null);
  const field = useRef<BarFx | null>(null);
  const progress = useRef<HTMLElement | null>(null);
  const active = useRef(false);
  const scene = useRef<IdleScene | null>(null);
  const fadeTimer = useRef(0);
  const endRef = useRef(onEnd);
  useEffect(() => { endRef.current = onEnd; });

  const finish = useCallback(() => {
    window.clearTimeout(fadeTimer.current); fadeTimer.current = 0;
    if (!active.current) return;
    active.current = false; scene.current = null;
    band.current?.stop(); field.current?.stop();
    setRun(null); setFading(false);
    endRef.current();
  }, []);

  /** 두 캔버스가 모두 멈추면 끝 */
  const onChange = useCallback((on: boolean) => {
    if (!on && !band.current?.playing && !field.current?.playing) finish();
  }, [finish]);
  const playSlot = useCallback((fx: BarFx, isBand: boolean) => {
    const s = scene.current;
    if (!s) return false;
    if (isBand) fx.progressEl = progress.current;
    return isBand ? fx.play(s.band, { ...OPTS, zoom: s.zoom }) : fx.play(s.field, OPTS);
  }, []);
  // 개발 서버(StrictMode)는 새로 붙은 캔버스의 ref 를 뗐다 다시 붙인다 — 뗀 엔진의 멈춤은 끝으로 치지 않고,
  // 다시 붙으면 재생 중이던 장면을 새 엔진으로 이어서 튼다
  const attach = useCallback((el: HTMLCanvasElement | null, isBand: boolean) => {
    const slot = isBand ? band : field;
    const old = slot.current;
    slot.current = null;
    old?.stop();
    if (!el) return;
    const fx: BarFx = new BarFx(el, on => { if (slot.current === fx) onChange(on); }, 'idle');
    slot.current = fx;
    if (active.current) playSlot(fx, isBand);
  }, [onChange, playSlot]);
  const bindBand = useCallback((el: HTMLCanvasElement | null) => attach(el, true), [attach]);
  const bindField = useCallback((el: HTMLCanvasElement | null) => attach(el, false), [attach]);
  const bindProgress = useCallback((el: HTMLElement | null) => { progress.current = el; }, []);

  // 층이 붙은 뒤(캔버스 준비) 재생. 둘 다 못 그리면 조용히 끝
  useEffect(() => {
    if (!run) return;
    scene.current = buildIdleScene(run.holiday, run.weather, window.innerWidth, window.innerHeight);
    const a = band.current ? playSlot(band.current, true) : false;
    const b = field.current ? playSlot(field.current, false) : false;
    if (!a && !b) finish();
  }, [run, finish, playSlot]);

  useEffect(() => () => { window.clearTimeout(fadeTimer.current); active.current = false; }, []);

  const start = useCallback((r: IdleRun) => {
    window.clearTimeout(fadeTimer.current); fadeTimer.current = 0;
    active.current = true; scene.current = null;   // 장면은 층이 붙은 뒤 effect 에서 새로 만든다
    setFading(false); setRun(r);
  }, []);

  /** 입력으로 사라짐 — 0.25초 흐려진 뒤 끝 */
  const fade = useCallback(() => {
    if (!active.current || fadeTimer.current) return;
    setFading(true);
    fadeTimer.current = window.setTimeout(finish, FADE_MS);
  }, [finish]);

  return { run, fading, start, fade, stop: finish, bindBand, bindField, bindProgress };
}

export type IdleFxPlayer = ReturnType<typeof useIdleFxPlayer>;
