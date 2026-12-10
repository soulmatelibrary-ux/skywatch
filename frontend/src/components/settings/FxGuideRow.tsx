// 관리 → 상단 바 효과 "효과 안내·미리 보기" 묶음 틀과 한 줄 (작업 031) — 아이콘 | 이름·날짜·언제 문장 | [미리 보기]. 미리 보기 띠는 줄 바로 아래.
import type { ReactNode } from 'react';
import { V2_PANEL } from '../common/v2Styles';
import { FxIcon } from '../fx/FxIcons';

const MUTED = 'text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]';
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-sky-400 v2:focus-visible:ring-[var(--v2-accent)]';
const HEAD = `flex min-h-[40px] items-center gap-2 bg-slate-50 px-4 text-[13px] font-semibold text-slate-700 dark:bg-[#0f172a] dark:text-slate-200 v2:bg-[var(--v2-sub)] v2:text-[var(--v2-text)]`;
const BTN_SM = `min-h-[30px] whitespace-nowrap rounded-md border bg-white px-3 text-[12px] font-semibold hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 v2:bg-[var(--v2-panel)] v2:hover:bg-[var(--v2-hover)] ${FOCUS}`;
/** 평소 / 재생 중 (테두리·글자색만 바꿔 끼운다 — 같은 속성 클래스가 겹치지 않게) */
const BTN_OFF = 'border-slate-300 text-slate-700 dark:border-slate-600 dark:text-slate-200 v2:border-[var(--v2-line)] v2:text-[var(--v2-text)]';
const BTN_ON = 'border-blue-600 text-blue-700 dark:border-sky-400 dark:text-sky-300 v2:border-[var(--v2-accent)] v2:text-[var(--v2-accent)]';

interface GroupProps {
  title: string;
  /** 줄 수 (머리에 표시) */
  count?: number;
  /** 접혀 있어도 머리에 보이는 아이콘 줄 */
  icons?: string[];
  text: string;
  /** 있으면 <details> 로 접기(처음 닫힘) */
  collapsible?: boolean;
  children: ReactNode;
}

export function FxGuideGroup({ title, count, icons, text, collapsible, children }: GroupProps) {
  const head = (
    <>
      {collapsible && (
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-90">
          <path d="M4 2.5 7.5 6 4 9.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      <span>{title}</span>
      {count !== undefined && <span className={`tabular-nums font-normal ${MUTED}`}>{count}</span>}
      {icons && <span className="ml-1 flex items-center gap-1 max-[720px]:hidden">{icons.map(c => <FxIcon key={c} code={c} size={16} />)}</span>}
    </>
  );
  const body = <><p className={`px-4 pb-2 pt-1 text-[12px] leading-[18px] ${MUTED}`}>{text}</p>{children}</>;
  const box = `mt-3 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 ${V2_PANEL}`;
  if (!collapsible) return <section className={box}><div className={HEAD}>{head}</div>{body}</section>;
  return (
    <details className={`group ${box}`}>
      <summary className={`${HEAD} cursor-pointer list-none [&::-webkit-details-marker]:hidden ${FOCUS}`}>{head}</summary>
      {body}
    </details>
  );
}

interface RowProps {
  icons: string[];
  name: string;
  /** 1줄째 날짜 */
  when?: string;
  /** 2줄째 "언제" 문장 */
  text: ReactNode;
  /** 버튼 대신 글자 (현충일) */
  note?: string;
  /** 버튼 문구 (재생 중엔 [멈추기]) */
  btn?: string;
  playing?: boolean;
  onToggle?: () => void;
  /** 펼친 미리 보기 띠 */
  children?: ReactNode;
}

export function FxGuideRow({ icons, name, when, text, note, btn = '미리 보기', playing = false, onToggle, children }: RowProps) {
  return (
    <div className="border-t border-slate-100 dark:border-slate-700 v2:border-[var(--v2-line-soft)]">
      <div className="grid min-h-[48px] grid-cols-[30px_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-2">
        <span className="grid h-[30px] w-[30px] place-items-center">{icons.map(c => <FxIcon key={c} code={c} size={icons.length > 1 ? 14 : 18} />)}</span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline">
            <span className="text-[13px] font-semibold">{name}</span>
            {when && <span className={`ml-2 text-[12px] tabular-nums ${MUTED}`}>{when}</span>}
          </div>
          <div className={`text-[12px] leading-[18px] ${MUTED}`}>{text}</div>
        </div>
        {note
          ? <span className={`max-w-[160px] text-right text-[12px] ${MUTED}`}>{note}</span>
          : (
            <button type="button" onClick={onToggle} aria-pressed={playing} aria-label={`${name} 미리 보기`}
              className={`${BTN_SM} ${playing ? BTN_ON : BTN_OFF}`}>
              {playing ? '멈추기' : btn}
            </button>
          )}
      </div>
      {children}
    </div>
  );
}
