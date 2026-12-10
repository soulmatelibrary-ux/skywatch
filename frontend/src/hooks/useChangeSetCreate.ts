import { useCallback, useEffect, useState } from 'react';
import { changeSetsApi } from '../services/api/changeSetsApi';
import { techDocsApi } from '../services/api/techDocsApi';
import type { ChangeSetDetail, ChangeSetPrefill, CreateChangeSetInput } from '../types/changeSet';
import type { TechDocDetail } from '../types/techDoc';
import { apiError } from '../utils/changeSetFormat';
import { broadcastChangeSet } from './useChangeSetList';
import { applyFileOpsForRows, fileOpsWarning } from './useRowFiles';
import type { FileOp } from '../utils/rowFiles';

/** 새 변경 건: 원본(대표) 문서가 있으면 미리 채움(본문에서 찾은 값)과 문서 정보를 읽는다.
 *  작업 033: 대표 문서를 바꾸면 그 문서로 다시 읽는다(받은 값은 문서 번호로 맞춰 본다) */
export function useChangeSetCreate(docId: number | null) {
  const [res, setRes] = useState<{ docId: number; prefill: ChangeSetPrefill | null; doc: TechDocDetail | null } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!docId) return undefined;
    let alive = true;
    Promise.all([
      changeSetsApi.prefill(docId).then(r => r.data.data).catch(() => null),
      techDocsApi.fetchTechDocDetail(docId).then(r => r.data.data).catch(() => null),
    ]).then(([p, d]) => {
      if (alive) setRes({ docId, prefill: p, doc: d });
    });
    return () => { alive = false; };
  }, [docId]);
  const mine = docId && res?.docId === docId ? res : null;
  const prefill = mine?.prefill ?? null;
  const doc = mine?.doc ?? null;
  const ready = !docId || !!mine;

  /** files[i] = i번째 변경 줄에 올릴 그림·파일 — 건을 저장해 줄 id 가 생긴 뒤 올린다. 못 올린 것은 warning 에 */
  const create = useCallback(async (input: CreateChangeSetInput, files: FileOp[][] = []): Promise<{ ok: ChangeSetDetail | null; error: string | null; warning?: string }> => {
    setSaving(true);
    try {
      const res = await changeSetsApi.create(input);
      const errors = files.some(f => f.length) ? await applyFileOpsForRows(res.data.data.rows.map(r => r.id), files) : [];
      broadcastChangeSet();
      return { ok: res.data.data, error: null, warning: errors.length ? fileOpsWarning(errors) : undefined };
    } catch (e) {
      const { status, detail } = apiError(e);
      return { ok: null, error: (status === 400 || status === 422) && detail ? detail : '저장하지 못했습니다. 다시 눌러 주세요.' };
    } finally {
      setSaving(false);
    }
  }, []);

  return { prefill, doc, ready, saving, create };
}
