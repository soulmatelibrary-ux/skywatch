// SkyNet 키워드 알림 — 브라우저(Windows) 알림 (작업 040).
// 보안 주소(https·localhost, 또는 "보안 주소로 취급" 등록)에서만 된다. 허용 요청은 근무자가 버튼을 눌렀을 때만.
import type { SkynetAlert } from '../types/skynet';
import { WIN_OFF_KEY, bumpPrefs, readFlag } from './skynetAlertPrefs';

/** on 허용·받는 중 / off 허용됐지만 이 PC 에서 끔 / ask 아직 안 물어봄 / denied 막힘 / unsupported 이 주소에서 안 됨 */
export type WinState = 'on' | 'off' | 'ask' | 'denied' | 'unsupported';

export function winState(): WinState {
  if (typeof window === 'undefined' || !window.isSecureContext || !('Notification' in window)) return 'unsupported';
  const p = Notification.permission;
  if (p === 'denied') return 'denied';
  if (p !== 'granted') return 'ask';
  return readFlag(WIN_OFF_KEY) ? 'off' : 'on';
}

/** 버튼을 눌렀을 때만 부른다 */
export async function requestWin(): Promise<void> {
  if (winState() === 'unsupported') return;
  try { await Notification.requestPermission(); } catch { /* 옛 브라우저 */ }
  bumpPrefs();
}

function show(title: string, body: string, tag: string): void {
  try {
    const n = new Notification(title, { body, tag, silent: true, icon: '/favicon.svg', requireInteraction: false });
    n.onclick = () => { window.focus(); n.close(); };
  } catch { /* 이 창에서는 못 띄움 — 상자·제목은 그대로 */ }
}

/** 제목 "SkyNet 키워드 문서 3건", 본문 "[키워드] 첫 제목(40자)\n외 2건" — 작성자·부서는 넣지 않는다 */
export function notifyAlert(a: SkynetAlert): void {
  if (winState() !== 'on' || a.total <= 0) return;
  const first = a.items[0];
  const kws = [...new Set(a.items.map(i => i.keyword).filter(Boolean))];
  const kw = kws.length > 1 ? `${kws[0]} 외 ${kws.length - 1}` : (kws[0] ?? '');
  const t = first?.title ?? '(제목 없음)';
  const line = `${kw ? `[${kw}] ` : ''}${t.length > 40 ? `${t.slice(0, 40)}…` : t}`;
  const body = a.total > 1 ? `${line}\n외 ${a.total - 1}건` : line;
  show(`SkyNet 키워드 ${a.kind === 'docs' ? '문서' : '게시글'} ${a.total}건`, body, `skynet-alert-${a.id}`);
}

export function notifyTest(): void {
  if (winState() === 'unsupported' || Notification.permission !== 'granted') return;
  show('SkyNet 시험 알림', '이 PC 에서 Windows 알림이 보이면 설정이 끝났습니다.', 'skynet-alert-test');
}
