// 상단 바가 쓰는 기념일 예고 일수 (작업 022) — 처음 한 번 서버에서 받고, 못 받으면 기본값.
// 이 창의 관리 화면에서 저장하면(BAR_FX_LEAD_EVENT) 새로 고치지 않아도 바로 바뀐다.
import { useEffect, useState } from 'react';
import { barFxSettingsApi } from '../services/api/barFxSettingsApi';
import { DEFAULT_LEAD, type LeadDays } from '../utils/holidays';

export const BAR_FX_LEAD_EVENT = 'sw-bar-fx-lead';

/** ready: 서버 값을 받았거나 못 받아 기본값으로 정했음 (자동 재생은 이것을 기다린다) */
export function useBarFxLead(): { lead: LeadDays; ready: boolean } {
  const [lead, setLead] = useState<LeadDays>(DEFAULT_LEAD);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    barFxSettingsApi.get()
      .then(r => { if (alive && r.data?.lead_days) setLead({ ...DEFAULT_LEAD, ...r.data.lead_days }); })
      .catch(() => { /* 기본값 그대로 */ })
      .finally(() => { if (alive) setReady(true); });
    const onChange = (e: Event) => {
      const next = (e as CustomEvent<LeadDays>).detail;
      if (next) setLead({ ...DEFAULT_LEAD, ...next });
    };
    window.addEventListener(BAR_FX_LEAD_EVENT, onChange);
    return () => { alive = false; window.removeEventListener(BAR_FX_LEAD_EVENT, onChange); };
  }, []);

  return { lead, ready };
}
