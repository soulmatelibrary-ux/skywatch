import { useState } from 'react';
import type { Editor } from '@tiptap/core';
import type { Issue, IssueCreate } from '../../types/issue';
import { CardEditor } from '../logs/CardEditor';
import { CardToolbar } from '../logs/CardToolbar';
import { textToHtml } from '../../utils/shiftText';
import { PR_BTN, PR_BTN_SM, PR_CARD, PR_INPUT, PR_LABEL, PR_PANE_HEAD, PR_PRIMARY, PR_PRIMARY_SM } from './PrSectionBar';

/** 예전 평문 본문은 문단 HTML로 바꿔 편집기에 넣는다 */
const toEditorHtml = (v: string) => (v.trim().startsWith('<') ? v : textToHtml(v));
/** 글자·표·이미지가 하나도 없으면 빈 본문 */
const isEmptyHtml = (html: string) => !/<(img|table)\b/i.test(html) && !html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, '').trim();

const STATUSES = ['진행중', '수정완료', '경고', '반환'];

type FormData = Omit<IssueCreate, 'reg_date'> & { reg_date: string };

interface Props {
  initial?: Issue;
  onSubmit: (data: IssueCreate) => Promise<void>;
  onCancel: () => void;
}

const empty: FormData = {
  kac_pr_no: '', lm_pr_no: '', title: '', content: '', status: '진행중',
  acc_type: '', keyword: '', version: '', mod_version: '',
  reg_date: new Date().toISOString().slice(0, 10), action_date: '', acc_pr: '',
};

function toForm(issue?: Issue): FormData {
  if (!issue) return empty;
  return {
    kac_pr_no: issue.kac_pr_no ?? '', lm_pr_no: issue.lm_pr_no ?? '',
    title: issue.title, content: issue.content ?? '', status: issue.status,
    acc_type: issue.acc_type ?? '', keyword: issue.keyword ?? '',
    version: issue.version ?? '', mod_version: issue.mod_version ?? '',
    reg_date: issue.reg_date, action_date: issue.action_date ?? '', acc_pr: issue.acc_pr ?? '',
  };
}

export function IssueForm({ initial, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState<FormData>(() => toForm(initial));
  const [initialHtml] = useState(() => toEditorHtml(initial?.content ?? ''));
  const [editor, setEditor] = useState<Editor | null>(null);
  const [pendingImages, setPendingImages] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set(field: keyof FormData, value: string) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) { setError('제목은 필수입니다.'); return; }
    if (!form.reg_date) { setError('등록일은 필수입니다.'); return; }
    if (pendingImages > 0) { setError('이미지를 넣는 중입니다. 잠시 후 다시 저장하세요.'); return; }
    setSaving(true);
    setError(null);
    try {
      const rest = { ...form };
      delete rest.acc_type;
      delete rest.acc_pr;
      const payload: IssueCreate = {
        ...rest,
        kac_pr_no: form.kac_pr_no || undefined,
        lm_pr_no: form.lm_pr_no || undefined,
        // 수정 중 본문을 모두 지우면 빈 값을 보내야 서버에서 지워진다 (안 보내면 기존 본문 유지)
        content: isEmptyHtml(form.content ?? '') ? (initial ? '' : undefined) : form.content,
        keyword: form.keyword || undefined,
        version: form.version || undefined,
        mod_version: form.mod_version || undefined,
        action_date: form.action_date || undefined,
      };
      await onSubmit(payload);
    } catch {
      setError('저장에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  }

  // 컴포넌트가 아닌 함수로 그린다 (렌더마다 새 컴포넌트가 되면 입력 중 포커스가 빠짐)
  function renderField(label: string, field: keyof FormData, type = 'text') {
    return (
      <div key={field}>
        <label className={PR_LABEL}>{label}</label>
        <input
          type={type}
          value={form[field] as string}
          onChange={e => set(field, e.target.value)}
          className={`w-full ${PR_INPUT}`}
        />
      </div>
    );
  }

  const saveLabel = saving ? '저장 중…' : pendingImages > 0 ? '이미지 넣는 중…' : '저장';

  return (
    <form onSubmit={handleSubmit} className="flex h-full flex-col overflow-hidden">
      <div className={PR_PANE_HEAD}>
        <span className="flex items-center gap-2 text-[13px] font-semibold text-slate-600 dark:text-slate-300 v2:text-[var(--v2-muted)]">
          <span className="h-[7px] w-[7px] shrink-0 rounded-xs bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]" />
          {initial ? '이슈 수정' : '이슈 등록'}
        </span>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={onCancel} className={`h-[30px] min-w-[60px] ${PR_BTN_SM}`}>취소</button>
          <button type="submit" disabled={saving || pendingImages > 0} className={`h-[30px] min-w-[70px] ${PR_PRIMARY_SM}`}>
            {saveLabel}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-3.5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] font-medium text-red-700 dark:border-red-400/35 dark:bg-red-500/15 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {renderField('KAC PR번호', 'kac_pr_no')}
            {renderField('제작사(LM) PR번호', 'lm_pr_no')}
            <div>
              <label className={PR_LABEL}>상태</label>
              <select value={form.status} onChange={e => set('status', e.target.value)} className={`w-full ${PR_INPUT}`}>
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            {renderField('키워드', 'keyword')}
          </div>

          <div>
            <label className={PR_LABEL}>제목 <span className="text-red-600 dark:text-red-400">*</span></label>
            <input
              type="text"
              value={form.title}
              onChange={e => set('title', e.target.value)}
              className={`w-full ${PR_INPUT}`}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {renderField('등록일 *', 'reg_date', 'date')}
            {renderField('조치일', 'action_date', 'date')}
            {renderField('발생 버전', 'version')}
            {renderField('수정 버전', 'mod_version')}
          </div>

          <div>
            <label className={PR_LABEL}>
              내용 <span className="font-normal text-slate-500 dark:text-slate-400">— 표·이미지는 붙여넣거나 도구에서 넣을 수 있습니다</span>
            </label>
            <div className={`${PR_CARD} p-2.5`}>
              <CardToolbar activeCardIdx={0} editor={editor} />
              <div className="mt-1.5 min-h-[240px]">
                <CardEditor
                  initialContent={initialHtml}
                  onUpdate={html => set('content', html)}
                  onFocus={() => {}}
                  onEditor={setEditor}
                  onPendingImageCountChange={setPendingImages}
                />
              </div>
            </div>
          </div>

          {/* 기존 습관: 저장이 왼쪽(먼저), 취소가 그 오른쪽 */}
          <div className="flex items-center gap-2 pt-2">
            <button type="submit" disabled={saving || pendingImages > 0} className={`min-w-[88px] ${PR_PRIMARY}`}>
              {saveLabel}
            </button>
            <button type="button" onClick={onCancel} className={`min-w-[76px] ${PR_BTN}`}>취소</button>
          </div>
        </div>
      </div>
    </form>
  );
}
