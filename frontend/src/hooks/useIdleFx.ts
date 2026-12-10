// 자리 비움 화면 효과 (작업 031) — 메인 창(AppLayout) 전용. 기념일 당일, 이 PC 의 SkyWatch 창 어디에서도 10분 동안 입력이 없으면
// 창 전체에 15초. 입력·새 알림·확인창 등장·숨김·날짜 바뀜·끄기면 바로 사라지고, 끝난 때부터 다시 10분을 잰다.
// 관리 화면 미리 보기는 끄기·움직임 줄이기와 상관없이 나오고 입력으로는 안 꺼진다(Esc·[멈추기]·시간 끝).
import { useCallback, useEffect, useRef, useState } from 'react';
import { shiftWeatherApi } from '../services/api/shiftWeatherApi';
import { useNotifStore } from '../store/notifStore';
import { IDLE_AFTER_MS } from '../utils/fx/fxIdle';
import { claimIdleOwner, onActivity, releaseIdleOwner } from '../utils/fx/idleBus';
import { dayHoliday, idleBlocked, idleHolidayToday, otherFxPlaying } from '../utils/fx/idleGate';
import { onIdlePreviewRequest, setIdlePreviewPlaying } from '../utils/fx/idlePreview';
import { useIdleFxPlayer } from './useIdleFxPlayer';

const WAIT_STEP_MS = 500;   // 상단 바·일지 창 효과가 끝나기를 기다리는 간격 (최대 10초)
const WAIT_MAX = 20;
const WATCH_MS = 500;       // 나오는 중 확인창·숨김·날짜·끄기 살피는 간격

/** 지금 근무 날씨 — 자기 기록 마지막, 없으면 주간에서 이어받은 값(상단 바와 같은 규칙). 못 읽으면 null */
const currentWeather = () => shiftWeatherApi.current()
  .then(r => { const d = r.data.data; return d?.weather.length ? d.weather[d.weather.length - 1].code : d?.inherited?.code ?? null; })
  .catch(() => null);

export function useIdleFx() {
  const last = useRef(0);   // 마지막 입력 시각(이 창·다른 창) — 처음 연 때부터 잰다
  useEffect(() => { last.current = Date.now(); }, []);
  const [cycle, setCycle] = useState(0);   // 끝날 때마다 바뀜 → 10분 시계를 다시 건다
  const onEnd = useCallback(() => { last.current = Date.now(); releaseIdleOwner(); setCycle(c => c + 1); }, []);
  const player = useIdleFxPlayer(onEnd);
  const { run, start, fade, stop } = player;
  const auto = !!run && !run.preview;
  const autoRef = useRef(auto);
  useEffect(() => { autoRef.current = auto; setIdlePreviewPlaying(!!run?.preview); }, [auto, run]);

  // 이 창·다른 창 입력 → 시계 다시, 나오는 중이면 사라짐(미리 보기는 그대로)
  useEffect(() => onActivity(() => { last.current = Date.now(); if (autoRef.current) fade(); }), [fade]);
  // 새 알림(종 숫자 증가) → 바로 멈추고 10분 다시
  useEffect(() => useNotifStore.subscribe((s, prev) => {
    if (s.unreadCount <= prev.unreadCount) return;
    last.current = Date.now();
    if (autoRef.current) fade();
  }), [fade]);
  // 관리 화면 미리 보기 요청
  useEffect(() => onIdlePreviewRequest(r => {
    if (r) start({ preview: true, holiday: dayHoliday(r.code), weather: r.weather }); else stop();
  }), [start, stop]);

  // 10분 시계 — 효과가 없을 때만. 입력은 last 만 바꾸고, 때가 되면 남은 시간을 다시 계산한다
  useEffect(() => {
    if (run) return;
    let timer = 0, alive = true, waits = 0;
    const later = (ms: number) => { timer = window.setTimeout(check, ms); };
    const skip = () => { last.current = Date.now(); later(IDLE_AFTER_MS); };
    function check() {
      const left = last.current + IDLE_AFTER_MS - Date.now();
      if (left > 0) { later(left + 50); return; }
      const holiday = idleHolidayToday();
      if (!holiday || idleBlocked()) { waits = 0; skip(); return; }
      if (otherFxPlaying()) { if (++waits <= WAIT_MAX) later(WAIT_STEP_MS); else { waits = 0; skip(); } return; }
      waits = 0;
      const seen = last.current;
      void currentWeather().then(weather => {
        if (!alive) return;
        if (last.current !== seen) { later(0); return; }   // 날씨를 읽는 사이 입력이 있었음
        if (idleBlocked() || !claimIdleOwner()) { skip(); return; }
        start({ preview: false, holiday, weather });
      });
    }
    later(Math.max(0, last.current + IDLE_AFTER_MS - Date.now()));
    return () => { alive = false; window.clearTimeout(timer); };
  }, [run, cycle, start]);

  // 나오는 중 확인창·공지가 뜨거나, 창이 숨거나, 날짜가 바뀌거나, 끄면 바로 사라짐
  useEffect(() => {
    if (!auto || !run) return;
    const code = run.holiday.code;
    const id = window.setInterval(() => {
      if (idleBlocked() || idleHolidayToday()?.code !== code) fade();
    }, WATCH_MS);
    return () => window.clearInterval(id);
  }, [auto, run, fade]);

  return player;
}
