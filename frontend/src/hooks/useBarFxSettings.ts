// 관리 → 상단 바 효과 (작업 022) — 기념일 예고 일수 읽기·저장(모든 PC 공통) + 이 PC 효과 끄기
import { useCallback, useEffect, useState } from 'react';
import { barFxSettingsApi } from '../services/api/barFxSettingsApi';
import { DEFAULT_LEAD, HOLIDAY_CODES, LEAD_MAX, LEAD_MIN, type HolidayCode, type LeadDays } from '../utils/holidays';
import {
  FX_OFF_KEY, IDLE_FX_OFF_KEY, LOG_FX_OFF_KEY, isFxOff, isIdleFxOff, isLogFxOff, setFxOff, setIdleFxOff, setLogFxOff,
} from '../utils/fx/fxPrefs';
import { BAR_FX_LEAD_EVENT } from './useBarFxLead';

export type LeadInputs = Record<HolidayCode, string>;
export type BarFxMessage = { kind: 'ok' | 'error'; text: string } | null;

const toInputs = (lead: LeadDays): LeadInputs =>
  Object.fromEntries(HOLIDAY_CODES.map(c => [c, String(lead[c] ?? DEFAULT_LEAD[c])])) as LeadInputs;

/** 입력칸 값이 0~30 정수면 그 수, 아니면 null */
export function parseLead(text: string): number | null {
  if (!/^\d{1,2}$/.test(text.trim())) return null;
  const n = Number(text.trim());
  return n >= LEAD_MIN && n <= LEAD_MAX ? n : null;
}

function errorText(e: unknown): string {
  const d = (e as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
  return typeof d === 'string' ? d : '저장하지 못했습니다. 잠시 뒤 다시 눌러 주세요.';
}

export function useBarFxSettings() {
  const [inputs, setInputs] = useState<LeadInputs>(() => toInputs(DEFAULT_LEAD));
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<BarFxMessage>(null);
  const [off, setOff] = useState(isFxOff);
  const [logOn, setLogOn] = useState(() => !isLogFxOff());   // 일지 창에서도 재생 (작업 023, 기본 켜짐)
  const [idleOff, setIdleOff] = useState(isIdleFxOff);         // 자리 비움 화면 효과 끄기 (작업 031, 기본 켜짐)

  const fetchSettings = useCallback(() => barFxSettingsApi.get()
    .then(r => { setInputs(toInputs({ ...DEFAULT_LEAD, ...r.data.lead_days })); setStatus('ok'); })
    .catch(() => setStatus('error')), []);
  useEffect(() => { void fetchSettings(); }, [fetchSettings]);   // 처음 한 번
  /** [다시 불러오기] */
  const load = () => { setStatus('loading'); void fetchSettings(); };

  const setOne = (code: HolidayCode, text: string) => {
    setInputs(prev => ({ ...prev, [code]: text }));
    setMessage(null);
  };

  const resetDefaults = () => {
    setInputs(toInputs(DEFAULT_LEAD));
    setMessage({ kind: 'ok', text: '기본값으로 채웠습니다. [저장]을 눌러야 적용됩니다.' });
  };

  const save = async () => {
    const lead = {} as LeadDays;
    for (const c of HOLIDAY_CODES) {
      const n = parseLead(inputs[c]);
      if (n === null) { setMessage({ kind: 'error', text: `예고 일수는 ${LEAD_MIN}~${LEAD_MAX} 사이 숫자로 적어 주세요.` }); return; }
      lead[c] = n;
    }
    setSaving(true);
    try {
      const saved = (await barFxSettingsApi.save(lead)).data.lead_days;
      setInputs(toInputs(saved));
      setMessage({ kind: 'ok', text: '저장했습니다. 모든 PC의 상단 바에 적용됩니다.' });
      window.dispatchEvent(new CustomEvent<LeadDays>(BAR_FX_LEAD_EVENT, { detail: saved }));
    } catch (e) {
      setMessage({ kind: 'error', text: errorText(e) });
    } finally {
      setSaving(false);
    }
  };

  /** 이 PC 효과 끄기 · 일지 창에서도 재생 — fxPrefs 가 같은 창에도 storage 이벤트를 보내 상단 바·일지 창·이 화면이 함께 맞춘다 */
  const toggleOff = (next: boolean) => setFxOff(next);
  const toggleLogOn = (next: boolean) => setLogFxOff(!next);
  const toggleIdleOff = (next: boolean) => setIdleFxOff(next);
  // 상단 바 끄기 단추·다른 창에서 바꿔도 체크 표시가 실제 상태와 맞게 (작업 023)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === FX_OFF_KEY || e.key === null) setOff(isFxOff());
      if (e.key === LOG_FX_OFF_KEY || e.key === null) setLogOn(!isLogFxOff());
      if (e.key === IDLE_FX_OFF_KEY || e.key === null) setIdleOff(isIdleFxOff());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return { inputs, status, saving, message, off, logOn, idleOff, load, setOne, resetDefaults, save, toggleOff, toggleLogOn, toggleIdleOff };
}
