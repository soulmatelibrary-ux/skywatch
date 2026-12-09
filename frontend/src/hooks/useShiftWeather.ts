// 근무 날씨 칸 (작업 018) — 그 근무의 날씨 읽기·바로 저장. deferred 면(기존 일지 새로 쓰기, 아직 일지 없음)
// 고른 날씨를 화면에만 두고, 일지를 저장할 때 작성 창이 savePendingWeather 로 함께 저장한다.
import { useCallback, useEffect, useRef, useState } from 'react';
import { shiftWeatherApi, type WeatherKey } from '../services/api/shiftWeatherApi';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';
import type { ShiftType, WeatherEntry, WeatherInherited } from '../types/shiftLog';
import { announceWeatherSaved } from '../utils/weatherBus';
import { useDayWeatherTick } from './useDayWeatherTick';

export type WeatherStatus = { kind: 'saved' | 'error'; text: string } | null;

const keys = (items: WeatherEntry[]): WeatherKey[] => items.map(i => ({ code: i.code, at: i.at || null }));
/** 가운데를 지워 붙게 된 같은 날씨는 앞의 것 하나만 남긴다 (서버 shift_weather_service.put 과 같은 결과) */
const merged = <T extends { code: string }>(list: T[]): T[] => list.filter((w, i) => !i || list[i - 1].code !== w.code);

function errorOf(e: unknown): { status?: number; detail?: string } {
  const r = (e as { response?: { status?: number; data?: { detail?: unknown } } })?.response;
  return { status: r?.status, detail: typeof r?.data?.detail === 'string' ? r.data.detail : undefined };
}

export function useShiftWeather(date: string, shift: ShiftType, deferred = false) {
  const me = useAuthStore(s => s.currentUser);
  const [items, setItems] = useState<WeatherEntry[]>([]);
  const [inherited, setInherited] = useState<WeatherInherited | null>(null);   // 야간 ← 주간 마지막 날씨 (023), 보여 주기만
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(!deferred);
  // 근무(날짜·종류)가 바뀌면 이전 근무 날씨를 지우고 불러올 때까지 버튼을 막는다 (그리는 중 조정)
  const key = `${date}|${shift}`;
  const [shownKey, setShownKey] = useState(key);
  if (shownKey !== key) { setShownKey(key); setInherited(null); if (!deferred) { setItems([]); setLoading(true); } }
  const [status, setStatus] = useState<WeatherStatus>(null);
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback((s: WeatherStatus) => {
    setStatus(s);
    window.clearTimeout(timer.current);
    if (s?.kind === 'saved') timer.current = window.setTimeout(() => setStatus(null), 2000);
  }, []);

  const save = useCallback(async (next: WeatherKey[], expected: WeatherKey[], played?: string) => {
    setBusy(true);
    try {
      const data = (await shiftWeatherApi.put(date, shift, next, expected)).data.data;
      setItems(data?.weather ?? []); setInherited(data?.inherited ?? null);
      show({ kind: 'saved', text: '저장됨' });
      announceWeatherSaved({ date, shift, code: played });   // 메인 창 상단 바(다른 창 포함)가 다시 읽고, 넣은 날씨면 한 번 재생
    } catch (e) {
      const { status: code, detail } = errorOf(e);
      if (code === 409) {
        const fresh = (await shiftWeatherApi.get(date, shift).catch(() => null))?.data.data;
        if (fresh) { setItems(fresh.weather); setInherited(fresh.inherited ?? null); }
      }
      show({ kind: 'error', text: detail ?? '날씨를 저장하지 못했습니다.' });
    } finally { setBusy(false); }
  }, [date, shift, show]);

  const dayTick = useDayWeatherTick(date, shift, !items.length);   // 이어받는 중 주간 날씨가 바뀌면 다시 읽음
  useEffect(() => {
    if (deferred && shift !== '야간') return;   // 새 일지는 이어받는 야간만 읽어 이어받은 날씨만 쓴다 (서버 INHERIT_FROM)
    let alive = true;
    shiftWeatherApi.get(date, shift)
      .then(r => { if (!alive) return; setInherited(r.data.data?.inherited ?? null); if (!deferred) setItems(r.data.data?.weather ?? []); })
      .catch(() => { if (alive && !deferred) setItems([]); })
      .finally(() => { if (alive && !deferred) setLoading(false); });
    return () => { alive = false; };
  }, [date, shift, deferred, dayTick]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function add(code: string) {
    if (loading) return;   // 이 근무 날씨를 다 불러오기 전
    if (deferred) {
      setItems(prev => [...prev, { code, at: '', by: me?.id ?? null, by_name: me?.name ?? null }]);
      return;
    }
    void save([...keys(items), { code }], keys(items), code);
  }

  function remove(index: number) {
    if (loading) return;
    if (deferred) { setItems(prev => merged(prev.filter((_, i) => i !== index))); return; }
    void save(merged(keys(items).filter((_, i) => i !== index)), keys(items));
  }

  return { items, inherited: items.length ? null : inherited, busy: busy || loading, status, add, remove, meId: me?.id ?? null };
}

/** 새로 쓴 기존 업무일지를 저장한 직후, 화면에만 두었던 날씨를 저장한다 (서버에 이미 날씨가 있으면 그대로 두고 알린다) */
export async function savePendingWeather(date: string, shift: ShiftType, codes: string[]): Promise<void> {
  if (!codes.length) return;
  const server = (await shiftWeatherApi.get(date, shift)).data.data?.weather ?? [];
  if (server.length) {
    useUIStore.getState().addToast('이 근무에는 다른 근무자가 넣은 날씨가 이미 있어 고른 날씨는 넣지 않았습니다.', 'info');
    return;
  }
  await shiftWeatherApi.put(date, shift, codes.map(code => ({ code })), []);
  announceWeatherSaved({ date, shift, code: codes[codes.length - 1] });   // 작성 창은 곧 닫히므로 메인 창 상단 바가 재생
}
