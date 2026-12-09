// 편집기 코드 칸 화면 (작업 028) — pre.sw-code > [막대: 언어 선택 + Tab 안내] + code(본문).
// 화면 전용 NodeView 라 getHTML()(저장값)은 여전히 <pre><code class="language-x"> 만 나온다.
import type { NodeViewRendererProps } from '@tiptap/core';
import type { Node as PmNode } from '@tiptap/pm/model';
import { CODE_LANGS, langId } from '../utils/codeHighlight';

const LAST_KEY = 'sw-code-lang-last';
/** 이 PC 에서 마지막에 고른 언어 (없으면 텍스트) */
export function lastCodeLang(): string {
  try { return localStorage.getItem(LAST_KEY) ?? ''; } catch { return ''; }
}
function rememberLang(id: string): void {
  try { localStorage.setItem(LAST_KEY, id); } catch { /* 이번만 */ }
}

function fillSelect(select: HTMLSelectElement, raw: string): void {
  const id = langId(raw);
  select.replaceChildren(...CODE_LANGS.map(l => new Option(l.label, l.id)));
  // 목록에 없는 언어(붙여넣은 language-js 등)는 그대로 두고 맨 아래에 보여 준다 — 그냥 저장해도 속성이 사라지지 않게
  if (raw && !id) select.add(new Option(`그 밖 (${raw})`, raw));
  select.value = id || raw;
}

export function codeBlockNodeView({ node, editor, getPos }: NodeViewRendererProps) {
  let current: PmNode = node;
  const dom = document.createElement('pre');
  dom.className = 'sw-code sw-code--edit';
  const bar = document.createElement('span');
  bar.className = 'sw-code-bar';
  bar.contentEditable = 'false';
  const select = document.createElement('select');
  select.className = 'sw-code-select';
  select.setAttribute('aria-label', '코드 언어');
  const hint = document.createElement('span');
  hint.className = 'sw-code-hint';
  hint.textContent = 'Tab 들여쓰기, Shift+Tab 내어쓰기';
  bar.append(select, hint);
  const code = document.createElement('code');
  code.spellcheck = false;
  dom.append(bar, code);

  const show = (n: PmNode) => {
    const raw = String(n.attrs.language ?? '');
    fillSelect(select, raw);
    select.disabled = !editor.isEditable;
    dom.setAttribute('data-lang', langId(raw) || 'text');
  };
  show(node);

  select.addEventListener('change', () => {
    const pos = typeof getPos === 'function' ? getPos() : undefined;
    if (typeof pos !== 'number' || !editor.isEditable) { show(current); return; }
    const value = select.value;
    if (CODE_LANGS.some(l => l.id === value)) rememberLang(value);
    editor.view.dispatch(editor.view.state.tr.setNodeMarkup(pos, undefined, { ...current.attrs, language: value || null }));
  });

  return {
    dom,
    contentDOM: code,
    update(n: PmNode) {
      if (n.type !== current.type) return false;
      if (n.attrs.language !== current.attrs.language) show(n);
      current = n;
      return true;
    },
    // 막대(언어 선택) 안의 마우스·키 입력은 편집기가 가로채지 않는다
    stopEvent: (e: Event) => bar.contains(e.target as Node),
    // 본문(code) 안 글자 변화만 편집기가 읽는다
    ignoreMutation: (m: MutationRecord | { type: 'selection'; target: Node }) => {
      if (m.type === 'selection') return false;
      if (m.type === 'attributes') return true;
      return !code.contains(m.target);
    },
  };
}
