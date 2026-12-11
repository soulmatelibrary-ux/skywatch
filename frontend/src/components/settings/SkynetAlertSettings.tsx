// 관리 → SkyNet 알림 (작업 040) — 이 PC 의 키워드 알림 소리·Windows 알림·안내 숨기기. 누구나, 이 PC 에만 적용.
import { useSkynetAlertPrefs } from '../../hooks/useSkynetAlertPrefs';
import { openHelp } from '../../utils/help';
import { playChime } from '../../utils/skynetChime';
import { notifyTest, type WinState } from '../../utils/skynetWinNotify';
import { V2_OUTLINE, V2_PANEL, V2_PRIMARY, V2_SEG_OFF, V2_SEG_ON } from '../common/v2Styles';

const MUTED = 'text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]';
const BOX = `rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-700 ${V2_PANEL}`;
const BTN = 'rounded-lg px-3 py-1.5 text-[13px] font-semibold transition';
const OUTLINE = `${BTN} border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 ${V2_OUTLINE}`;
const PRIMARY = `${BTN} bg-blue-600 text-white hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 ${V2_PRIMARY}`;
const SEG = 'px-3 py-1.5 text-[13px] font-semibold';
const SEG_ON = `${SEG} bg-blue-600 text-white ${V2_SEG_ON}`;
const SEG_OFF = `${SEG} bg-white text-slate-700 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 ${V2_SEG_OFF}`;

const WIN_TEXT: Record<WinState, string> = {
  on: '허용됨 · 받는 중',
  off: '허용됨 · 이 PC 에서 끔',
  ask: '꺼짐 (아직 허용하지 않음)',
  denied: '막힘 — 브라우저가 이 주소의 알림을 막고 있습니다',
  unsupported: '이 주소에서 안 됨 — 보안 주소로 등록해야 합니다',
};

export function SkynetAlertSettings() {
  const p = useSkynetAlertPrefs();
  const granted = p.win === 'on' || p.win === 'off';

  return (
    <div className="flex max-w-[760px] flex-col gap-4 text-[13px] text-slate-700 dark:text-slate-200 v2:text-[var(--v2-text)]">
      <div>
        <h3 className="text-[15px] font-bold">SkyNet 알림</h3>
        <p className={`mt-1 ${MUTED}`}>
          등록한 키워드에 걸린 새 문서·게시글을 SkyWatch 를 켜 둔 모든 근무자에게 알립니다. 이 화면의 설정은 이 PC 에만 적용됩니다.
        </p>
      </div>

      <section className={BOX} aria-labelledby="skynet-alert-sound">
        <h4 id="skynet-alert-sound" className="mb-2 text-[13px] font-bold">소리</h4>
        <div className="flex flex-wrap items-center gap-3">
          <span>문서 알림 소리</span>
          <div role="group" aria-label="문서 알림 소리"
            className="inline-flex overflow-hidden rounded-lg border border-slate-300 dark:border-slate-600 v2:rounded-md v2:border-[var(--v2-line)]">
            <button type="button" aria-pressed={!p.soundOff} onClick={() => p.setSoundOff(false)} className={p.soundOff ? SEG_OFF : SEG_ON}>켜짐</button>
            <button type="button" aria-pressed={p.soundOff} onClick={() => p.setSoundOff(true)} className={p.soundOff ? SEG_ON : SEG_OFF}>꺼짐</button>
          </div>
          <button type="button" onClick={() => playChime(true)} className={OUTLINE}>소리 들어보기</button>
        </div>
        <p className={`mt-2 text-[12px] ${MUTED}`}>게시판 글은 소리 없이 알립니다.</p>
        <p className="mt-1 text-[12px] text-slate-600 dark:text-slate-300 v2:text-[var(--v2-muted)]">
          소리는 SkyWatch 창을 연 뒤 그 창을 한 번 클릭(또는 키 입력)한 다음부터 납니다. 브라우저가 사용자 동작 전 소리를 막기 때문입니다.
        </p>
      </section>

      <section className={BOX} aria-labelledby="skynet-alert-win">
        <h4 id="skynet-alert-win" className="mb-2 text-[13px] font-bold">Windows 알림</h4>
        <p>상태: <b>{WIN_TEXT[p.win]}</b></p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {(p.win === 'ask' || p.win === 'off') && (
            <button type="button" onClick={() => { void p.turnWinOn(); }} className={PRIMARY}>이 PC 에서 Windows 알림 받기</button>
          )}
          {p.win === 'on' && <button type="button" onClick={p.turnWinOff} className={OUTLINE}>이 PC 에서 끄기</button>}
          {granted && <button type="button" onClick={notifyTest} className={OUTLINE}>시험 알림 보내기</button>}
        </div>
        <label className="mt-3 flex items-center gap-2">
          <input type="checkbox" checked={p.hintOff} onChange={e => p.setHintOff(e.target.checked)} className="h-4 w-4" />
          <span>알림 상자에 Windows 알림 안내 숨기기</span>
        </label>
        <button type="button" onClick={() => openHelp('skynet-alert-windows')}
          className="mt-2 font-semibold text-blue-700 underline-offset-2 hover:underline dark:text-blue-300 v2:text-[var(--v2-accent)]">
          설정 방법 보기 (도움말)
        </button>
      </section>

      <section className={BOX} aria-labelledby="skynet-alert-note">
        <h4 id="skynet-alert-note" className="mb-1 text-[13px] font-bold">알아 둘 것</h4>
        <p className={MUTED}>
          알림은 SkyWatch 메인 창이 열려 있어야 옵니다. 일지 보기 같은 작은 창만 열어 두면 오지 않습니다. 놓친 알림은 종 알림 목록에 남습니다.
        </p>
      </section>
    </div>
  );
}
