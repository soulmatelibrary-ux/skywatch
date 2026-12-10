// 관리 → 상단 바 효과 "효과 안내·미리 보기" 문장 (작업 031) — 언제·어디서·몇 초. 숫자는 실제 설정값.
import { HOLIDAY_CODES, HOLIDAY_DATE_TEXT, HOLIDAY_LABEL, holidayAt, preText, type HolidayCode } from '../holidays';
import { addDays } from '../shiftText';
import { weatherLabel } from '../weatherCodes';

const LUNAR_LAST_YEAR = 2035;   // holidays.ts 음력 날짜표 끝 — 그 뒤 날짜는 모른다
const WEEK = '일월화수목금토';

export const GROUP_TEXT = {
  day: '그날 이 PC에서 메인 창을 처음 열 때 상단 바 안에서 9초 동안 한 번 움직입니다. 아이콘을 누르면 다시 볼 수 있습니다. 그날은 메인 창을 10분 동안 쓰지 않으면 자리 비움 화면에도 나옵니다.',
  pre: '기념일 며칠 전부터 그날 처음 연 창에서 상단 바에 짧게 나옵니다. 며칠 전부터인지는 위 표에 저장한 값입니다.',
  weather: '근무일지에 지금 근무 날씨를 넣으면 상단 바에서 9초 동안 한 번 움직입니다. 야간에 날씨를 안 넣으면 주간 마지막 날씨를 이어받아 보여 줍니다.',
  combo: '기념일과 날씨가 겹치면 둘이 함께, 조금씩 작게 나옵니다.',
  log: '업무일지 보기 창을 열 때 그 일지 날짜의 기념일·그 근무 날씨가 머리 줄에서 4초쯤 한 번 움직입니다.',
  idle: '기념일 당일에만 나옵니다. 메인 창에서 마우스·키보드·스크롤을 10분 동안 쓰지 않으면 창 전체에 15초 동안 나옵니다. 손을 대면 바로 사라지고, 다시 10분 동안 쓰지 않으면 또 나옵니다. 평일과 예고 기간, 현충일에는 나오지 않습니다. 입력하던 내용은 그대로 남습니다.',
};
export const DAY_ROW_TEXT = '상단 바 9초, 자리 비움 화면 15초';
export const MEMORIAL_TEXT = '추모일이라 상단 바·일지 창·자리 비움 화면 모두 움직이지 않습니다. 아이콘만 보입니다.';
export const MEMORIAL_NOTE = '추모일이라 움직이지 않습니다(아이콘만)';

/** "9월 25일(금)" */
export const mdText = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8, 10))}일(${WEEK[new Date(`${d}T00:00:00Z`).getUTCDay()]})`;

/** 오늘부터 1년 안에 처음 오는 기념일 날짜 (음력 날짜표 밖은 없음) */
export function upcomingDays(today: string): Partial<Record<HolidayCode, string>> {
  const out: Partial<Record<HolidayCode, string>> = {};
  for (let n = 0; n <= 370; n += 1) {
    const d = addDays(today, n), code = holidayAt(d);
    if (code && !out[code] && Number(d.slice(0, 4)) <= LUNAR_LAST_YEAR) out[code] = d;
  }
  return out;
}

/** 기념일 줄 날짜: "오늘" / "올해 9월 25일(금)" / "내년 2월 7일(일)" / 날짜표 밖이면 "음력 8월 15일" */
export function whenText(code: HolidayCode, d: string | undefined, today: string): string {
  if (!d) return HOLIDAY_DATE_TEXT[code];
  if (d === today) return '오늘';
  return `${d.slice(0, 4) === today.slice(0, 4) ? '올해' : '내년'} ${mdText(d)}`;
}

/** 일반 예고 줄에 보일 기념일 — 내일 이후 처음 오는 성탄절·현충일 외 기념일 */
export function nextGeneral(days: Partial<Record<HolidayCode, string>>, today: string): HolidayCode {
  const list = HOLIDAY_CODES.filter(c => c !== 'christmas' && c !== 'memorial' && (days[c] ?? '') > today);
  return list.sort((a, b) => (days[a] ?? '').localeCompare(days[b] ?? ''))[0] ?? 'newyear';
}

/** 예고 줄 2줄째. n = 저장된 예고 일수 */
export function preRowText(code: HolidayCode, n: number): string {
  const label = HOLIDAY_LABEL[code];
  if (code === 'christmas') {
    return n >= 1 ? `성탄절 ${n}일 전부터 썰매가 7초 동안 건너갑니다. 문구는 "${preText(label, n, n)}"입니다.` : '미리 알리지 않습니다.';
  }
  return n >= 1
    ? `${label} ${n}일 전부터 그날 처음 연 창에서 상단 바에 5초 동안 약하게 나옵니다. 문구는 "${preText(label, n, n)}"입니다.`
    : `${label}은 미리 알리지 않습니다(예고 0일).`;
}

export const weatherRowText = (code: string) => `근무일지에 "${weatherLabel(code)}"를 넣을 때, 상단 바 9초`;

/** "성탄절 + 눈" / 날씨 없음이면 "성탄절만" */
export const comboName = (code: HolidayCode, wx: string | null) => (wx ? `${HOLIDAY_LABEL[code]} + ${weatherLabel(wx)}` : `${HOLIDAY_LABEL[code]}만`);

/** 칸 머리 띠: 오늘이 기념일이면 그 안내, 아니면 다음 자리 비움 화면 효과 날. 날짜표 밖이면 null */
export function nextIdleText(days: Partial<Record<HolidayCode, string>>, today: string, off: boolean, reduced: boolean): string | null {
  const codes = HOLIDAY_CODES.filter(c => c !== 'memorial' && days[c]);
  const first = codes.sort((a, b) => (days[a] ?? '').localeCompare(days[b] ?? ''))[0];
  if (!first) return null;
  const d = days[first] ?? '';
  const head = d === today
    ? `오늘은 ${HOLIDAY_LABEL[first]}입니다. 메인 창을 10분 동안 쓰지 않으면 자리 비움 화면 효과가 나옵니다.`
    : `다음 자리 비움 화면 효과: ${d.slice(0, 4)}년 ${mdText(d)} ${HOLIDAY_LABEL[first]}`;
  return head + (off ? ' 이 PC에서는 꺼 두었습니다.' : '') + (reduced ? ' 이 PC는 움직임 줄이기 설정이라 저절로 나오지 않습니다.' : '');
}
