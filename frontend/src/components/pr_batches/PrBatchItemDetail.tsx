import type { PrBatchItem } from '../../types/prBatch';
import { RichContentView } from '../common/RichContentView';

// PR 등록 탭 펼침: PR 의 구체적인 내용만 보여 준다. 시험확인서(시험방법·결과)는 '검증·결과' 탭에서 본다.
export function PrBatchItemDetail({ item }: { item: PrBatchItem }) {
  const blocks = [
    ['합의된 수정 내용', item.agreed_content],
    ['실제 수정 내용', item.actual_fix],
    // 엑셀로 등록한 PR 은 개별 PR 내용과 수정 내용이 같아서 한 번만 보여 준다.
    ['PR 상세 내용', item.issue_content && ![item.actual_fix, item.agreed_content].some(v => (v ?? '').trim() === item.issue_content!.trim()) ? item.issue_content : null],
  ].filter((block): block is [string, string] => Boolean(block[1]?.trim()));

  if (!blocks.length) {
    return (
      <p className="border-t border-slate-200/75 bg-slate-50/60 px-3.5 py-2.5 text-[12px] text-slate-500 dark:border-slate-700/80 dark:bg-slate-800/40 dark:text-slate-400 v2:border-[var(--v2-line-soft)] v2:bg-[var(--v2-bg)]">
        입력된 PR 내용이 없습니다. 개별 PR 을 연결하면 상세 내용이 여기에 표시됩니다.
      </p>
    );
  }
  return (
    <div className="grid gap-3 border-t border-slate-200/75 bg-slate-50/60 px-3.5 py-3 @2xl:grid-cols-2 dark:border-slate-700/80 dark:bg-slate-800/40 v2:border-[var(--v2-line-soft)] v2:bg-[var(--v2-bg)]">
      {blocks.map(([label, text]) => (
        <div key={label} className="min-w-0">
          <p className="mb-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">{label}</p>
          <RichContentView content={text} className="break-words text-[12.5px] text-slate-700 dark:text-slate-200" />
        </div>
      ))}
    </div>
  );
}
