import { readerFeatures } from './popupGeometry';

/** 변경 건 하나를 반쪽 창으로 연다 (작업 014). 새 화면은 화면 반쪽 크기로 왼쪽/오른쪽 번갈아 */
export function openChangeSetPopup(id: number) {
  const features = readerFeatures('popup_change_set_view', {
    width: 960, height: 860,
    left: Math.round((screen.width - 960) / 2),
    top: Math.round((screen.height - 860) / 2),
  });
  window.open(`/tech-docs/change-sets/${id}`, `change_set_${id}`, features);
}

/** 배포 묶음 하나를 반쪽 창으로 연다 (작업 024). 변경 건 반쪽 창과 같은 크기·번갈아 열기 */
export function openDeploySetPopup(id: number) {
  const features = readerFeatures('popup_deploy_set_view', {
    width: 960, height: 860,
    left: Math.round((screen.width - 960) / 2),
    top: Math.round((screen.height - 860) / 2),
  });
  window.open(`/tech-docs/deploy-sets/${id}`, `deploy_set_${id}`, features);
}

/** 관제시스템 문서 창에서 문서 하나를 연다 (반쪽 창 등 다른 창에서 "문서 열기") */
export function openTechDocWindow(docId: number) {
  openTechDocsAt(`view=docs&id=${docId}`);
}

/** 관제시스템 문서 창의 변경 건 보기에서 대상 이력을 연다 (반쪽 창에서 대상 이름) */
export function openTargetHistoryWindow(kind: string, name: string) {
  openTechDocsAt(`view=sets&target=${encodeURIComponent(`${kind}|${name}`)}`);
}

function openTechDocsAt(query: string) {
  let b = { width: 1200, height: 850, left: -1, top: -1 };
  try { const s = localStorage.getItem('techDocPopupBounds'); if (s) b = { ...b, ...JSON.parse(s) }; } catch { /* 기본값 */ }
  const w = Math.max(600, b.width);
  const h = Math.max(400, b.height);
  const left = b.left >= 0 ? Math.min(b.left, screen.width - w) : Math.round((screen.width - w) / 2);
  const top = b.top >= 0 ? Math.min(b.top, screen.height - h) : Math.round((screen.height - h) / 2);
  window.open(`/tech-docs-popup?${query}`, 'techDocs', `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`);
}

/** PR 버전 검증의 그 버전을 새 창으로 (베이스 버전 연결) */
export function openPrBatch(batchId: number) {
  window.open(`/pr-batches?batchId=${batchId}`, '_blank');
}
