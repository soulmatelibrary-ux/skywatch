// 단계 절 한 칸 — 메인화면(일지 상세 등) 섹션 제목(사각 포인트 점 + 제목 + 우측 액션)과 통일
import type { ReactNode } from 'react';
import { MUTED, STRONG } from './csStyles';

interface Props {
  id?: string;
  title: string;
  note?: string;
  actions?: ReactNode;
  children: ReactNode;
  first?: boolean;
}

export function StageSection({ id, title, note, actions, children, first }: Props) {
  return (
    <section id={id} className={first ? 'mt-2' : 'mt-5 scroll-mt-2 border-t border-slate-200/90 pt-4 dark:border-slate-700/85 v2:border-[var(--v2-line)]'}>
      <div className="mb-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <span className="h-[7px] w-[7px] shrink-0 rounded-xs bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]" />
        <h3 className={`text-[14.5px] font-bold ${STRONG}`}>{title}</h3>
        {note && <span className={`text-[12px] ${MUTED}`}>{note}</span>}
        <span className="flex-1" />
        {actions && <div className="flex flex-wrap items-center gap-1.5">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

/** 절 안 작은 제목 ("작업 내용", "변경 줄") */
export function SubHead({ title, note, actions }: { title: string; note?: string; actions?: ReactNode }) {
  return (
    <div className={`mb-2 mt-2 flex flex-wrap items-center gap-2 text-[13px] font-bold ${STRONG}`}>
      {title}
      {note && <span className={`text-[12px] font-normal ${MUTED}`}>{note}</span>}
      <span className="flex-1" />
      {actions && <div className="flex flex-wrap items-center gap-1.5">{actions}</div>}
    </div>
  );
}
