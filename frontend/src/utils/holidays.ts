// 상단 바 기념일 효과 (작업 018) — 양력 고정일 + 음력 명절 날짜표(2026~2035, 한국 음력 기준).
// 기념일은 전날부터 예고한다(성탄절만 10일 전부터 "성탄절 D-n"). 날짜는 KST 'YYYY-MM-DD'.
// 예고 일수는 관리 → 상단 바 효과에서 기념일마다 바꾼다(작업 022, 서버 bar_fx_settings_service 와 같은 코드·기본값).
import { addDays } from './shiftText';

export type HolidayCode =
  | 'newyear' | 'seollal' | 'samil' | 'children' | 'buddha' | 'memorial'
  | 'liberation' | 'gaecheon' | 'hangul' | 'chuseok' | 'christmas';

export const HOLIDAY_LABEL: Record<HolidayCode, string> = {
  newyear: '신정', seollal: '설날', samil: '삼일절', children: '어린이날', buddha: '부처님오신날',
  memorial: '현충일', liberation: '광복절', gaecheon: '개천절', hangul: '한글날', chuseok: '추석', christmas: '성탄절',
};

const FIXED: Record<string, HolidayCode> = {
  '01-01': 'newyear', '03-01': 'samil', '05-05': 'children', '06-06': 'memorial',
  '08-15': 'liberation', '10-03': 'gaecheon', '10-09': 'hangul', '12-25': 'christmas',
};

/** 연도별 [설날, 부처님오신날, 추석] (월-일). 명절은 당일만(연휴 앞뒤·대체공휴일 효과 없음) */
const LUNAR: Record<number, [string, string, string]> = {
  2026: ['02-17', '05-24', '09-25'],
  2027: ['02-07', '05-13', '09-15'],
  2028: ['01-26', '05-02', '10-03'],
  2029: ['02-13', '05-20', '09-22'],
  2030: ['02-03', '05-09', '09-12'],
  2031: ['01-23', '05-28', '10-01'],
  2032: ['02-11', '05-16', '09-19'],
  2033: ['01-31', '05-06', '09-08'],
  2034: ['02-19', '05-25', '09-27'],
  2035: ['02-08', '05-15', '09-16'],
};

/** 설정 화면 표 순서(달력 순) */
export const HOLIDAY_CODES: HolidayCode[] = [
  'newyear', 'seollal', 'samil', 'children', 'buddha', 'memorial',
  'liberation', 'chuseok', 'gaecheon', 'hangul', 'christmas',
];

export const HOLIDAY_DATE_TEXT: Record<HolidayCode, string> = {
  newyear: '1월 1일', seollal: '음력 1월 1일', samil: '3월 1일', children: '5월 5일', buddha: '음력 4월 8일',
  memorial: '6월 6일', liberation: '8월 15일', chuseok: '음력 8월 15일', gaecheon: '10월 3일', hangul: '10월 9일',
  christmas: '12월 25일',
};

/** 기념일마다 며칠 전부터 예고할지(0 = 당일만) */
export type LeadDays = Record<HolidayCode, number>;
export const LEAD_MIN = 0;
export const LEAD_MAX = 30;
/** 기본 예고 기간: 성탄절 10일, 나머지 1일(전날) */
export const DEFAULT_LEAD: LeadDays = {
  newyear: 1, seollal: 1, samil: 1, children: 1, buddha: 1, memorial: 1,
  liberation: 1, chuseok: 1, gaecheon: 1, hangul: 1, christmas: 10,
};

const leadOf = (code: HolidayCode, lead?: Partial<LeadDays>) => lead?.[code] ?? DEFAULT_LEAD[code];

/** 예고 말풍선 문구 규칙: 예고 일수가 1 이면 "내일은 광복절", 2 이상이면 "성탄절 D-7" */
export function preText(label: string, n: number, lead: number): string {
  return lead > 1 ? `${label} D-${n}` : `내일은 ${label}`;
}

/** 그날의 기념일 (음력 명절을 먼저 본다 — 2028 추석·개천절처럼 겹치면 명절) */
export function holidayAt(day: string): HolidayCode | null {
  const md = day.slice(5);
  const lunar = LUNAR[Number(day.slice(0, 4))];
  if (lunar) {
    const i = lunar.indexOf(md);
    if (i >= 0) return (['seollal', 'buddha', 'chuseok'] as const)[i];
  }
  return FIXED[md] ?? null;
}

export interface HolidayState {
  code: HolidayCode;
  label: string;
  /** day = 당일(전체 효과), pre = 예고(짧고 약한 효과) */
  phase: 'day' | 'pre';
  daysLeft: number;
  /** 예고 말풍선 문구 ("내일은 광복절", "성탄절 D-7") — 당일은 기념일 이름 */
  text: string;
}

/** 오늘(KST) 보여 줄 기념일 — 당일이 먼저, 없으면 예고 기간 안의 가장 가까운 기념일. leadDays 가 없으면 기본값 */
export function holidayOn(today: string, leadDays?: Partial<LeadDays>): HolidayState | null {
  const maxLead = Math.max(...HOLIDAY_CODES.map(c => leadOf(c, leadDays)));
  for (let n = 0; n <= maxLead; n += 1) {
    const code = holidayAt(addDays(today, n));
    const lead = code ? leadOf(code, leadDays) : 0;
    if (!code || n > lead) continue;
    const label = HOLIDAY_LABEL[code];
    const text = n === 0 ? label : preText(label, n, lead);
    return { code, label, phase: n === 0 ? 'day' : 'pre', daysLeft: n, text };
  }
  return null;
}
