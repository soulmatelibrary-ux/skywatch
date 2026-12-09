// 보기 화면 코드 칸 꾸밈 (작업 028) — DOMPurify 정화 중 pre 하나를 [막대 + 색칠한 줄] 칸으로 바꾼다.
// 저장 HTML 은 그대로(보여 줄 때만). pre 자체를 칸(.sw-code)으로 쓰고 자식만 바꾸므로 DOMPurify 가 이어서 새 자식도 정화한다.
import DOMPurify from 'dompurify';
import { escapeHtml, highlightLines, langId, langLabel, tooBigToPaint } from './codeHighlight';
import { lnButtonText } from './codeBlockActions';

const COPY_ICON = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">'
  + '<rect x="5" y="5" width="9" height="9" rx="1.5"></rect>'
  + '<path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5"></path></svg>';
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT']);

/** 칸 안 글자 — 줄바꿈 <br> 은 \n 으로 (예전에 붙여넣은 pre 대비) */
function codeText(root: Node): string {
  let out = '';
  const walk = (n: Node) => {
    for (let c = n.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) out += (c as Text).data;
      else if (c.nodeType === 1) {
        const tag = (c as Element).tagName;
        if (tag === 'BR') out += '\n';
        else if (!SKIP.has(tag)) walk(c);
      }
    }
  };
  walk(root);
  return out;
}

/** pre 하나 꾸미기. 이미 꾸민 칸은 건너뛴다 */
export function decorateCodePre(pre: HTMLElement): void {
  if (pre.classList.contains('sw-code')) return;
  const code = pre.querySelector('code');
  const m = /(?:^|\s)language-([\w#+-]+)/.exec(code?.getAttribute('class') ?? '');
  const raw = m ? m[1].toLowerCase() : '';
  const id = langId(raw);
  const text = codeText(code ?? pre);
  const lines = text.replace(/\n$/, '').split('\n').length;
  const doc = pre.ownerDocument;

  const body = doc.createElement('code');
  if (raw) body.setAttribute('class', `language-${raw}`);
  body.innerHTML = highlightLines(text, tooBigToPaint(text) ? '' : id);

  const bar = doc.createElement('span');
  bar.className = 'sw-code-bar';
  const shown = id ? langLabel(id) : (raw || '텍스트');
  bar.innerHTML = `<span class="sw-code-lang"${id ? '' : ' data-plain=""'}>${escapeHtml(shown)}</span>`
    + '<span class="sw-code-tools">'
    + `<button type="button" class="sw-code-btn sw-code-ln-btn">${lnButtonText()}</button>`
    + `<button type="button" class="sw-code-btn sw-code-copy" aria-label="코드 복사">${COPY_ICON}<span>복사</span></button>`
    + '</span>';

  pre.classList.add('sw-code');
  pre.setAttribute('data-lang', id || 'text');
  pre.style.setProperty('--lnw', String(Math.max(2, String(lines).length)));
  pre.replaceChildren(bar, body);
}

let installed = false;
/** 앱 시작 때 한 번 — 모든 DOMPurify.sanitize 결과(보기 화면 .sw-content 9곳)의 pre 에 적용된다 */
export function installCodeBlockHook(): void {
  if (installed) return;
  installed = true;
  DOMPurify.addHook('afterSanitizeAttributes', node => {
    if (node.nodeName !== 'PRE') return;
    try { decorateCodePre(node as HTMLElement); } catch { /* 꾸밈 실패해도 본문은 그대로 보인다 */ }
  });
}
