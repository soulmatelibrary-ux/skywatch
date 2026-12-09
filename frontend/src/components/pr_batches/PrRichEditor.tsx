import { useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import { StarterKit } from '@tiptap/starter-kit';
import { Image } from '@tiptap/extension-image';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableHeader } from '@tiptap/extension-table-header';
import { TableCell } from '@tiptap/extension-table-cell';
import { handleImageDrop, handleImagePaste, handleTablePaste } from '../logs/editorImagePaste';
import { Color, Highlight, SwCodeBlock, SwContrast, TextStyle } from '../../lib/editorExtensions';
import { V2_PANEL } from '../common/v2Styles';
import { ToolbarColorPicker } from '../logs/ToolbarColorPicker';

interface Props {
  initialHtml: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
}

const MAX_IMAGE = 10 * 1024 * 1024;

export function PrRichEditor({ initialHtml, onChange, placeholder, minHeight = 140 }: Props) {
  const [popup, setPopup] = useState<{ mode: 'text' | 'highlight'; top: number; right: number } | null>(null);
  const editor = useEditor({
    // 1. · - · > · # · --- · ~~ 처럼 직접 친 기호가 목록·제목·취소선 등으로 바뀌며 사라지지 않게 자동 변환을 끈다
    // (목록·굵게 등은 툴바 버튼으로, 붙여넣은 서식은 그대로 유지)
    enableInputRules: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [3, 4] }, link: false, codeBlock: false }), SwCodeBlock,
      Image.configure({ inline: false, allowBase64: true }),
      Table.configure({ resizable: false }), TableRow, TableHeader, TableCell, SwContrast,
      // 글자색·형광펜 — 다른 편집기와 같은 팔레트, 다크모드 보정은 SwContrast 가 맡는다
      TextStyle, Color, Highlight.configure({ multicolor: true }),
    ],
    content: initialHtml,
    onUpdate: ({ editor: e }) => onChange(e.getHTML()),
    editorProps: {
      attributes: { class: 'sw-content outline-none px-3 py-2 text-[12px]', style: `min-height:${minHeight}px` },
      handlePaste: (view, event) => handleTablePaste(view, event) || handleImagePaste(view, event),
      handleDrop: (view, event, _slice, moved) => !moved && handleImageDrop(view, event),
    },
  });

  const insertImage = (file?: File) => {
    if (!file || !editor) return;
    if (file.size > MAX_IMAGE) { alert('10MB 이하 이미지만 넣을 수 있습니다.'); return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === 'string') editor.chain().focus().setImage({ src: reader.result }).run(); };
    reader.readAsDataURL(file);
  };

  if (!editor) return null;
  const inTable = editor.isActive('table');
  const btn = (label: string, run: () => void, active = false, title?: string) => (
    <button type="button" key={label} title={title ?? label} onMouseDown={e => e.preventDefault()} onClick={run}
      className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium transition ${
        active
          ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950 v2:bg-[var(--v2-accent)] v2:text-[var(--v2-accent-text)]'
          : 'text-slate-700 hover:bg-slate-200/80 dark:text-slate-300 dark:hover:bg-slate-700'
      }`}>{label}</button>
  );
  const c = () => editor.chain().focus();
  const openColor = (mode: 'text' | 'highlight') => (ev: React.MouseEvent<HTMLButtonElement>) => {
    if (popup?.mode === mode) { setPopup(null); return; }
    const r = ev.currentTarget.getBoundingClientRect();
    setPopup({ mode, top: r.bottom, right: window.innerWidth - r.right });
  };
  const colorBtn = (mode: 'text' | 'highlight', label: string, active: boolean) => (
    <button type="button" title={mode === 'text' ? '글자 색상' : '형광펜'} onMouseDown={e => e.preventDefault()} onClick={openColor(mode)}
      className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium transition ${
        active || popup?.mode === mode
          ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950 v2:bg-[var(--v2-accent)] v2:text-[var(--v2-accent-text)]'
          : 'text-slate-700 hover:bg-slate-200/80 dark:text-slate-300 dark:hover:bg-slate-700'
      }`}>{label}</button>
  );

  return <div className={`mt-1 overflow-hidden rounded-xl border border-slate-200/90 bg-white dark:border-slate-700/85 dark:bg-slate-900 ${V2_PANEL}`}>
    <div className="flex flex-wrap items-center gap-0.5 border-b border-slate-200/90 bg-slate-50/90 px-2 py-1 font-normal dark:border-slate-700/85 dark:bg-slate-800/80 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
      {btn('B', () => c().toggleBold().run(), editor.isActive('bold'), '굵게')}
      {btn('• 목록', () => c().toggleBulletList().run(), editor.isActive('bulletList'))}
      {btn('1. 목록', () => c().toggleOrderedList().run(), editor.isActive('orderedList'))}
      {colorBtn('text', '글자색', !!editor.getAttributes('textStyle').color)}
      {colorBtn('highlight', '형광펜', editor.isActive('highlight'))}
      <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-slate-600" />
      {btn('표 삽입', () => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())}
      {inTable && <>
        {btn('행+', () => c().addRowAfter().run(), false, '아래에 행 추가')}
        {btn('열+', () => c().addColumnAfter().run(), false, '오른쪽에 열 추가')}
        {btn('행-', () => c().deleteRow().run(), false, '행 삭제')}
        {btn('열-', () => c().deleteColumn().run(), false, '열 삭제')}
        {btn('표 삭제', () => c().deleteTable().run())}
      </>}
      <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-slate-600" />
      <label className="cursor-pointer rounded-md px-1.5 py-0.5 text-[11px] font-medium text-slate-700 transition hover:bg-slate-200/80 dark:text-slate-300 dark:hover:bg-slate-700">
        이미지
        <input type="file" accept="image/*" className="hidden"
          onChange={e => { insertImage(e.target.files?.[0]); e.target.value = ''; }} />
      </label>
      {placeholder && <span className="ml-auto pr-1 text-[11px] font-normal text-slate-500 dark:text-slate-400">{placeholder}</span>}
    </div>
    <div className="max-h-[38vh] overflow-y-auto font-normal text-slate-800 dark:text-slate-100"><EditorContent editor={editor} /></div>
    {popup && <ToolbarColorPicker mode={popup.mode} pos={{ top: popup.top, right: popup.right }}
      onSelect={color => { if (popup.mode === 'text') c().setColor(color).run(); else c().setHighlight({ color }).run(); setPopup(null); }}
      onClear={() => { if (popup.mode === 'text') c().unsetColor().run(); else c().unsetHighlight().run(); setPopup(null); }} />}
  </div>;
}
