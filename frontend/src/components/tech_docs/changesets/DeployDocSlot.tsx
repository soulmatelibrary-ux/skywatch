// 묶음 자세히 레일 아래 세 칸 중 하나 (작업 024 2-4): 계획 / 결과 MM-DD / 2주 확인 MM-DD.
// 문서 있음 = 카드(제목 + 열기), 없음 = 점선 놓기 칸 "여기에 놓기 [고르기]" + (결과·2주) [문서 없이 완료](확인창 없이 바로).
import type { DeployDoc } from '../../../types/deploySet';
import { useFileDrop } from '../../../hooks/useFileDrop';
import { pickFiles } from '../../../utils/pickFiles';
import { BTN_SM, LINK, MUTED, STRONG, SUB_BOX } from './csStyles';

interface Props {
  title: string;
  sub?: string;
  docs: DeployDoc[];
  na?: boolean;
  mark?: { at: string; name: string | null } | null;
  onMark?: () => void;
  onUnmark?: () => void;
  onOpenDoc: (techDocId: number) => void;
  onUnlink: (techDocId: number) => void;
  onFiles: (files: File[]) => void;
}

const DZ = 'flex flex-1 flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 rounded-lg border-[1.5px] border-dashed p-2 text-[12.5px] v2:rounded-md';

export function DeployDocSlot({ title, sub, docs, na, mark, onMark, onUnmark, onOpenDoc, onUnlink, onFiles }: Props) {
  const drop = useFileDrop(onFiles);
  const live = docs.filter(d => !d.doc_deleted);
  let inner;
  if (na) {
    inner = <div className={`${DZ} border-dotted border-slate-400 bg-white dark:border-slate-600 dark:bg-slate-900 v2:bg-[var(--v2-panel)] ${MUTED}`}>없음</div>;
  } else if (live.length) {
    inner = (
      <div className="flex flex-col gap-1.5">
        {live.map(d => (
          <div key={d.tech_doc_id} className="flex min-w-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12.5px] dark:border-slate-700 dark:bg-slate-900 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
            <button type="button" onClick={() => onOpenDoc(d.tech_doc_id)} title={d.title ?? ''} className={`min-w-0 flex-1 truncate text-left font-semibold hover:underline ${STRONG}`}>{d.title || '제목 없음'}</button>
            <button type="button" onClick={() => onOpenDoc(d.tech_doc_id)} className={`${LINK} shrink-0 text-[11.5px] font-bold`}>열기</button>
            <button type="button" onClick={() => onUnlink(d.tech_doc_id)} aria-label="묶음에서 빼기" title="묶음에서 빼기(문서는 남음)" className={`shrink-0 px-1 text-[14px] leading-none hover:text-red-700 dark:hover:text-red-300 ${MUTED}`}>×</button>
          </div>
        ))}
      </div>
    );
  } else if (mark) {
    inner = (
      <div className={`flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-blue-600 bg-blue-50 px-2.5 py-1.5 text-[12.5px] font-semibold text-blue-700 dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-300 v2:rounded-md`}>
        문서 없이 완료 · {mark.at.slice(5, 10)} {mark.name ?? ''}
        {onUnmark && <button type="button" onClick={onUnmark} className={`${LINK} ml-auto text-[12px]`}>되돌리기</button>}
      </div>
    );
  } else {
    inner = (
      <div className={`${DZ} ${drop.over ? 'border-blue-600 bg-blue-50 dark:border-sky-400 dark:bg-sky-500/15' : 'border-slate-400 bg-white dark:border-slate-600 dark:bg-slate-900 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]'} ${MUTED}`}>
        여기에 놓기
        <button type="button" onClick={() => void pickFiles().then(f => f.length && onFiles(f))} className={BTN_SM}>고르기</button>
        {onMark && <button type="button" onClick={onMark} className={LINK}>문서 없이 완료</button>}
      </div>
    );
  }
  return (
    <div {...(na ? {} : drop.props)} className={`flex min-h-[96px] flex-col gap-1.5 p-2.5 ${SUB_BOX}`}>
      <span className={`flex items-center gap-1.5 text-[13px] font-bold ${STRONG}`}>{title}{sub && <small className={`text-[12px] font-medium tabular-nums ${MUTED}`}>{sub}</small>}</span>
      {inner}
    </div>
  );
}
