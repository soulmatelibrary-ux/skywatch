import { useState } from 'react';
import type { IssueComment } from '../../types/issue';
import { PR_INPUT, PR_PRIMARY, PR_SUB_BOX } from './PrSectionBar';

interface Props {
  comments: IssueComment[];
  onAdd: (content: string) => Promise<void>;
  onDelete?: (id: number) => Promise<void>;
}

function fmtDate(iso: string) {
  return iso.slice(0, 16).replace('T', ' ');
}

export function IssueCommentSection({ comments, onAdd, onDelete }: Props) {
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    const trimmed = text.trim();
    if (!trimmed) return;

    setSubmitting(true);
    try {
      await onAdd(trimmed);
      setText('');
    } catch {
      // 댓글 추가 실패는 상위 토스트에서 처리한다.
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="border-t border-slate-200/90 pt-4 dark:border-slate-700/85 v2:border-[var(--v2-line)]">
      <div className="mb-2 text-[12.5px] font-semibold text-slate-700 dark:text-slate-300">
        코멘트 내역
      </div>

      <div className="mb-3 max-h-60 space-y-2 overflow-y-auto">
        {comments.length === 0 && (
          <div className="py-1 text-[12px] text-slate-500 dark:text-slate-400">
            등록된 코멘트가 없습니다.
          </div>
        )}

        {comments.map(comment => (
          <div key={comment.id} className={`${PR_SUB_BOX} px-3.5 py-2.5`}>
            <div className="mb-1 flex items-center gap-2">
              <span className="text-[12px] font-semibold text-slate-700 dark:text-slate-200">
                {comment.created_by_name ?? '작성자 없음'}
              </span>
              {comment.is_certified && (
                <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25">
                  인증됨
                </span>
              )}
              <span className="ml-auto font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {fmtDate(comment.created_at)}
              </span>
              {onDelete && (
                <button
                  type="button"
                  onClick={() => { if (confirm('코멘트를 삭제하시겠습니까?')) void onDelete(comment.id); }}
                  className="rounded px-1 text-[11.5px] text-slate-500 transition hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-500/15 dark:hover:text-red-300"
                  title="코멘트 삭제"
                >
                  삭제
                </button>
              )}
            </div>
            <div className="whitespace-pre-wrap text-[12.5px] leading-relaxed text-slate-800 dark:text-slate-200">
              {comment.content}
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="코멘트를 입력하세요"
          rows={2}
          className={`h-auto flex-1 resize-none py-2 ${PR_INPUT}`}
        />
        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting || !text.trim()}
          className={`self-end ${PR_PRIMARY}`}
        >
          등록
        </button>
      </div>
    </div>
  );
}
