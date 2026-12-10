// 관리 → 상단 바 효과 (작업 022) — 기념일마다 며칠 전부터 상단 바에 미리 보여 줄지(모든 PC 공통) + 이 PC 효과 끄기 + 일지 창에서도 재생(작업 023)
// + 자리 비움 화면 효과 끄기·효과 안내·미리 보기(작업 031, 기존 칸 뒤에 덧붙임)
import { useBarFxSettings, parseLead } from '../../hooks/useBarFxSettings';
import { HOLIDAY_CODES, HOLIDAY_DATE_TEXT, HOLIDAY_LABEL, LEAD_MAX, LEAD_MIN, preText } from '../../utils/holidays';
import { V2_INPUT, V2_OUTLINE, V2_PANEL, V2_PRIMARY } from '../common/v2Styles';
import { FxGuidePanel } from './FxGuidePanel';

const MUTED = 'text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]';
const btn = 'rounded-lg px-4 py-1.5 text-[13px] font-semibold transition disabled:opacity-50';

/** 미리보기 문구: 0 = 그날만, 1 = 전날 "내일은 …", 2 이상 = "… D-n" 부터 */
function previewText(label: string, n: number | null): string {
  if (n === null) return `${LEAD_MIN}~${LEAD_MAX} 사이 숫자로 적어 주세요`;
  if (n === 0) return '그날만 보임 (미리 알리지 않음)';
  return `"${preText(label, n, n)}" 부터`;
}

export function BarFxSettingsManager() {
  const s = useBarFxSettings();

  return (
    <div className="flex max-w-[760px] flex-col gap-4 text-[13px] text-slate-700 dark:text-slate-200 v2:text-[var(--v2-text)]">
      <div>
        <h3 className="text-[15px] font-bold">상단 바 효과</h3>
        <p className={`mt-1 ${MUTED}`}>
          국경일·명절을 며칠 전부터 상단 바에 미리 알려 줄지 정합니다. 모든 PC에 같이 적용되고, 바꾼 뒤 다른 PC는 새로 고치면 반영됩니다.
          0 이면 그날만 보입니다.
        </p>
      </div>

      {s.status === 'loading' && <p className={`py-4 ${MUTED}`}>불러오는 중…</p>}
      {s.status === 'error' && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-700 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-300">
          <span className="flex-1">설정을 불러오지 못했습니다. 상단 바는 기본값(성탄절 10일 전, 나머지 전날)으로 보입니다.</span>
          <button type="button" onClick={s.load}
            className={`${btn} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 ${V2_OUTLINE}`}>
            다시 불러오기
          </button>
        </div>
      )}

      {s.status === 'ok' && (
        <>
          <div className={`overflow-hidden rounded-xl border border-slate-200 shadow-sm dark:border-slate-700 ${V2_PANEL}`}>
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-500 dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-400 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] v2:text-[var(--v2-muted)]">
                  <th className="px-4 py-2 text-[12px] font-semibold">기념일</th>
                  <th className="px-4 py-2 text-[12px] font-semibold">날짜</th>
                  <th className="px-4 py-2 text-[12px] font-semibold">미리 알리기</th>
                  <th className="px-4 py-2 text-[12px] font-semibold">상단 바 표시</th>
                </tr>
              </thead>
              <tbody>
                {HOLIDAY_CODES.map(code => {
                  const label = HOLIDAY_LABEL[code];
                  const n = parseLead(s.inputs[code]);
                  return (
                    <tr key={code} className="border-b border-slate-100 last:border-b-0 dark:border-slate-700 v2:border-[var(--v2-line-soft)]">
                      <td className="px-4 py-2 font-semibold">{label}</td>
                      <td className={`px-4 py-2 ${MUTED}`}>{HOLIDAY_DATE_TEXT[code]}</td>
                      <td className="px-4 py-2">
                        <label className="inline-flex items-center gap-2">
                          <input type="number" inputMode="numeric" min={LEAD_MIN} max={LEAD_MAX} step={1}
                            value={s.inputs[code]} onChange={e => s.setOne(code, e.target.value)}
                            aria-label={`${label} 며칠 전부터`} aria-invalid={n === null}
                            className={`w-16 rounded border px-2 py-1 text-right tabular-nums text-slate-800 dark:bg-slate-800 dark:text-slate-100 ${n === null ? 'border-red-400 dark:border-red-400' : 'border-slate-200 dark:border-slate-600'} bg-white ${V2_INPUT}`} />
                          <span className={MUTED}>일 전부터</span>
                        </label>
                      </td>
                      <td className={`px-4 py-2 ${n === null ? 'text-red-700 dark:text-red-300' : ''}`}>{previewText(label, n)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void s.save()} disabled={s.saving}
              className={`${btn} bg-blue-600 text-white hover:bg-blue-700 ${V2_PRIMARY}`}>
              {s.saving ? '저장하는 중…' : '저장'}
            </button>
            <button type="button" onClick={s.resetDefaults} disabled={s.saving}
              className={`${btn} border border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800 ${V2_OUTLINE}`}>
              기본값으로
            </button>
            {s.message && (
              <span role="status"
                className={s.message.kind === 'ok' ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}>
                {s.message.text}
              </span>
            )}
          </div>
        </>
      )}

      <label className="mt-2 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/50 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
        <input type="checkbox" checked={s.off} onChange={e => s.toggleOff(e.target.checked)} className="mt-0.5 h-4 w-4" />
        <span>
          <span className="font-semibold">이 PC에서 상단 바 효과 끄기</span>
          <span className={`block text-[12px] ${MUTED}`}>날씨·기념일 움직임이 저절로 나오지 않습니다. 아이콘은 남고, 누르면 한 번 볼 수 있습니다. 상단 바의 끄기 버튼과 같습니다.</span>
        </span>
      </label>

      <label className="mt-2 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/50 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
        <input type="checkbox" checked={s.logOn} disabled={s.off} onChange={e => s.toggleLogOn(e.target.checked)} className="mt-0.5 h-4 w-4 disabled:opacity-50" />
        <span>
          <span className="font-semibold">일지 창에서도 재생 (이 PC)</span>
          <span className={`block text-[12px] ${MUTED}`}>
            {s.off
              ? '상단 바 효과를 꺼 두어 일지 창에서도 저절로 나오지 않습니다.'
              : '업무일지 보기 창을 열 때 그 일지의 날씨·기념일 움직임을 머리 줄에서 4초쯤 한 번 보여 줍니다. 꺼도 아이콘은 남고, 누르면 볼 수 있습니다.'}
          </span>
        </span>
      </label>

      <label className="mt-2 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/50 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
        <input type="checkbox" checked={s.idleOff} onChange={e => s.toggleIdleOff(e.target.checked)} className="mt-0.5 h-4 w-4" />
        <span>
          <span className="font-semibold">이 PC에서 자리 비움 화면 효과 끄기</span>
          <span className={`block text-[12px] ${MUTED}`}>기념일 당일, 10분 동안 손을 대지 않으면 창 전체에 15초 나오는 효과입니다. 상단 바 효과 끄기와 따로 정하고, 이 PC의 모든 창에 바로 적용됩니다.</span>
        </span>
      </label>

      <FxGuidePanel inputs={s.inputs} status={s.status} idleOff={s.idleOff} />
    </div>
  );
}
