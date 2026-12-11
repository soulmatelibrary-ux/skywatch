// SkyNet 목록 주소의 ?alert=<알림번호> (작업 040) — 그 수집분 전부를 불러와 목록 위 띠·줄 강조에 쓴다.
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { skynetApi } from '../../services/api/skynetApi';
import type { SkynetAlertDetail } from '../../types/skynet';

export type AlertBandStatus = 'loading' | 'ok' | 'missing' | 'error';

export function useSkynetAlertParam() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('alert');
  const alertId = raw && /^\d+$/.test(raw) ? Number(raw) : null;
  const [got, setGot] = useState<{ id: number; status: AlertBandStatus; detail: SkynetAlertDetail | null } | null>(null);

  useEffect(() => {
    if (alertId === null) return;
    let alive = true;
    skynetApi.alertDetail(alertId)
      .then(d => { if (alive) setGot({ id: alertId, status: 'ok', detail: d }); })
      .catch((e: { response?: { status?: number } }) => {
        if (alive) setGot({ id: alertId, status: e?.response?.status === 404 ? 'missing' : 'error', detail: null });
      });
    return () => { alive = false; };
  }, [alertId]);

  const current = got && got.id === alertId ? got : null;
  const detail = current?.detail ?? null;
  const status: AlertBandStatus = current?.status ?? 'loading';

  /** 표에서 왼쪽 띠를 더할 문서 번호·게시글 번호 */
  const docIds = useMemo(() => new Set((detail?.items ?? []).map(i => i.id).filter((v): v is number => typeof v === 'number')), [detail]);
  const atclIds = useMemo(() => new Set((detail?.items ?? []).map(i => i.atcl_id).filter((v): v is string => !!v)), [detail]);

  /** 주소에서 alert 만 지운다(다른 거르기는 그대로) */
  const clear = () => {
    const next = new URLSearchParams(params);
    next.delete('alert');
    setParams(next, { replace: true });
  };

  return { alertId, status, detail, docIds, atclIds, clear };
}
