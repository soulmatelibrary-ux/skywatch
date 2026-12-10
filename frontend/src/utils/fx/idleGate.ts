// 자리 비움 화면 효과 (작업 031) — 시작·멈춤 조건. 오늘(KST) 기념일 당일(현충일 제외)만, 끄기·움직임 줄이기·숨은 창·열린 확인창이면 안 나옴.
import { HOLIDAY_LABEL, holidayAt, type HolidayCode, type HolidayState } from '../holidays';
import { kstToday } from '../shiftText';
import { anyFxPlaying } from './fxEngine';
import { isIdleFxOff, prefersReducedMotion } from './fxPrefs';

/** 열린 확인창·대화상자·공지 팝업(막 있는 창) — 자리 비움 층 자신은 data-idle-fx 로 뺀다 */
const DIALOG_SEL = '[role="dialog"],[aria-modal="true"],.fixed.inset-0:not([data-idle-fx])';
export const dialogOpen = () => !!document.querySelector(DIALOG_SEL);

/** 그 기념일의 당일 상태 (효과 장면용) */
export function dayHoliday(code: HolidayCode): HolidayState {
  const label = HOLIDAY_LABEL[code];
  return { code, label, phase: 'day', daysLeft: 0, text: label };
}

/** 오늘이 자리 비움 화면 효과가 나오는 날이면 그 기념일, 아니면 null (평일·현충일) */
export function idleHolidayToday(): HolidayState | null {
  const code = holidayAt(kstToday());
  return code && code !== 'memorial' ? dayHoliday(code) : null;
}

/** 자동 재생을 하지 않을 때 — 끄기·움직임 줄이기·숨은 창·열린 확인창 */
export const idleBlocked = () => isIdleFxOff() || prefersReducedMotion() || document.hidden || dialogOpen();

/** 이 창에서 상단 바·일지 창 효과가 움직이는 중 (겹쳐 틀지 않는다) */
export const otherFxPlaying = () => anyFxPlaying('bar') || anyFxPlaying('log');
