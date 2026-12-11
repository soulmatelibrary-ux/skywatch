// SkyNet 키워드 알림 — 이 PC 설정(소리·Windows 알림·안내 숨기기)과 Windows 알림 상태 (작업 040)
import { useSyncExternalStore } from 'react';
import { HINT_OFF_KEY, SOUND_OFF_KEY, WIN_OFF_KEY, prefsVersion, readFlag, subscribePrefs, writeFlag } from '../utils/skynetAlertPrefs';
import { requestWin, winState } from '../utils/skynetWinNotify';

export function useSkynetAlertPrefs() {
  useSyncExternalStore(subscribePrefs, prefsVersion);
  const soundOff = readFlag(SOUND_OFF_KEY);
  const hintOff = readFlag(HINT_OFF_KEY);
  return {
    soundOff,
    hintOff,
    win: winState(),
    toggleSound: () => writeFlag(SOUND_OFF_KEY, !soundOff),
    setSoundOff: (off: boolean) => writeFlag(SOUND_OFF_KEY, off),
    setHintOff: (off: boolean) => writeFlag(HINT_OFF_KEY, off),
    /** 허용 전이면 브라우저에 묻고(버튼 누름 때만), 이 PC 끔이었으면 다시 켠다 */
    turnWinOn: async () => {
      writeFlag(WIN_OFF_KEY, false);
      if (winState() === 'ask') await requestWin();
    },
    turnWinOff: () => writeFlag(WIN_OFF_KEY, true),
  };
}
