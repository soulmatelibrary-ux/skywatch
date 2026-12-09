// 변경 건 대화상자 틀 + 건 삭제·문서 빼기 확인 (2-3). 막은 bg-slate-950/45, Esc 로 닫힘.
// 열면 안의 첫 입력(없으면 첫 버튼)에 포커스, Tab 은 대화상자 안에서만 돌고, 닫으면 연 자리로 포커스를 돌려준다.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { ChangeSetDetail, LinkedDoc } from '../../../types/changeSet';
import { BTN, PRIMARY, SUB_BOX, STRONG, TEXT } from './csStyles';

interface ShellProps {
  title: string;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
}

const FOCUSABLE = 'input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';
/** 겹쳐 연 대화상자는 맨 위 것만 Esc·Tab 을 받는다 */
const openStack: object[] = [];

export function DialogShell({ title, wide, onClose, children, footer }: ShellProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  // 연 자리는 첫 그리기 때 잡는다(자식의 autoFocus 가 effect 보다 먼저 포커스를 옮기므로)
  const [prev] = useState(() => document.activeElement as HTMLElement | null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  useEffect(() => {
    const me = {};
    openStack.push(me);
    const box = boxRef.current;
    // 보이는 것만(접힌 칸·hidden 안의 입력은 포커스할 수 없다)
    const visible = (sel: string) => Array.from(box?.querySelectorAll<HTMLElement>(sel) ?? []).filter(el => el.offsetParent !== null && !el.closest('[hidden]'));
    const items = () => visible(FOCUSABLE);
    if (box && !box.contains(document.activeElement)) {
      const first = visible('input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled])')[0];
      (first ?? items()[0] ?? box).focus();
    }
    const onKey = (e: KeyboardEvent) => {
      if (openStack[openStack.length - 1] !== me) return;
      if (e.key === 'Escape') { if (!e.defaultPrevented) closeRef.current(); return; }
      if (e.key !== 'Tab' || !box) return;
      const list = items();
      if (!list.length) { e.preventDefault(); return; }
      const at = list.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && at <= 0) { e.preventDefault(); list[list.length - 1].focus(); }
      else if (!e.shiftKey && (at === -1 || at === list.length - 1)) { e.preventDefault(); list[0].focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      openStack.splice(openStack.indexOf(me), 1);
      if (prev && prev.isConnected) prev.focus();
    };
  }, [prev]);

  return createPortal(
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-xs" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={boxRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className={`flex max-h-[92vh] w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl outline-none dark:border-slate-700 dark:bg-slate-800 v2:rounded-lg v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] ${wide ? 'max-w-[940px]' : 'max-w-[560px]'}`}>
        <h2 className={`shrink-0 border-b border-slate-200/80 bg-slate-50/70 px-5 py-3 text-[15.5px] font-bold dark:border-slate-700/80 dark:bg-slate-800/80 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] ${STRONG}`}>{title}</h2>
        <div className={`min-h-0 flex-1 overflow-y-auto px-5 py-4 text-[13.5px] leading-[1.6] ${TEXT}`}>{children}</div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-200/80 bg-slate-50/70 px-5 py-3 dark:border-slate-700/80 dark:bg-slate-800/80 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">{footer}</div>
      </div>
    </div>,
    document.body,
  );
}

/** 바뀌는 내용·지워지는 것을 보여 주는 상자 */
export function DiffBox({ children }: { children: ReactNode }) {
  return <div className={`${SUB_BOX} px-3 py-2 text-[13px] leading-[1.7]`}>{children}</div>;
}

export function DeleteSetDialog({ d, label, onCancel, onConfirm }: { d: ChangeSetDetail; label: string; onCancel: () => void; onConfirm: () => void }) {
  return (
    <DialogShell title="변경 건을 삭제합니다" onClose={onCancel}
      footer={<>
        <button type="button" onClick={onCancel} className={BTN}>그만두기</button>
        <button type="button" onClick={onConfirm} className="inline-flex h-[32px] items-center rounded-lg bg-red-600 px-3.5 text-[12.5px] font-semibold text-white hover:bg-red-700">변경 건 삭제</button>
      </>}>
      <p className="mb-2.5"><b className={STRONG}>{label} {d.title}</b></p>
      <DiffBox>
        지워지는 것: 이 건, 변경 줄 {d.rows.length}줄{d.rows.length > 0 && '(항목 이력에서도 빠짐)'}<br />
        그대로 남는 것: 연결된 문서 {d.docs.length}개와 첨부파일 (관제시스템 문서에 그대로)
      </DiffBox>
    </DialogShell>
  );
}

export function UnlinkDocDialog({ doc, onCancel, onConfirm }: { doc: LinkedDoc; onCancel: () => void; onConfirm: () => void }) {
  return (
    <DialogShell title="이 건에서 문서를 뺍니다" onClose={onCancel}
      footer={<>
        <button type="button" onClick={onCancel} className={BTN}>그만두기</button>
        <button type="button" onClick={onConfirm} className={PRIMARY}>문서 빼기</button>
      </>}>
      <p className="mb-2.5">TD {doc.tech_doc_id} "{doc.title || '제목 없음'}"</p>
      <DiffBox>문서와 첨부는 지워지지 않고, 이 건과의 연결만 끊습니다.</DiffBox>
    </DialogShell>
  );
}
