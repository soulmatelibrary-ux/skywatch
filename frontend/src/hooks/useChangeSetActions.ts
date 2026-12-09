import { useCallback } from 'react';
import { changeSetsApi } from '../services/api/changeSetsApi';
import { useUIStore } from '../store/uiStore';
import type { ChangeRowInput, ChangeSetDetail, DocRole, UpdateChangeRowInput, UpdateChangeSetInput } from '../types/changeSet';
import { apiError } from '../utils/changeSetFormat';
import { broadcastChangeSet } from './useChangeSetList';
import { applyFileOps, applyFileOpsForRows, fileOpsWarning } from './useRowFiles';
import type { FileOp } from '../utils/rowFiles';

const CONFLICT = '다른 근무자가 먼저 고쳤습니다. 새 내용을 불러왔습니다.';
const CONFLICT_NO_RELOAD = '다른 근무자가 먼저 고쳤는데 새 내용을 불러오지 못했습니다. 서버 연결을 확인하고 창을 새로 고친 뒤(F5) 다시 저장해 주세요.';
const FAILED = '저장하지 못했습니다. 다시 눌러 주세요.';

/** 건 상세에서 쓰는 저장 동작. 성공하면 true, 409 면 새 내용을 불러오고 false */
export function useChangeSetActions(
  data: ChangeSetDetail | null,
  setData: (d: ChangeSetDetail) => void,
  /** 새로 읽었으면 true */
  reload: () => Promise<boolean>,
  /** 409 때 열린 대화상자를 닫는 등 */
  onConflict?: () => void,
) {
  const addToast = useUIStore(s => s.addToast);

  const run = useCallback(async (fn: () => Promise<ChangeSetDetail | null>, done?: string): Promise<boolean> => {
    try {
      const next = await fn();
      if (next) setData(next); else await reload();
      broadcastChangeSet();
      if (done) addToast(done, 'success');
      return true;
    } catch (e) {
      const { status, detail } = apiError(e);
      if (status === 409) {
        onConflict?.();
        const fresh = await reload();
        addToast(fresh ? CONFLICT : CONFLICT_NO_RELOAD, fresh ? 'warning' : 'error');
        return false;
      }
      addToast((status === 400 || status === 422) && detail ? detail : FAILED, 'error');
      return false;
    }
  }, [addToast, reload, setData, onConflict]);

  const id = data?.id ?? 0;
  const updateSet = useCallback((fields: UpdateChangeSetInput, done?: string) =>
    run(async () => (await changeSetsApi.update(id, { ...fields, expected_updated_at: data?.updated_at })).data.data, done),
  [run, id, data?.updated_at]);

  const linkDoc = useCallback((techDocId: number, role: DocRole) =>
    run(async () => (await changeSetsApi.linkDoc(id, { tech_doc_id: techDocId, role })).data.data, '문서를 연결했습니다.'),
  [run, id]);

  const unlinkDoc = useCallback((techDocId: number) =>
    run(async () => (await changeSetsApi.unlinkDoc(id, techDocId)).data.data, '이 건에서 문서를 뺐습니다.'),
  [run, id]);

  /** 그림·파일 일부를 못 올려도 줄은 저장된 것 — 알리고 새로 읽는다 */
  const warnFiles = useCallback((errors: string[]) => { if (errors.length) addToast(fileOpsWarning(errors), 'warning'); }, [addToast]);

  const addRows = useCallback((rows: ChangeRowInput[], done?: string, files?: FileOp[][]) =>
    run(async () => {
      const res = (await changeSetsApi.addRows(id, rows)).data.data;
      if (!files?.some(f => f.length)) return res.change_set;
      warnFiles(await applyFileOpsForRows(res.row_ids, files));
      return null;
    }, done ?? `변경 줄 ${rows.length}줄을 저장했습니다.`),
  [run, id, warnFiles]);

  /** 글 칸이 바뀌었을 때만 PATCH(409 검사), 그 뒤 그림·파일 올리기·빼기 */
  const updateRow = useCallback((rowId: number, fields: UpdateChangeRowInput, files: FileOp[] = []) =>
    run(async () => {
      if (Object.keys(fields).some(k => k !== 'expected_updated_at')) await changeSetsApi.updateRow(rowId, fields);
      warnFiles(await applyFileOps(rowId, files));
      return null;
    }, '변경 줄을 고쳤습니다.'),
  [run, warnFiles]);

  const removeRow = useCallback((rowId: number) =>
    run(async () => { await changeSetsApi.removeRow(rowId); return null; }, '변경 줄을 지웠습니다.'),
  [run]);

  const removeSet = useCallback(async () => {
    try {
      await changeSetsApi.remove(id);
      broadcastChangeSet();
      addToast('변경 건을 삭제했습니다.', 'success');
      return true;
    } catch {
      addToast('삭제하지 못했습니다. 다시 눌러 주세요.', 'error');
      return false;
    }
  }, [addToast, id]);

  return { updateSet, linkDoc, unlinkDoc, addRows, updateRow, removeRow, removeSet };
}

export type ChangeSetActions = ReturnType<typeof useChangeSetActions>;
