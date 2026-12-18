// 문의사항 상세 TipTap 에디터 간결 서식 툴바
import type { Editor } from '@tiptap/react';

interface Props {
  editor: Editor | null;
}

export function InquiryEditorToolbar({ editor }: Props) {
  if (!editor) return null;

  const btn = (active: boolean) =>
    `inline-flex h-[24px] min-w-[24px] items-center justify-center rounded px-1.5 text-[11.5px] font-semibold transition ${
      active
        ? 'bg-sky-100 text-sky-800 dark:bg-sky-500/25 dark:text-sky-200'
        : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
    }`;

  const run = (fn: () => void) => (e: React.MouseEvent) => {
    e.preventDefault();
    fn();
  };

  return (
    <div className="flex flex-wrap items-center gap-0.5 rounded-t-lg border border-b-0 border-slate-200 bg-slate-50/90 px-2 py-1 dark:border-slate-700 dark:bg-slate-800/70 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
      <button type="button" title="굵게 (Ctrl+B)" onMouseDown={run(() => editor.chain().focus().toggleBold().run())} className={btn(editor.isActive('bold'))}>
        B
      </button>
      <button type="button" title="기울임 (Ctrl+I)" onMouseDown={run(() => editor.chain().focus().toggleItalic().run())} className={`${btn(editor.isActive('italic'))} italic`}>
        I
      </button>
      <button type="button" title="밑줄 (Ctrl+U)" onMouseDown={run(() => editor.chain().focus().toggleUnderline().run())} className={`${btn(editor.isActive('underline'))} underline`}>
        U
      </button>
      <button type="button" title="강조 표시" onMouseDown={run(() => editor.chain().focus().toggleHighlight().run())} className={btn(editor.isActive('highlight'))}>
        형광
      </button>
      <span className="mx-1 h-3.5 w-px bg-slate-300 dark:bg-slate-600" aria-hidden="true" />
      <button type="button" title="글머리 목록" onMouseDown={run(() => editor.chain().focus().toggleBulletList().run())} className={btn(editor.isActive('bulletList'))}>
        • 목록
      </button>
      <button type="button" title="번호 목록" onMouseDown={run(() => editor.chain().focus().toggleOrderedList().run())} className={btn(editor.isActive('orderedList'))}>
        1. 목록
      </button>
      <button type="button" title="코드 블록" onMouseDown={run(() => editor.chain().focus().toggleCodeBlock().run())} className={`${btn(editor.isActive('codeBlock'))} font-mono`}>
        {'</>'}
      </button>
    </div>
  );
}
