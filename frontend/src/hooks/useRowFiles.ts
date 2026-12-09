import { useEffect, useState } from 'react';
import { changeSetsApi } from '../services/api/changeSetsApi';
import { apiError } from '../utils/changeSetFormat';
import type { FileOp } from '../utils/rowFiles';

/** 변경 줄 하나에 그림·파일 올리기·빼기를 차례로. 실패한 것만 문구로 돌려준다(줄 저장은 그대로) */
export async function applyFileOps(rowId: number, ops: FileOp[]): Promise<string[]> {
  const errors: string[] = [];
  for (const op of ops) {
    try {
      if ('removeId' in op) await changeSetsApi.removeRowFile(op.removeId);
      else await changeSetsApi.uploadRowFile(rowId, op.side, op.kind, op.file);
    } catch (e) {
      const { detail } = apiError(e);
      errors.push('removeId' in op ? `빼지 못함: ${detail ?? '서버 오류'}` : `${op.file.name}: ${detail ?? '올리지 못했습니다'}`);
    }
  }
  return errors;
}

/** 여러 줄(새로 저장한 줄 id 순서)에 각각의 일을 한다 */
export async function applyFileOpsForRows(rowIds: number[], opsPerRow: FileOp[][]): Promise<string[]> {
  const errors: string[] = [];
  for (let i = 0; i < rowIds.length; i++) {
    if (opsPerRow[i]?.length) errors.push(...(await applyFileOps(rowIds[i], opsPerRow[i])));
  }
  return errors;
}

export const fileOpsWarning = (errors: string[]) =>
  `변경 줄은 저장했지만 그림·파일 ${errors.length}개를 올리지 못했습니다. ${errors[0]}`;

interface TextState { key: string; before: string | null; after: string | null; error: string | null }

/** 파일 바뀐 줄 보기 — 펼쳤을 때만 두 파일 본문을 읽는다 */
export function useRowFileDiffText(beforeId: number | null, afterId: number | null, open: boolean) {
  const key = `${beforeId}-${afterId}`;
  const [state, setState] = useState<TextState | null>(null);
  useEffect(() => {
    if (!open || !beforeId || !afterId || state?.key === key) return undefined;
    let alive = true;
    Promise.all([changeSetsApi.rowFileText(beforeId), changeSetsApi.rowFileText(afterId)])
      .then(([b, a]) => { if (alive) setState({ key, before: b.data.data.text, after: a.data.data.text, error: null }); })
      .catch(e => { if (alive) setState({ key, before: null, after: null, error: apiError(e).detail ?? '파일 본문을 불러오지 못했습니다. 내려받아 확인하세요.' }); });
    return () => { alive = false; };
  }, [open, beforeId, afterId, key, state?.key]);
  const ready = state?.key === key ? state : null;
  return { loading: open && !ready, before: ready?.before ?? null, after: ready?.after ?? null, error: ready?.error ?? null };
}
