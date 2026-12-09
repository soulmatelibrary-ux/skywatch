import { useRef } from 'react';
import type { ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Issue } from '../../types/issue';
import { issueApi } from '../../services/api/issueApi';
import { openAttachment } from '../../services/attachmentOpen';
import { RichContentView } from '../common/RichContentView';
import { IssueCommentSection } from './IssueCommentSection';
import { STATUS_STYLE } from './IssueTable';
import { PR_BTN_SM, PR_CARD, PR_DANGER_BTN, PR_PANE_HEAD, PR_SOFT_BTN, PR_SUB_BOX } from './PrSectionBar';

interface Props {
  issue: Issue;
  onEdit: () => void;
  onDelete: () => void;
  onRefresh: () => void;
  onAddComment: (content: string) => Promise<void>;
  onDeleteComment: (id: number) => Promise<void>;
  onUploadFile: (file: File) => Promise<void>;
  onDeleteAttachment: (id: number) => Promise<void>;
}

export function IssueDetailPanel({
  issue,
  onEdit,
  onDelete,
  onAddComment,
  onDeleteComment,
  onUploadFile,
  onDeleteAttachment,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    await onUploadFile(file);
    e.target.value = '';
  }

  const meta = [
    ['등록일', issue.reg_date],
    ['조치일', issue.action_date],
    ['제작사(LM) PR번호', issue.lm_pr_no],
    ['키워드', issue.keyword],
    ['발생버전', issue.version],
    ['수정버전', issue.mod_version],
    ['담당자', issue.assigned_to_name],
    ['작성자', issue.created_by_name],
  ].filter(([, value]) => value);

  const badgeCls = STATUS_STYLE[issue.status]?.badge ?? STATUS_STYLE['진행중'].badge;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className={PR_PANE_HEAD}>
        <span className="flex items-center gap-2 text-[13px] font-semibold text-slate-600 dark:text-slate-300 v2:text-[var(--v2-muted)]">
          <span className="h-[7px] w-[7px] shrink-0 rounded-xs bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]" />
          PR 상세
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const params = new URLSearchParams({ issueId: String(issue.id) });
              if (issue.kac_pr_no) params.set('kacPrNo', issue.kac_pr_no);
              if (issue.lm_pr_no) params.set('lmPrNo', issue.lm_pr_no);
              navigate(`/pr-batches?${params.toString()}`);
            }}
            className={`h-[30px] ${PR_BTN_SM}`}
          >
            검증 보고서
          </button>
          <button type="button" onClick={onEdit} className={PR_SOFT_BTN}>수정</button>
          <span aria-hidden="true" className="mx-0.5 h-[16px] w-px bg-slate-200 dark:bg-slate-700 v2:bg-[var(--v2-line)]" />
          <button type="button" onClick={onDelete} className={PR_DANGER_BTN}>삭제</button>
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${badgeCls}`}>
              {issue.status}
            </span>
            {issue.kac_pr_no && (
              <span className="font-mono text-[12.5px] font-bold text-blue-700 dark:text-sky-300 v2:text-[var(--v2-accent)]">
                {issue.kac_pr_no}
              </span>
            )}
            {issue.lm_pr_no && (
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11.5px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {issue.lm_pr_no}
              </span>
            )}
          </div>
          <h2 className="text-[16px] font-bold leading-snug text-slate-900 dark:text-slate-100 v2:text-[var(--v2-text)]">
            {issue.title}
          </h2>
        </div>

        {meta.length > 0 && (
          <div className={`${PR_SUB_BOX} flex flex-wrap gap-x-5 gap-y-1.5 px-3.5 py-2.5`}>
            {meta.map(([label, value]) => (
              <span key={label as string} className="whitespace-nowrap text-[12.5px] font-medium text-slate-800 dark:text-slate-200">
                <span className="mr-1.5 text-[11.5px] font-normal text-slate-500 dark:text-slate-400">{label}</span>
                {value}
              </span>
            ))}
          </div>
        )}

        {issue.content && (
          <div className={`${PR_CARD} p-4`}>
            <div className="mb-2 text-[11.5px] font-semibold text-slate-500 dark:text-slate-400">내용</div>
            <RichContentView content={issue.content} className="text-[13.5px] text-slate-800 dark:text-slate-200" />
          </div>
        )}

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-slate-700 dark:text-slate-300">
              첨부파일 {issue.attachments.length}개
            </span>
            <button type="button" onClick={() => fileInputRef.current?.click()} className={PR_BTN_SM}>
              + 파일 추가
            </button>
            <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileChange} />
          </div>

          {issue.attachments.length > 0 && (
            <div className="space-y-1.5">
              {issue.attachments.map(att => (
                <div key={att.id} className={`${PR_CARD} flex items-center gap-2 px-3 py-2`}>
                  <button
                    type="button"
                    onClick={() => void openAttachment({
                      attachmentId: att.id,
                      filename: att.original_name,
                      viewUrl: issueApi.viewUrl(att.id),
                      downloadUrl: issueApi.downloadUrl(att.id, true),
                    })}
                    className="flex-1 truncate text-left text-[12.5px] font-medium text-blue-700 hover:underline dark:text-sky-300"
                  >
                    {att.original_name}
                  </button>
                  <button
                    type="button"
                    onClick={() => { if (confirm('첨부파일을 삭제하시겠습니까?')) void onDeleteAttachment(att.id); }}
                    className="shrink-0 rounded-md px-1.5 py-0.5 text-[12px] text-slate-500 transition hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-500/15 dark:hover:text-red-300"
                    title="삭제"
                  >
                    삭제
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <IssueCommentSection
          comments={issue.comments}
          onAdd={onAddComment}
          onDelete={onDeleteComment}
        />
      </div>
    </div>
  );
}
