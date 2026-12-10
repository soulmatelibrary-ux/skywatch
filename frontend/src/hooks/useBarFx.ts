// 상단 바 날씨·기념일 효과 (작업 018) — 메인 창 상단 바(classic TopBar · v2 TopBarV2)에서만 쓴다.
// 자동 재생은 PC당 하루 한 번(sw-fx-played-day), 끄기(sw-fx-off)는 열린 모든 창에 함께(storage 이벤트),
// 움직임 줄이기 설정이면 정지로 시작. 아이콘을 누르면 끄기·움직임 줄이기와 상관없이 이 창에서 한 번 재생.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { holidayOn } from '../utils/holidays';
import { BarFx, anyFxPlaying, buildScene, type FxLayer } from '../utils/fx/fxEngine';
import { FX_OFF_KEY, isFxOff, markPlayed, playedOn, prefersReducedMotion, setFxOff } from '../utils/fx/fxPrefs';
import { kstToday } from '../utils/shiftText';
import { useCurrentWeather } from './useCurrentWeather';
import { useBarFxLead } from './useBarFxLead';

export function useBarFx() {
  const [playing, setPlaying] = useState(false);
  const [off, setOff] = useState(isFxOff);
  const fx = useRef<BarFx | null>(null);
  const progress = useRef<HTMLElement | null>(null);
  const scene = useRef<FxLayer[]>([]);
  const tried = useRef(false);

  /** 실제로 재생했으면 true */
  const start = useCallback((layers: FxLayer[] = scene.current) => {
    if (!fx.current) return false;
    fx.current.progressEl = progress.current;
    return fx.current.play(layers);
  }, []);

  const { lead, ready: leadReady } = useBarFxLead();   // 기념일 예고 일수 (관리 → 상단 바 효과, 작업 022)
  const leadRef = useRef(lead);
  useEffect(() => { leadRef.current = lead; }, [lead]);

  // 이 창이나 다른 창(업무일지 작성 새 창 등)에서 지금 근무 날씨를 새로 넣으면 한 번 보여 준다
  // (메인 창이 여럿이면 한 창만 — useCurrentWeather 가 고른다. 지난 근무 날씨면 아이콘만 바뀜)
  // 같은 창에서 일지 창·자리 비움 화면 효과가 움직이는 중이면 끝날 때까지 미룬다 (작업 023·031, 0.5초마다 최대 6초)
  const later = useRef(0);
  const onSaved = useCallback((code: string) => {
    if (isFxOff() || prefersReducedMotion()) return;
    const scene = buildScene(holidayOn(kstToday(), leadRef.current), code);
    window.clearTimeout(later.current);
    const go = (n: number) => {
      if ((anyFxPlaying('log') || anyFxPlaying('idle')) && n < 12) later.current = window.setTimeout(() => go(n + 1), 500);
      else start(scene);
    };
    go(0);
  }, [start]);
  const { data, loaded } = useCurrentWeather(onSaved);

  const today = kstToday();   // 다시 읽을 때마다(포커스·5분) 다시 그려지며 날짜가 바뀌었는지 본다
  const holiday = useMemo(() => holidayOn(today, lead), [today, lead]);
  const weather = useMemo(() => data?.weather ?? [], [data]);
  // 지금 근무(야간)에 자기 날씨가 없으면 주간에서 이어받은 날씨로 아이콘·효과 (작업 023)
  const inherited = weather.length ? null : data?.inherited ?? null;
  const weatherCode = weather.length ? weather[weather.length - 1].code : inherited?.code ?? null;
  const layers = useMemo(() => buildScene(holiday, weatherCode), [holiday, weatherCode]);
  useEffect(() => { scene.current = layers; }, [layers]);

  const bindCanvas = useCallback((el: HTMLCanvasElement | null) => {
    fx.current?.stop();
    fx.current = el ? new BarFx(el, setPlaying) : null;
  }, []);
  const bindProgress = useCallback((el: HTMLElement | null) => {
    progress.current = el;
    if (fx.current) fx.current.progressEl = el;
  }, []);

  // 그날 처음 연 창만 자동 재생. 그릴 층이 아직 없거나(날씨 미입력) 재생하지 못했으면 다음 기회에 다시 본다. wait = 일지 창 효과를 기다린 횟수
  const [wait, setWait] = useState(0);
  useEffect(() => {
    if (!loaded || !leadReady || tried.current || !layers.length) return;
    if (isFxOff() || prefersReducedMotion() || playedOn(today)) { tried.current = true; return; }
    if ((anyFxPlaying('log') || anyFxPlaying('idle')) && wait < 12) {   // 일지 창·자리 비움 화면이 움직이는 중이면 미룸
      const t = window.setTimeout(() => setWait(w => w + 1), 500);
      return () => window.clearTimeout(t);
    }
    if (fx.current?.playing || start(layers)) { tried.current = true; markPlayed(today); }
  }, [loaded, leadReady, layers, today, start, wait]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== FX_OFF_KEY) return;
      const now = isFxOff();
      setOff(now);
      if (now) fx.current?.stop();
    };
    window.addEventListener('storage', onStorage);
    return () => { window.removeEventListener('storage', onStorage); window.clearTimeout(later.current); fx.current?.stop(); };
  }, []);

  const replay = useCallback(() => { if (fx.current?.playing) fx.current.stop(); else start(); }, [start]);
  const toggleOff = useCallback(() => setFxOff(!isFxOff()), []);   // 같은 창 storage 이벤트로 위 처리기·관리 화면이 받는다

  return {
    bindCanvas, bindProgress, playing, off, replay, toggleOff,
    holiday, weather, inherited, weatherCode, current: data, loaded, canPlay: layers.length > 0,
  };
}

export type BarFxState = ReturnType<typeof useBarFx>;
