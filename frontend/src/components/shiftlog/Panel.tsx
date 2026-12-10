import type { ReactNode } from 'react';
import type { Phase } from '../../types/shiftLog';
import { V2_SEG_ON } from '../common/v2Styles';
import { SL_CARD, SL_PANEL_HEAD } from './shiftStyles';

export function Panel({ title, extra, children, className = '' }: { title: ReactNode; extra?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`overflow-clip ${SL_CARD} ${className}`}>
      <div className={SL_PANEL_HEAD}>
        {title}<span className="flex-1" />{extra}
      </div>
      {children}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-4 py-6 text-center text-[13px] text-slate-500 dark:text-slate-400">{children}</div>;
}

const month = (m: string) => Number(m.slice(5));

/** 장기 과제 단계 — 지난 단계는 초록, 현재 단계는 파랑. */
export function PhaseSteps({ phases, current }: { phases: Phase[]; current: number }) {
  if (!phases.length) return null;
  return (
    <div className="mt-1.5 flex gap-1">
      {phases.map((p, i) => (
        <span key={`${p.name}-${i}`} className={`flex flex-1 flex-col rounded-md px-1.5 py-0.5 text-center text-[11px] leading-tight ${
          i < current ? 'border border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300'
            : i === current ? `bg-blue-600 font-bold text-white dark:bg-sky-500 dark:text-slate-950 ${V2_SEG_ON}`
              : 'border border-slate-200/80 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'}`}>
          <b>{p.name}</b>
          <small className="opacity-80">{month(p.start_month)}{p.end_month !== p.start_month ? `~${month(p.end_month)}` : ''}월</small>
        </span>
      ))}
    </div>
  );
}
