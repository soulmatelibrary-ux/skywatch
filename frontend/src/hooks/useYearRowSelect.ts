// 배포 1년 보기 두 칸(넓은 창)에서 줄 고르기: 줄을 한 번 누르면 펼치고 오른쪽에 자세히를 연다.
// 오른쪽에 보이는 묶음·심의 건의 줄을 "선택" 으로 표시하고, Esc 로 오른쪽 칸을 닫는다.
// 자세히 위 [‹ 이전] [다음 ›] 는 목록 화면 순서(거르기 반영)로 옮겨 간다(작업 032).
import type { RefObject } from 'react';
import type { DeployRow, DeployYear } from '../types/deploySet';
import { yearRowKey, yearRowOrder } from '../utils/deployStatus';
import type { ChangeSetWorkspace } from './useChangeSetWorkspace';
import { useEscLayer } from './useEscLayer';

/** 글을 적는 중이거나 작은 창(대화상자)이 떠 있으면 Esc 를 칸 닫기로 쓰지 않는다 — 그쪽이 Esc 를 받게 */
const busyKeys = () => {
  if (document.querySelector('[role="dialog"], [role="alertdialog"], [aria-modal="true"]')) return true;
  const el = document.activeElement;
  return el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
};

export interface RowNav { pos: number; total: number; prev?: () => void; next?: () => void }

export function useYearRowSelect(ws: ChangeSetWorkspace, data: DeployYear | null, busy: boolean, detailOpen: boolean,
  detailRef: RefObject<HTMLElement | null>) {
  const { pane, yearNarrow: narrow, yearOpenKey: openKey, setYearOpenKey: setOpenKey } = ws;

  /** 오른쪽 칸에 이 줄의 묶음(또는 이 줄에 든 심의 건)이 보이는 중 */
  const shows = (r: DeployRow) => {
    if (pane?.k === 'deploy') return r.id === pane.id;
    if (pane?.k === 'set') return r.items.some(s => s.id === pane.id);
    return false;
  };
  const isSelected = (r: DeployRow) => !narrow && shows(r);

  /** 줄의 자세히 열기(묶음, 묶음 없는 예전 기록은 첫 심의 건). 작성 중 확인에서 취소하면 펼침도 그대로 */
  const openRow = (r: DeployRow) => {
    const ok = r.id ? ws.openDeploy(r.id) : r.items[0] ? ws.openSet(r.items[0].id) : false;
    if (ok) setOpenKey(yearRowKey(r));
  };

  /** 좁은 창·올리는 중·열 것 없는 줄 = 펼침만. 넓은 창 = 펼치고 자세히. 이미 고른 줄을 다시 누르면 펼침만 접는다 */
  const onRow = (key: string, r: DeployRow) => {
    if (narrow || busy || (!r.id && !r.items.length)) { setOpenKey(o => (o === key ? null : key)); return; }
    if (openKey === key && isSelected(r)) { setOpenKey(null); return; }
    openRow(r);
  };

  const order = data ? yearRowOrder(data, ws.yearFilters).filter(r => r.id || r.items.length) : [];
  const at = order.findIndex(shows);
  const nav: RowNav | null = at < 0 ? null : {
    pos: at + 1, total: order.length,
    prev: at > 0 ? () => openRow(order[at - 1]) : undefined,
    next: at < order.length - 1 ? () => openRow(order[at + 1]) : undefined,
  };

  useEscLayer(() => {
    if (busyKeys()) return false;
    ws.toList();
    return true;
  }, !narrow && detailOpen, detailRef);

  return { isSelected, onRow, nav };
}
