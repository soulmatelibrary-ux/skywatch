// 관제시스템 문서 화면 크기 변형 — 상수 뒤에 h-·px-·text- 를 덧붙이면 CSS 출력 순서 때문에 무시되므로
// 원문 클래스를 바꿔 만든다(바꾼 클래스가 소스에 통째로 남아 Tailwind 가 만든다).
import { TD_BTN, TD_INPUT, TD_PRIMARY } from './TechDocBars';

export const TD_BTN_MD = TD_BTN.replace('h-[32px]', 'h-[30px]');
export const TD_BTN_SM = TD_BTN.replace('h-[32px]', 'h-[28px]').replace('px-3 ', 'px-2.5 ').replace('text-[12.5px]', 'text-[12px]');
export const TD_PRIMARY_MD = TD_PRIMARY.replace('h-[32px]', 'h-[30px]');
export const TD_INPUT_SM = TD_INPUT.replace('h-[32px]', 'h-[28px]').replace('px-2.5 ', 'px-2 ').replace('text-[13px]', 'text-[12px]');
export const TD_INPUT_LG = TD_INPUT.replace('h-[32px]', 'h-[34px]');
