// 배포 묶음 배지·칩 (작업 024 2-1): 상태 배지 · 종류 칩 · 근거 칩(있음 = 누르면 문서, 없음 = 누르면 올리기, 해당 없음).
// 상태는 색 + 글자로 말한다. 짝 클래스는 CLAUDE.md 13장.
import { useEffect, useId, useRef, useState, type MouseEvent } from 'react';
import { useEscLayer } from '../../../hooks/useEscLayer';
import type { DeployKind, DeployStatusInfo } from '../../../types/deploySet';
import { KIND_LONG, KIND_SHORT, statusText } from '../../../utils/deployStatus';

const BADGE = 'inline-flex h-[20px] shrink-0 items-center whitespace-nowrap rounded-md px-1.5 text-[11.5px] font-semibold';
const OUTLINE = 'border border-slate-500 text-slate-700 dark:border-slate-400 dark:text-slate-200 v2:border-[var(--v2-muted)] v2:text-[var(--v2-text)]';
const STATUS_CLS: Record<string, string> = {
  plan: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 v2:bg-[var(--v2-sub)] v2:text-[var(--v2-text)]',
  applied: 'bg-blue-50 text-blue-700 dark:bg-sky-500/15 dark:text-sky-300 v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]',
  soon: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  late: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  done: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  na: OUTLINE,
  legacy: `${OUTLINE} border-dashed`,
  cancelled: `${OUTLINE} line-through`,
};

export function DeployStatusBadge({ s }: { s: DeployStatusInfo }) {
  return <span className={`${BADGE} tabular-nums ${STATUS_CLS[s.status] ?? STATUS_CLS.plan}`}>{statusText(s)}</span>;
}

export function DeployKindChip({ kind, long }: { kind: DeployKind; long?: boolean }) {
  return <span className={`${BADGE} font-bold ${OUTLINE}`}>{long ? KIND_LONG[kind] : KIND_SHORT[kind]}</span>;
}

const CHIP = 'relative inline-flex h-[22px] shrink-0 items-center whitespace-nowrap rounded px-[7px] text-[12px] transition v2:rounded';
const HAS = `${CHIP} border border-blue-600 bg-blue-50 font-bold text-blue-700 hover:bg-blue-600 hover:text-white dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-400 dark:hover:text-slate-950 v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)] v2:hover:bg-[var(--v2-accent)] v2:hover:text-[var(--v2-accent-text)]`;
const NONE = `${CHIP} border border-dashed border-slate-500 font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-400 dark:text-slate-400 dark:hover:bg-slate-800 v2:border-[var(--v2-muted)] v2:text-[var(--v2-muted)] v2:hover:bg-[var(--v2-hover)]`;
const MARK = `${CHIP} border border-dashed border-blue-600 bg-blue-50 font-bold text-blue-700 dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-300 v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]`;
const NA = `${CHIP} border border-dotted border-slate-500 font-medium text-slate-600 line-through dark:border-slate-400 dark:text-slate-400 v2:border-[var(--v2-muted)] v2:text-[var(--v2-muted)]`;

interface ChipProps {
  label: string;
  /** "적용 결과" 등 — 말풍선·화면 읽기 */
  what: string;
  docs: { tech_doc_id: number; title: string | null }[];
  na?: boolean;
  /** 문서 없이 완료로 표시됨(문서가 없을 때만 보임) */
  marked?: boolean;
  onOpenDoc: (techDocId: number) => void;
  /** 없음 칩을 누르면(파일 고르기 → 올리기). 없으면 누를 수 없음 */
  onMissing?: () => void;
}

const OPEN_EVENT = 'sw-evidence-open';

/** 문서가 여럿인 근거 칩: 누르면 작은 목록. 바깥 누르기·Esc 로 닫히고, 한 번에 하나만 열린다(리뷰 F10) */
function EvidenceList({ label, what, docs, onOpenDoc }: Pick<ChipProps, 'label' | 'what' | 'docs' | 'onOpenDoc'>) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const me = useId();
  useEscLayer(() => setOpen(false), open);
  useEffect(() => {
    if (!open) return undefined;
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const other = (e: Event) => { if ((e as CustomEvent<string>).detail !== me) setOpen(false); };
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener(OPEN_EVENT, other);
    return () => { document.removeEventListener('pointerdown', outside, true); window.removeEventListener(OPEN_EVENT, other); };
  }, [open, me]);
  const toggle = (e: MouseEvent) => {
    e.stopPropagation();
    if (!open) window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: me }));
    setOpen(v => !v);
  };
  return (
    <span ref={box} className="relative inline-flex">
      <button type="button" className={HAS} onClick={toggle} aria-expanded={open}
        title={`${what} 문서 ${docs.length}개`} aria-label={`${what} 문서 ${docs.length}개 목록`}>{label}</button>
      {open && (
        <span className="absolute right-0 top-[26px] z-20 flex min-w-[220px] max-w-[320px] flex-col rounded-lg border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-800 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
          {docs.map(d => (
            <button key={d.tech_doc_id} type="button" onClick={e => { e.stopPropagation(); setOpen(false); onOpenDoc(d.tech_doc_id); }}
              className="truncate rounded px-2 py-1 text-left text-[12.5px] text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700 v2:text-[var(--v2-text)] v2:hover:bg-[var(--v2-hover)]">
              {d.title || '제목 없음'}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}

/** 근거 칩: 문서 하나면 바로 열고, 여러 개면 작은 목록을 펼친다 */
export function EvidenceChip({ label, what, docs, na, marked, onOpenDoc, onMissing }: ChipProps) {
  if (na) return <span className={NA} title={`${what} 해당 없음`} aria-label={`${what} 해당 없음`}>{label}</span>;
  if (!docs.length && marked) return <span className={MARK} title={`${what} 문서 없이 완료`} aria-label={`${what} 문서 없이 완료`}>{label} ✓</span>;
  if (!docs.length) {
    return onMissing
      ? <button type="button" className={NONE} title={`${what} 문서 없음, 올리기`} aria-label={`${what} 문서 없음, 올리기`}
          onClick={e => { e.stopPropagation(); onMissing(); }}>{label}</button>
      : <span className={NONE} title={`${what} 문서 없음`}>{label}</span>;
  }
  if (docs.length > 1) return <EvidenceList label={label} what={what} docs={docs} onOpenDoc={onOpenDoc} />;
  return (
    <button type="button" className={HAS} onClick={e => { e.stopPropagation(); onOpenDoc(docs[0].tech_doc_id); }}
      title={`${what} 문서 열기: ${docs[0].title ?? ''}`} aria-label={`${what} 문서 열기`}>{label}</button>
  );
}
