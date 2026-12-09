// 노션식 코드 칸 (작업 028) — StarterKit 의 codeBlock 대신 쓴다(StarterKit.configure({ codeBlock: false })).
// 저장 HTML 은 TipTap 기본과 같다: <pre><code class="language-x">. 막대·색칠·강조는 화면 전용(NodeView·꾸밈).
import type { Editor } from '@tiptap/core';
import { CodeBlock } from '@tiptap/extension-code-block';
import { codeBlockNodeView, lastCodeLang } from './codeBlockNodeView';
import { codeBlockPlugins } from './codeBlockPaint';

const INDENT = '    ';

/** 칸 안 Tab = 커서 자리(선택이 여러 줄이면 각 줄 앞)에 4칸, Shift+Tab = 줄 앞 공백 최대 4칸 지움. 칸 밖이면 false */
function indent(editor: Editor, out: boolean): boolean {
  const { state } = editor;
  const { $from, $to, empty } = state.selection;
  if ($from.parent.type.name !== 'codeBlock' || !$from.sameParent($to)) return false;
  if (!editor.isEditable) return false;
  const tr = state.tr;
  if (!out && empty) {
    editor.view.dispatch(tr.insertText(INDENT));
    return true;
  }
  const text = $from.parent.textContent;
  const base = $from.start();
  const a = $from.parentOffset, b = $to.parentOffset;
  const starts = [a > 0 ? text.lastIndexOf('\n', a - 1) + 1 : 0];
  for (let i = text.indexOf('\n', a); i !== -1 && i + 1 < b; i = text.indexOf('\n', i + 1)) starts.push(i + 1);
  for (let k = starts.length - 1; k >= 0; k--) {
    const s = starts[k];
    if (!out) { tr.insertText(INDENT, base + s); continue; }
    const n = /^ {0,4}/.exec(text.slice(s, s + 4))![0].length;
    if (n) tr.delete(base + s, base + s + n);
  }
  if (tr.docChanged) editor.view.dispatch(tr);
  return true;
}

export const SwCodeBlock = CodeBlock.extend({
  // 목록·표의 Tab(들여쓰기·다음 칸)보다 먼저 받는다 — 칸 밖이면 false 라 그쪽으로 넘어간다
  priority: 200,

  addAttributes() {
    return {
      language: {
        default: null,
        // 보기 화면에서 복사해 온 칸(pre.sw-code > 막대 + code)도 code 의 class 에서 읽는다
        parseHTML: (el: HTMLElement) => {
          const code = el.querySelector('code') ?? el.firstElementChild;
          const cls = [...(code?.classList ?? [])].find(c => c.startsWith('language-'));
          return cls ? cls.slice('language-'.length) : null;
        },
        rendered: false,
      },
    };
  },

  parseHTML() {
    return [{ tag: 'pre', preserveWhitespace: 'full' as const, contentElement: (el: Node) => (el as HTMLElement).querySelector('code') ?? (el as HTMLElement) }];
  },

  addCommands() {
    const name = this.name;
    // 새 칸 기본 언어 = 이 PC 에서 마지막에 고른 언어
    const withLast = (attrs?: { language: string }) => attrs ?? (lastCodeLang() ? { language: lastCodeLang() } : undefined);
    return {
      setCodeBlock: attrs => ({ commands }) => commands.setNode(name, withLast(attrs)),
      toggleCodeBlock: attrs => ({ commands }) => commands.toggleNode(name, 'paragraph', withLast(attrs)),
    };
  },

  addKeyboardShortcuts() {
    return {
      ...this.parent?.(),
      Tab: ({ editor }) => indent(editor, false),
      'Shift-Tab': ({ editor }) => indent(editor, true),
    };
  },

  addNodeView() {
    return props => codeBlockNodeView(props);
  },

  addProseMirrorPlugins() {
    return [...(this.parent?.() ?? []), ...codeBlockPlugins()];
  },
});
