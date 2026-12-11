// SkyNet 키워드 알림 상자 발 — 이 PC 의 Windows 알림 상태 (작업 040). 허용·켜짐이면 숨긴다.
// [닫기]는 이 상자 동안만 숨기고(다음 상자에 또 나옴), 계속 숨기려면 관리 → SkyNet 알림.
import { useState } from 'react';
import { useSkynetAlertPrefs } from '../../hooks/useSkynetAlertPrefs';
import { openHelp } from '../../utils/help';
import { V2_GHOST_BTN } from '../common/v2Styles';

const BTN = `h-[26px] shrink-0 rounded-md border border-slate-300 bg-white px-[8px] text-[12px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700 ${V2_GHOST_BTN}`;
const LINK = 'font-semibold text-blue-700 underline-offset-2 hover:underline dark:text-blue-300 v2:text-[var(--v2-accent)]';

const TEXT = {
  off: '이 PC 는 Windows 알림을 끄고 있습니다',
  ask: 'Windows 알림 꺼짐',
  denied: '브라우저가 Windows 알림을 막고 있습니다',
  unsupported: '이 주소에서는 Windows 알림을 쓸 수 없습니다',
} as const;

export function SkynetAlertWinHint() {
  const p = useSkynetAlertPrefs();
  const [closed, setClosed] = useState(false);
  if (closed || p.hintOff || p.win === 'on') return null;
  const win = p.win;

  return (
    <div className="flex min-h-[40px] shrink-0 flex-wrap items-center gap-x-[8px] gap-y-[4px] bg-slate-50 px-[12px] py-[6px] text-[12px] text-slate-600 dark:bg-slate-800 dark:text-slate-300 v2:bg-[var(--v2-sub)] v2:text-[var(--v2-muted)]">
      <span className="mr-auto">{TEXT[win]}</span>
      {(win === 'ask' || win === 'off') && (
        <button type="button" className={BTN} onClick={() => { void p.turnWinOn(); }}>
          {win === 'off' ? '다시 받기' : '이 PC 에서 Windows 알림 받기'}
        </button>
      )}
      {(win === 'denied' || win === 'unsupported') && (
        <button type="button" className={LINK} onClick={() => openHelp('skynet-alert-windows')}>설정 방법</button>
      )}
      <button type="button" className={BTN} onClick={() => setClosed(true)} title="이 상자에서만 안내를 숨깁니다">닫기</button>
    </div>
  );
}
