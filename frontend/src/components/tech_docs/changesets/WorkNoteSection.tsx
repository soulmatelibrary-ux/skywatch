// 자유 작성 본문(작업 내용·검토 메모) 보기·고치기: 메인화면 에디터·경고 상자 스타일 통일 (border-l-4 제거)
import { useEffect, useState } from 'react';
import type { Editor } from '@tiptap/core';
import { CardEditor } from '../../logs/CardEditor';
import { CardToolbar } from '../../logs/CardToolbar';
import { RichContentView } from '../../common/RichContentView';
import { hasHtmlContent } from '../../../utils/changeSetFormat';
import { V2_EDIT_BOX } from '../../common/v2Styles';
import { SubHead } from './StageSection';
import { BOX, BTN_SM, EMPTY_BOX, NOTE_VIEW, PRIMARY_SM, TEXT } from './csStyles';

interface Props {
  title: string;
  note?: string;
  html: string | null;
  emptyText: string;
  labels: { write: string; edit: string; save: string };
  onSave: (html: string | null) => Promise<boolean>;
  onEditingChange?: (editing: boolean) => void;
}

export function WorkNoteSection({ title, note, html, emptyText, labels, onSave, onEditingChange }: Props) {
  const [editing, setEditing] = useState(false);
  const [base, setBase] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [editor, setEditor] = useState<Editor | null>(null);
  const [pendingImages, setPendingImages] = useState(0);
  const [saving, setSaving] = useState(false);
  const [restart, setRestart] = useState(0);
  const filled = hasHtmlContent(html);
  const conflict = editing && !saving && (html ?? '') !== (base ?? '');

  useEffect(() => { onEditingChange?.(editing); }, [editing, onEditingChange]);
  useEffect(() => () => onEditingChange?.(false), [onEditingChange]);

  const start = () => { setBase(html); setDraft(html ?? ''); setEditing(true); };
  const stop = () => setEditing(false);
  const restartFromLatest = () => { setBase(html); setDraft(html ?? ''); setRestart(n => n + 1); };
  const save = async () => {
    setSaving(true);
    const ok = await onSave(hasHtmlContent(draft) ? draft : null);
    setSaving(false);
    if (ok) setEditing(false);
  };

  return (
    <div className="mb-4">
      <SubHead title={title} note={note}
        actions={!editing && <button type="button" onClick={start} className={BTN_SM}>{filled ? labels.edit : labels.write}</button>} />
      {editing ? (
        <div className={`rounded-xl border border-blue-400 bg-white p-2.5 dark:border-sky-400/60 dark:bg-slate-900 ${V2_EDIT_BOX}`}>
          {conflict && (
            <div role="alert" className={`mb-2 rounded-xl border border-amber-200/90 bg-amber-50/75 px-3.5 py-2.5 text-[12.5px] dark:border-amber-400/35 dark:bg-amber-500/10 v2:rounded-md ${TEXT}`}>
              <b>다른 근무자가 먼저 고쳤습니다. 새 내용을 불러왔습니다.</b> 아래 편집 칸은 내가 고치던 내용 그대로입니다.
              새 내용을 확인한 뒤 [{labels.save}]를 누르면 내 내용으로 바뀝니다.
              <div className={`mt-2 max-h-[200px] overflow-auto px-3 py-2 ${BOX}`}>
                {hasHtmlContent(html) ? <RichContentView content={html ?? ''} className={NOTE_VIEW} /> : <span className="text-[12.5px]">(새 내용은 비어 있습니다)</span>}
              </div>
              <button type="button" onClick={restartFromLatest} className={`${BTN_SM} mt-2`}>내 편집 버리고 새 내용에서 다시 쓰기</button>
            </div>
          )}
          <CardToolbar activeCardIdx={0} editor={editor} />
          <div className="mt-1.5 min-h-[150px]">
            <CardEditor key={restart} initialContent={base ?? ''} onUpdate={setDraft} onFocus={() => {}} onEditor={setEditor} onPendingImageCountChange={setPendingImages} />
          </div>
          <div className="mt-2 flex justify-end gap-1.5">
            <button type="button" onClick={stop} className={BTN_SM}>그만두기</button>
            <button type="button" onClick={() => void save()} disabled={saving || pendingImages > 0} className={PRIMARY_SM}>
              {saving ? '저장 중…' : pendingImages > 0 ? '그림 넣는 중…' : labels.save}
            </button>
          </div>
        </div>
      ) : filled ? (
        <div className={`${BOX} px-4 py-3`}>
          <RichContentView content={html ?? ''} className={NOTE_VIEW} />
        </div>
      ) : (
        <div className={EMPTY_BOX}>{emptyText}</div>
      )}
    </div>
  );
}
