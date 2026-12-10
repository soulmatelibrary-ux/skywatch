import { useCallback, useState } from 'react';
import { deploySetsApi } from '../services/api/deploySetsApi';
import { useUIStore } from '../store/uiStore';
import type { DeployDetail } from '../types/deploySet';
import { apiError } from '../utils/changeSetFormat';
import { targetOf, type DatePick } from '../utils/deployPick';
import { md } from '../utils/deployStatus';
import { broadcastChangeSet } from './useChangeSetList';

const FAILED = '묶지 못했습니다. 고른 건과 입력은 그대로 있습니다. 다시 눌러 주세요.';
const where = (d: DeployDetail) => [d.applied_date ? md(d.applied_date) : '날짜 미정', d.name].filter(Boolean).join(' ');

/** 묶기 막대 [묶기] (작업 033): 새 날짜 = 묶음 만들며 담기, 기존 = 담기. 성공 알림은 넣은 수·이미 있던 수(서버 값),
 *  실패는 알림 대신 막대 옆 error 로(고른 것·입력은 부르는 쪽이 그대로 둔다). 성공하면 묶음 번호를 돌려준다. */
export function useBundleSubmit() {
  const addToast = useUIStore(s => s.addToast);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(async (ids: number[], pick: DatePick): Promise<number | null> => {
    const t = targetOf([pick]);
    if (!ids.length || (!t.ids.length && !t.creates.length)) return null;
    setBusy(true);
    setError(null);
    try {
      if (t.ids.length) {
        const { added, deploy } = (await deploySetsApi.addItems(t.ids[0], ids)).data.data;
        const skipped = ids.length - added;
        if (!added) addToast('고른 건이 모두 이미 그 묶음에 들어 있습니다.', 'info');
        else addToast(`${where(deploy)} 묶음에 ${added}건을 넣었습니다.${skipped > 0 ? ` ${skipped}건은 이미 들어 있었습니다.` : ''}`, 'success');
        broadcastChangeSet();
        return deploy.id;
      }
      const d = (await deploySetsApi.create({ ...t.creates[0], change_set_ids: ids })).data.data;
      addToast(`${where(d)} 묶음을 만들고 ${d.items.length}건을 넣었습니다.`, 'success');
      broadcastChangeSet();
      return d.id;
    } catch (e) {
      const { status, detail } = apiError(e);
      setError((status === 400 || status === 404 || status === 409 || status === 422) && detail ? detail : FAILED);
      return null;
    } finally {
      setBusy(false);
    }
  }, [addToast]);

  return { busy, error, submit, clearError: useCallback(() => setError(null), []) };
}
