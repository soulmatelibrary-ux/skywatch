// 2주 표시 (작업 024 2-1, 결정 3 = 화면 안만): "2주 지남 1 · 이번 주 1 [보기]". 둘 다 0 이면 없음.
import type { DeployYear } from '../../../types/deploySet';

interface Props {
  due: DeployYear['due'];
  /** 지난 것 1건이면 그 묶음, 여러 건이면 "2주 지남" 거르기 */
  onShow: () => void;
}

export function DueSummary({ due, onShow }: Props) {
  const late = due.late.length;
  const soon = due.soon.length;
  if (!late && !soon) return null;
  const text = [late ? `2주 지남 ${late}` : '', soon ? `이번 주 ${soon}` : ''].filter(Boolean).join(' · ');
  const tone = late
    ? 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300'
    : 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300';
  return (
    <span role="status" className={`inline-flex h-[28px] items-center gap-1.5 rounded-lg pl-2.5 pr-1 text-[12.5px] font-bold tabular-nums v2:rounded-md ${tone}`}>
      {text}
      <button type="button" onClick={onShow}
        className="inline-flex h-[22px] items-center rounded-md border border-slate-300 bg-white px-2 text-[11.5px] font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:text-[var(--v2-text)]">
        보기
      </button>
    </span>
  );
}
