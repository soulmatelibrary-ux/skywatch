import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

/** 변경 건 보기 오른쪽 칸: 건 상세 / 대상 이력(?target=종류|이름) / 적응자료 버전 모아 보기 */
export type ChangeSetPane =
  | { k: 'set'; id: number }
  | { k: 'target'; kind: string; name: string }
  | { k: 'version'; version: string }
  | { k: 'deploy'; id: number };

/** 돌아가기 링크 글 (2-3): 이전 칸 종류에 따라 */
export const BACK_LABEL: Record<ChangeSetPane['k'], string> = { set: '이전 건으로', target: '대상 이력으로', version: '버전 모아 보기로', deploy: '배포 묶음으로' };

export function paneFromParams(params: URLSearchParams): ChangeSetPane | null {
  const deploy = Number(params.get('deploy'));   // 작업 024: ?view=sets&deploy=5
  if (deploy > 0) return { k: 'deploy', id: deploy };
  const t = params.get('target');
  if (!t) return null;
  const at = t.indexOf('|');
  const kind = at >= 0 ? t.slice(0, at) : '';
  const name = at >= 0 ? t.slice(at + 1) : t;
  return name.trim() ? { k: 'target', kind: kind || '기타', name } : null;
}

const samePane = (a: ChangeSetPane | null, b: ChangeSetPane) => a != null && JSON.stringify(a) === JSON.stringify(b);

/** 오른쪽 칸 상태 + 뒤로 쌓기 + 새 건. leave = 작성·편집 중이면 묻기, ensureSets = 변경 건 보기로 바꾸기,
 *  onDocsSaved = 문서를 골라 만든 새 건을 저장했을 때(문서 보기 체크 풀기, 작업 033) */
export function useChangeSetPanes(leave: () => boolean, ensureSets: () => void, setDirty: (v: boolean) => void, onDocsSaved?: (docIds: number[]) => void) {
  const [params, setParams] = useSearchParams();
  const [pane, setPaneState] = useState<ChangeSetPane | null>(() => paneFromParams(params));
  /** docIds = 연결할 문서(빈 배열 = 문서 없이), 작업 033 여러 문서 */
  const [creating, setCreating] = useState<{ docIds: number[] } | null>(null);
  const [back, setBack] = useState<ChangeSetPane[]>([]);

  /** 주소의 ?target= 은 대상 이력일 때만 둔다(창을 다시 열어도 그 대상) */
  const hasTarget = params.has('target');
  const setPane = useCallback((next: ChangeSetPane | null) => {
    setPaneState(next);
    if (next?.k !== 'target' && !hasTarget) return;  // 주소를 바꿀 일이 없으면 건드리지 않는다(보기 전환과 겹치지 않게)
    setParams(prev => {
      const p = new URLSearchParams(prev);
      if (next?.k === 'target') p.set('target', `${next.kind}|${next.name}`); else p.delete('target');
      return p;
    }, { replace: true });
  }, [setParams, hasTarget]);

  /** push = 지금 칸을 뒤로 쌓기("‹ 대상 이력으로" 등). 지금 보고 있는 칸이면 묻지도 바꾸지도 않는다(편집 상태 유지).
   *  돌려주는 값 = 그 칸이 보이게 됐는지(작성 중 확인에서 취소하면 false) */
  const open = useCallback((next: ChangeSetPane, push = false) => {
    if (!creating && samePane(pane, next)) { ensureSets(); return true; }
    if (!leave()) return false;
    ensureSets();
    setBack(b => (push && pane ? [...b, pane] : []));
    setCreating(null);
    setPane(next);
    return true;
  }, [leave, ensureSets, pane, creating, setPane]);

  const openSet = useCallback((id: number, push = false) => open({ k: 'set', id }, push), [open]);
  const openTarget = useCallback((kind: string, name: string, push = false) => open({ k: 'target', kind, name }, push), [open]);
  const openVersion = useCallback((version: string, push = false) => open({ k: 'version', version }, push), [open]);
  const openDeploy = useCallback((id: number, push = false) => open({ k: 'deploy', id }, push), [open]);

  const goBack = useCallback(() => {
    const prev = back[back.length - 1];
    if (prev == null || !leave()) return;
    setBack(b => b.slice(0, -1));
    setPane(prev);
  }, [back, leave, setPane]);

  const startCreate = useCallback((docIds: number[]) => {
    if (creating && creating.docIds.join() === docIds.join()) { ensureSets(); return; }  // 같은 새 건 작성 중이면 그대로
    if (!leave()) return;
    ensureSets();
    setCreating({ docIds });
    setBack([]);
  }, [leave, ensureSets, creating]);

  const cancelCreate = useCallback(() => { setDirty(false); setCreating(null); }, [setDirty]);
  /** 960 폭 "‹ 목록으로" */
  const toList = useCallback(() => {
    if (!leave()) return;
    setCreating(null); setPane(null); setBack([]);
  }, [leave, setPane]);
  const created = useCallback((id: number, docIds: number[] = []) => {
    setDirty(false); setCreating(null); setPane({ k: 'set', id });
    if (docIds.length) onDocsSaved?.(docIds);
  }, [setDirty, setPane, onDocsSaved]);
  const deleted = useCallback(() => { setPane(null); setBack([]); }, [setPane]);
  /** 보기를 바꾸면 새 건 작성은 닫는다 */
  const closeCreate = useCallback(() => setCreating(null), []);

  return {
    pane, back, creating, selectedId: pane?.k === 'set' ? pane.id : null,
    backLabel: back.length ? BACK_LABEL[back[back.length - 1].k] : null,
    openSet, openTarget, openVersion, openDeploy, goBack, startCreate, cancelCreate, toList, created, deleted, closeCreate,
  };
}
