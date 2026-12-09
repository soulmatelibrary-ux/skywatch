// 변경 줄 묶음 (2-13 C): 종류 요약 칩(누르면 그 종류만) · 동작 거르기 [전체|+ 추가|~ 변경|− 삭제](0 숨김) ·
// 종류별 접기(전체 8줄 이하는 펼침, 넘으면 접음, [모두 펼치기/접기]). 순서는 기본 종류 목록 순.
import { useState } from 'react';
import type { ChangeRow as Row, RowAction } from '../../../types/changeSet';
import { ACTION_KEYS, ACTIONS, sortKinds } from '../../../constants/changeTargets';
import { ChangeRow } from './ChangeRow';
import { BOX, LINK, MUTED, SEG_WRAP, STRONG, TEXT, segBtn } from './csStyles';

interface Props {
  rows: Row[];
  onEdit?: (row: Row) => void;
  onOpenTarget?: (kind: string, name: string) => void;
  /** 줄마다 근거 건 링크(버전 모아 보기) */
  evidence?: (row: Row) => { label: string; onClick: () => void } | null;
}

const counts = (rows: Row[]) => ACTION_KEYS.map(k => [k, rows.filter(r => r.action === k).length] as const).filter(([, n]) => n > 0);

export function ChangeRowGroups({ rows, onEdit, onOpenTarget, evidence }: Props) {
  const [pickedKind, setKind] = useState('');
  const [pickedAction, setAction] = useState<RowAction | ''>('');
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const kinds = sortKinds(rows.map(r => r.target_kind));
  // 고른 종류·동작의 줄이 (고치기·삭제로) 모두 사라지면 거르기를 푼 것으로 본다
  const kind = kinds.includes(pickedKind) ? pickedKind : '';
  const action = pickedAction && rows.some(r => r.action === pickedAction) ? pickedAction : '';
  // 화면 판단만 풀면 줄이 다시 생길 때 예전 거르기가 되살아나므로 상태도 비운다(그리는 중 조정 — effect 안 setState 대신)
  if (pickedKind && !kind) setKind('');
  if (pickedAction && !action) setAction('');
  const big = rows.length > 8;
  const isOpen = (k: string) => kind === k || (open[k] ?? !big);
  const setAll = (v: boolean) => setOpen(Object.fromEntries(kinds.map(k => [k, v])));

  const groups = kinds.filter(k => !kind || kind === k).map(k => {
    const list = rows.filter(r => r.target_kind === k && (!action || r.action === action));
    if (!list.length) return null;
    const expanded = isOpen(k);
    return (
      <div key={k} role="rowgroup">
        <button type="button" aria-expanded={expanded} onClick={() => setOpen(o => ({ ...o, [k]: !expanded }))}
          className={`flex w-full items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-[7px] text-left text-[13px] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:bg-slate-800 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] ${TEXT}`}>
          <span aria-hidden="true" className={`inline-block w-[10px] transition-transform ${expanded ? 'rotate-90' : ''} ${MUTED}`}>▸</span>
          <b className={`font-bold ${STRONG}`}>{k}</b>
          <span className="font-bold tabular-nums">{list.length}</span>
          <span className={`inline-flex gap-2 text-[12px] ${MUTED}`}>{counts(list).map(([a, n]) => <span key={a}>{ACTIONS[a].label} {n}</span>)}</span>
        </button>
        {expanded && list.map(r => <ChangeRow key={r.id} row={r} onEdit={onEdit} onOpenTarget={onOpenTarget} evidence={evidence?.(r)} />)}
      </div>
    );
  }).filter(Boolean);

  return (
    <>
      <div role="group" aria-label="대상 종류로 거르기" className="mb-2.5 flex flex-wrap items-center gap-1.5">
        {kinds.map(k => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(kind === k ? '' : k)}
            className={`rounded-full border px-2.5 py-0.5 text-[12px] transition ${kind === k
              ? 'border-blue-300 bg-blue-50 font-bold text-blue-700 dark:border-sky-400/50 dark:bg-sky-500/15 dark:text-sky-300 v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]'
              : `border-slate-200/90 bg-white hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 ${TEXT}`}`}>
            {k}<b className="ml-1 tabular-nums">{rows.filter(r => r.target_kind === k).length}</b>
          </button>
        ))}
        <span className="flex-1" />
        <span role="group" aria-label="동작으로 거르기" className={SEG_WRAP}>
          <button type="button" aria-pressed={!action} onClick={() => setAction('')} className={segBtn(!action)}>전체 {rows.length}</button>
          {counts(rows).map(([a, n]) => (
            <button key={a} type="button" aria-pressed={action === a} onClick={() => setAction(a)} className={segBtn(action === a)}>
              {ACTIONS[a].sign} {ACTIONS[a].label} {n}
            </button>
          ))}
        </span>
        {big && <button type="button" onClick={() => setAll(true)} className={LINK}>모두 펼치기</button>}
        {big && <button type="button" onClick={() => setAll(false)} className={LINK}>모두 접기</button>}
      </div>
      <div role="table" aria-label="변경 줄" className={`overflow-hidden ${BOX}`}>
        {groups.length ? groups : <p className={`px-3.5 py-3 text-[13px] ${MUTED}`}>고른 조건에 맞는 변경 줄이 없습니다.</p>}
      </div>
    </>
  );
}
