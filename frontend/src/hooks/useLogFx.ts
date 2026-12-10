// 일지 창 날씨·기념일 효과 (작업 023) — 업무일지 보기 창(메인 LogDetailModal·새 창 view-popup 공용 LogDetailHeader).
// 그 일지 날짜 당일 기념일 + 그 근무 날씨(없으면 야간 이어받은 날씨)를 머리 막대 안에서 4초 한 번.
// 같은 일지는 이 창에서 한 번만(sessionStorage), 끄기·움직임 줄이기·숨은 창·상단 바 재생 중이면 자동 재생 없음.
// 아이콘을 누르면 끄기와 상관없이 이 창에서 한 번(상단 바와 같은 규칙).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LogDetail } from '../types/log';
import { HOLIDAY_LABEL, holidayAt } from '../utils/holidays';
import { BarFx, anyFxPlaying, buildLogScene } from '../utils/fx/fxEngine';
import {
  FX_OFF_KEY, LOG_FX_OFF_KEY, isFxOff, isLogFxOff, logFxSeen, markLogFxSeen, prefersReducedMotion,
} from '../utils/fx/fxPrefs';

const AUTO_DELAY_MS = 250;   // 창 배치가 자리 잡은 뒤
const LOG_ALPHA = 0.75;      // 상단 바보다 옅게
const isOff = () => isFxOff() || isLogFxOff();

export function useLogFx(detail: LogDetail) {
  const [playing, setPlaying] = useState(false);
  const [off, setOff] = useState(isOff);
  const fx = useRef<BarFx | null>(null);
  const progress = useRef<HTMLElement | null>(null);
  const shownId = useRef<number | null>(null);

  const code = holidayAt(detail.date);
  const holiday = useMemo(() => (code ? { code, label: HOLIDAY_LABEL[code] } : null), [code]);
  const weather = useMemo(() => detail.weather ?? [], [detail.weather]);
  const inherited = weather.length ? null : detail.inherited ?? null;
  const weatherCode = weather.length ? weather[weather.length - 1].code : inherited?.code ?? null;
  const layers = useMemo(() => buildLogScene(detail.date, weatherCode), [detail.date, weatherCode]);

  /** 실제로 재생했으면 true */
  const start = useCallback(() => {
    if (!fx.current) return false;
    fx.current.progressEl = progress.current;
    return fx.current.play(layers, { alphaMul: LOG_ALPHA });
  }, [layers]);

  const bindCanvas = useCallback((el: HTMLCanvasElement | null) => {
    fx.current?.stop();
    fx.current = el ? new BarFx(el, setPlaying, 'log') : null;
  }, []);
  const bindProgress = useCallback((el: HTMLElement | null) => {
    progress.current = el;
    if (fx.current) fx.current.progressEl = el;
  }, []);

  // 일지를 처음 그릴 때 한 번. 같은 일지가 다시 그려지면(카드·댓글·읽음·전체수정 뒤) 재생 안 함, 다른 일지면 그 일지로
  useEffect(() => {
    const id = detail.id;
    if (shownId.current !== id) { fx.current?.stop(); shownId.current = id; }
    if (!layers.length || logFxSeen(id)) return;
    const timer = window.setTimeout(() => {
      // 끄기·움직임 줄이기·숨은 창·상단 바·자리 비움 화면 재생 중: 건너뛰고 기억(나중에 다시 그려질 때 갑자기 움직이지 않게).
      // 다른 일지 창(안쪽 일지 창 등)의 효과는 세지 않는다 — 그 창도 제 일지로 한 번 나오게
      if (isOff() || prefersReducedMotion() || document.hidden || anyFxPlaying('bar') || anyFxPlaying('idle')) { markLogFxSeen(id); return; }
      if (start()) markLogFxSeen(id);   // 캔버스가 아직 없어 못 했으면 기억하지 않음
    }, AUTO_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [detail.id, layers, start]);

  // 관리 화면·다른 창에서 끄면 바로 멈추고 아이콘을 흐리게
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== FX_OFF_KEY && e.key !== LOG_FX_OFF_KEY) return;
      const now = isOff();
      setOff(now);
      if (now) fx.current?.stop();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const replay = useCallback(() => { if (fx.current?.playing) fx.current.stop(); else start(); }, [start]);

  return {
    bindCanvas, bindProgress, playing, off, replay,
    holiday, weather, inherited, weatherCode, canPlay: layers.length > 0,
  };
}

export type LogFxState = ReturnType<typeof useLogFx>;
