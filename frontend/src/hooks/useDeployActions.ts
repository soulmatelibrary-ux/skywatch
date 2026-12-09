import { useCallback } from 'react';
import { deploySetsApi } from '../services/api/deploySetsApi';
import { useUIStore } from '../store/uiStore';
import type { DeployDocRole, DeploySetInput, DeploySetUpdateInput } from '../types/deploySet';
import { apiError } from '../utils/changeSetFormat';
import { noLabel } from '../utils/committeeNo';
import { broadcastChangeSet } from './useChangeSetList';
import type { UndoNoticeApi } from './useUndoNotice';

const FAILED = '저장하지 못했습니다. 다시 눌러 주세요.';
const CONFLICT = '다른 근무자가 먼저 고쳤습니다. 새 내용을 불러왔습니다.';

/** 배포 묶음·심의 건 배포 동작 (작업 024). 성공하면 다른 창에도 알리고(다시 읽기) true.
 *  문서 없이 완료·빼기·배포 없음은 확인창 없이 바로 하고 되돌리기 알림(결정 7). */
export function useDeployActions(undo?: UndoNoticeApi) {
  const addToast = useUIStore(s => s.addToast);

  const run = useCallback(async <T,>(fn: () => Promise<T>, done?: string, onConflict?: () => void): Promise<T | null> => {
    try {
      const out = await fn();
      broadcastChangeSet();
      if (done) addToast(done, 'success');
      return out;
    } catch (e) {
      const { status, detail } = apiError(e);
      if (status === 409) { onConflict?.(); broadcastChangeSet(); addToast(CONFLICT, 'warning'); return null; }
      addToast((status === 400 || status === 404 || status === 422) && detail ? detail : FAILED, 'error');
      return null;
    }
  }, [addToast]);

  const create = useCallback((data: DeploySetInput) => run(async () => (await deploySetsApi.create(data)).data.data), [run]);
  /** onConflict = 409 때(고치기 칸을 닫고 새 값을 보이게 — 리뷰 F7) */
  const update = useCallback((id: number, data: DeploySetUpdateInput, onConflict?: () => void) =>
    run(async () => (await deploySetsApi.update(id, data)).data.data, '배포 묶음을 저장했습니다.', onConflict), [run]);
  const remove = useCallback((id: number) =>
    run(async () => (await deploySetsApi.remove(id)).data.data, '배포 묶음을 지웠습니다. 심의 건과 문서는 남아 있습니다.'), [run]);

  const mark = useCallback(async (id: number, which: 'applied' | 'confirmed', on = true) => {
    const ok = await run(async () => (await deploySetsApi.mark(id, which, on)).data.data);
    if (ok && on) undo?.show('문서 없이 완료로 표시했습니다.', () => void run(async () => (await deploySetsApi.mark(id, which, false)).data.data));
    return !!ok;
  }, [run, undo]);

  const addItems = useCallback((id: number, setIds: number[], done = '배포일을 넣었습니다.') =>
    run(async () => (await deploySetsApi.addItems(id, setIds)).data.data, done), [run]);

  const removeItem = useCallback(async (id: number, setId: number, docNo: string | null) => {
    const gone = await run(async () => (await deploySetsApi.removeItem(id, setId)).data.data);
    const ok = !!gone;
    if (gone) undo?.show(`${noLabel(docNo) || '심의 건'}을 뺐습니다.`, () => void run(async () => (await deploySetsApi.addItems(id, [setId], gone)).data.data));
    return ok;
  }, [run, undo]);

  const moveItem = useCallback((id: number, setId: number, toId: number) =>
    run(async () => (await deploySetsApi.moveItem(id, setId, toId)).data.data, '다른 배포일로 옮겼습니다.'), [run]);

  const linkDoc = useCallback((id: number, techDocId: number, role: DeployDocRole) =>
    run(async () => (await deploySetsApi.linkDoc(id, techDocId, role)).data.data, '문서를 연결했습니다.'), [run]);
  const unlinkDoc = useCallback((id: number, techDocId: number) =>
    run(async () => (await deploySetsApi.unlinkDoc(id, techDocId)).data.data, '묶음에서 문서를 뺐습니다.'), [run]);

  const noDeploy = useCallback(async (setId: number, on = true) => {
    const ok = await run(async () => (await deploySetsApi.noDeploy(setId, on)).data.data);
    if (ok && on) undo?.show('배포 없음으로 표시했습니다.', () => void run(async () => (await deploySetsApi.noDeploy(setId, false)).data.data));
    return !!ok;
  }, [run, undo]);

  const legacyMove = useCallback((setId: number) =>
    run(async () => (await deploySetsApi.legacyMove(setId)).data.data.deploy_set_id, '예전 기록을 배포 묶음으로 옮겼습니다.'), [run]);

  return { create, update, remove, mark, addItems, removeItem, moveItem, linkDoc, unlinkDoc, noDeploy, legacyMove };
}

export type DeployActions = ReturnType<typeof useDeployActions>;
