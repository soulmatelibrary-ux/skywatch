import { useCallback, useRef, useState } from 'react';
import { deploySetsApi } from '../services/api/deploySetsApi';
import type { ReviewResult } from '../types/changeSet';
import type { CommitResult, DeploySetInput, FileReadResult, UploadKind } from '../types/deploySet';
import { apiError } from '../utils/changeSetFormat';
import { noKey } from '../utils/committeeNo';
import { broadcastChangeSet } from './useChangeSetList';

export type UploadState = 'reading' | 'ready' | 'bad' | 'saving' | 'done' | 'failed';
export interface UploadRow {
  key: string; file: File; state: UploadState; read: FileReadResult | null; error: string | null;
  kind: UploadKind; doc_no: string; title: string; meeting_date: string; result?: CommitResult; review_result: string;  // '' = 없음, 심의 결과 문서만 보냄(작업 035)
}
/** 묶음·건이 정해진 채로 연 올리기(근거 칩 "없음" 등) */
export interface UploadPreset { deploySetId?: number; changeSetId?: number; kind?: UploadKind; label?: string }
/** ③ 배포일: 있는 묶음 번호들 + 새로 만들 묶음들 */
export interface DeployTarget { ids: number[]; creates: DeploySetInput[] }

const EXTS = ['hwpx', 'hwp', 'pdf', 'txt'];
let seq = 0;
export const isDeployKind = (k: UploadKind) => k === 'plan' || k === 'applied' || k === 'confirm';

/** 심의·배포 문서 올리기 (작업 024 2-2): 파일마다 미리 읽기(저장 없음) → 확인 → 한 파일씩 저장 */
export function useCommitteeUpload(preset?: UploadPreset) {
  const [rows, setRows] = useState<UploadRow[]>([]);
  const [busy, setBusy] = useState(false);
  const presetDeploy = preset?.deploySetId;
  const presetSet = preset?.changeSetId;
  const presetKind = preset?.kind;
  /** 이 시트에서 만든 묶음(다시 올리기는 새로 만들지 않고 이 번호를 쓴다 — 리뷰 F2). sig = 고른 배포일 */
  const created = useRef<{ sig: string; ids: number[] } | null>(null);
  const patch = useCallback((key: string, p: Partial<UploadRow>) => setRows(rs => rs.map(r => (r.key === key ? { ...r, ...p } : r))), []);

  const addFiles = useCallback((files: File[]) => {
    const added = files.map<UploadRow>(file => ({
      key: `f${++seq}`, file, state: 'reading', read: null, error: null, kind: presetKind ?? 'result', doc_no: '', title: '', meeting_date: '', review_result: '',
    }));
    setRows(rs => [...rs, ...added]);
    for (const r of added) {
      const ext = r.file.name.split('.').pop()?.toLowerCase() ?? '';
      if (!EXTS.includes(ext)) { patch(r.key, { state: 'bad', error: '올릴 수 없는 형식' }); continue; }
      deploySetsApi.readFile(r.file)
        .then(res => {
          const d = res.data.data;
          // 심의 건에 붙이는 올리기면 배포 문서 종류는 고를 수 없으니 심의 결과로(리뷰 F8)
          const kind = presetKind ?? (presetSet && isDeployKind(d.kind) ? 'result' : d.kind);
          patch(r.key, { state: 'ready', read: d, kind, doc_no: d.doc_no ?? '', meeting_date: d.meeting_date ?? '', review_result: d.review_result ?? '',
            title: d.title ?? (d.doc_no ? '' : r.file.name.replace(/\.[^.]+$/, '')) });
        })
        .catch(e => { const { detail } = apiError(e); patch(r.key, detail?.includes('형식') ? { state: 'bad', error: '올릴 수 없는 형식' } : { state: 'ready' }); });
    }
  }, [patch, presetKind, presetSet]);

  const removeRow = useCallback((key: string) => setRows(rs => rs.filter(r => r.key !== key)), []);
  /** 저장: (처음 한 번만) 새 묶음 만들기 → 심의 문서(번호 순) → 배포 문서. 실패한 줄만 남긴다.
   *  파일이 모두 실패하면 방금 만든 빈 묶음은 지운다. 성공·실패와 상관없이 다른 창에 알린다. */
  const commitAll = useCallback(async (target: DeployTarget) => {
    setBusy(true);
    const sig = JSON.stringify(target.creates), reuse = created.current?.sig === sig ? created.current.ids : null;
    const made: number[] = [];
    const ids = presetDeploy ? [presetDeploy] : [...target.ids, ...(reuse ?? [])];
    try {
      for (const c of presetDeploy || reuse ? [] : target.creates) made.push((await deploySetsApi.create(c)).data.data.id);
    } catch (e) {
      await Promise.allSettled(made.map(id => deploySetsApi.remove(id)));
      broadcastChangeSet();
      setBusy(false);
      return { ok: 0, total: rows.length, deployIds: [] as number[], warnings: [] as string[], error: apiError(e).detail ?? '배포일을 만들지 못했습니다.' };
    }
    if (made.length) { created.current = { sig, ids: made }; ids.push(...made); }
    const todo = rows.filter(r => r.state === 'ready' || r.state === 'failed')
      .sort((x, y) => Number(isDeployKind(x.kind)) - Number(isDeployKind(y.kind)) || noKey(x.doc_no).localeCompare(noKey(y.doc_no)));
    let ok = 0;
    const warnings = new Set<string>();
    for (const r of todo) {
      patch(r.key, { state: 'saving', error: null });
      try {
        const res = await deploySetsApi.commitFile(r.file, {
          kind: r.kind, doc_no: r.doc_no || null, title: r.title || null, meeting_date: r.meeting_date || null,
          submit_dept: r.read?.submit_dept ?? null, submit_date: r.read?.submit_date ?? null,
          review_result: r.kind === 'result' ? (r.review_result || null) as ReviewResult | null : null,
          change_set_id: presetSet ?? null, deploy_set_ids: ids,
        });
        ok += 1;
        if (res.data.data.warning) warnings.add(res.data.data.warning);
        patch(r.key, { state: 'done', result: res.data.data });
      } catch (e) {
        patch(r.key, { state: 'failed', error: apiError(e).detail ?? '올리지 못했습니다' });
      }
    }
    if (!ok && made.length) {   // 하나도 못 올렸으면 이번에 만든 빈 묶음은 남기지 않는다
      await Promise.allSettled(made.map(id => deploySetsApi.remove(id)));
      created.current = null;
    }
    broadcastChangeSet();
    setRows(rs => rs.filter(r => r.state !== 'done'));
    setBusy(false);
    return { ok, total: todo.length, deployIds: ids, warnings: [...warnings], error: null };
  }, [rows, patch, presetDeploy, presetSet]);

  return { rows, busy, addFiles, removeRow, patch, commitAll };
}
