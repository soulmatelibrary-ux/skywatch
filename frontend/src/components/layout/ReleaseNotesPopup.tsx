// 변경 내역(패치 공지) 창 (작업 020) — 앱 틀(기존·새 화면)에 한 번 둔다. 보기 창(팝업 페이지)에는 없다.
import { useEffect, useRef, type KeyboardEvent } from 'react';
import { useReleaseNotes } from '../../hooks/useReleaseNotes';
import { V2_PRIMARY } from '../common/v2Styles';
import { XIcon } from '../icons';
import { ReleaseNoteView } from './ReleaseNoteView';
import { ReleaseNotesHistory } from './ReleaseNotesHistory';

const FOCUSABLE = 'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function ReleaseNotesPopup() {
  const rn = useReleaseNotes();
  const boxRef = useRef<HTMLDivElement>(null);

  // 열면 창으로 포커스, 닫으면 원래 자리로 돌려준다
  useEffect(() => {
    if (!rn.isOpen) return;
    const before = document.activeElement as HTMLElement | null;
    boxRef.current?.focus();
    return () => { before?.focus?.(); };
  }, [rn.isOpen]);

  // [최신 내용 보기]처럼 누른 버튼이 사라지면 포커스가 창 밖으로 빠진다 → 창 상자로 되돌려 Esc·Tab 이 계속 동작하게.
  // 보는 공지·불러오기 상태가 바뀔 때만 보고(작업 023), 포커스가 다른 창(dialog) 안에 있으면 빼앗지 않는다
  const { isOpen, target, noteLoading } = rn;
  useEffect(() => {
    const box = boxRef.current;
    if (!isOpen || !box) return;
    const active = document.activeElement;
    if (box.contains(active)) return;
    const other = active instanceof Element ? active.closest('[role="dialog"]') : null;
    if (other && other !== box) return;
    box.focus();
  }, [isOpen, target, noteLoading]);

  if (!rn.isOpen) return null;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') { e.stopPropagation(); rn.close(); return; }
    if (e.key !== 'Tab' || !boxRef.current) return;
    const list = Array.from(boxRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (!list.length) return;
    const first = list[0], last = list[list.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === boxRef.current)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
  };

  const isPast = !!rn.target && rn.target !== rn.latestDate;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4" onKeyDown={onKeyDown}
      onMouseDown={e => { if (e.target === e.currentTarget) e.preventDefault(); }}>
      <div ref={boxRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="sw-release-title"
        className="flex max-h-[min(86vh,780px)] w-full max-w-[620px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl outline-none dark:border-slate-700 dark:bg-[#1e293b] v2:rounded-lg v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
        <header className="flex items-start gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-700 v2:border-[var(--v2-line-soft)]">
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]">
              <span>{isPast ? '지난 변경 내역' : '새로 바뀐 내용'}</span>
              {rn.target && <time dateTime={rn.target} className="tabular-nums">{rn.target.replaceAll('-', '. ')}</time>}
            </p>
            <h2 id="sw-release-title" className="mt-1 text-[18px] font-bold leading-snug text-slate-800 dark:text-slate-100 v2:text-[var(--v2-text)]">
              {rn.note?.title ?? '변경 내역'}
            </h2>
          </div>
          <button type="button" onClick={rn.close} aria-label="변경 내역 닫기" title="닫기 (Esc)"
            className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100 v2:hover:bg-[var(--v2-hover)]">
            <XIcon size={16} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <ReleaseNoteView rn={rn} />
          {rn.items.length > 1 && (
            <ReleaseNotesHistory items={rn.items} current={rn.target} onSelect={d => rn.select(d)} />
          )}
        </div>

        <footer className="flex items-center gap-3 border-t border-slate-200 px-5 py-3 dark:border-slate-700 v2:border-[var(--v2-line-soft)]">
          <p className="flex-1 text-[12px] text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]">
            상단 바 [변경 내역] 버튼으로 언제든 다시 볼 수 있습니다.
          </p>
          {isPast && (
            <button type="button" onClick={() => rn.select(null)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700 v2:rounded-md v2:border-[var(--v2-line)] v2:hover:bg-[var(--v2-hover)]">
              최신 내용 보기
            </button>
          )}
          <button type="button" onClick={rn.close}
            className={`rounded-lg bg-blue-600 px-5 py-1.5 text-[13px] font-semibold text-white transition hover:bg-blue-700 ${V2_PRIMARY}`}>
            확인
          </button>
        </footer>
      </div>
    </div>
  );
}
