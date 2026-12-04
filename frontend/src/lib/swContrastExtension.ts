// 편집기(TipTap) 본문 글자색 가독성 — 보기 화면과 같은 규칙을 꾸밈(decoration)으로만 붙인다 (작업 010, 가이드 B-7)
// renderHTML 을 건드리지 않으므로 getHTML()(저장값)에는 data-sw-* / --sw-* 가 들어가지 않는다.
import { Extension } from '@tiptap/core';
import type { Node as PmNode } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { REF_D, REF_L, isAutoFg, parseColor, swFit } from '../utils/swColor';
import { inkFor, swBg } from '../utils/swContrast';

const key = new PluginKey<DecorationSet>('swContrast');
const attrCache = new Map<string, Record<string, string> | null>();

/** 글자색·형광펜 조합 → 꾸밈 속성. 꾸밈 span 은 색 mark 안쪽에 생기므로 auto 는 inherit 대신 화면 기본 글자 변수를 쓴다 */
function attrsFor(color: string, highlight: string): Record<string, string> | null {
  const k = color + '|' + highlight;
  if (attrCache.has(k)) return attrCache.get(k)!;
  const raw = parseColor(color);
  const hlRaw = parseColor(highlight);
  const hl = hlRaw ? swBg('MARK', hlRaw) : undefined;
  const own = raw && !isAutoFg(raw) ? raw : null;
  let l: string, d: string;
  if (own) {
    l = swFit(own, hl?.l ?? REF_L);
    d = swFit(own, hl?.d ?? REF_D);
  } else if (hl && (hl.l || hl.d)) {
    l = hl.l ? inkFor(hl.l) : 'var(--sw-auto-l)';
    d = hl.d ? inkFor(hl.d) : 'var(--sw-auto-d)';
  } else if (raw) {
    l = 'var(--sw-auto-l)';
    d = 'var(--sw-auto-d)';
  } else {
    attrCache.set(k, null);
    return null;
  }
  const out = { 'data-sw-fg': '', style: `--sw-fg-l:${l};--sw-fg-d:${d}` };
  attrCache.set(k, out);
  return out;
}

function build(doc: PmNode): DecorationSet {
  const decos: Decoration[] = [];
  doc.descendants((node, pos) => {
    if (!node.isText) return;
    let color = '', highlight = '';
    for (const m of node.marks) {
      if (m.type.name === 'textStyle' && m.attrs.color) color = String(m.attrs.color);
      else if (m.type.name === 'highlight' && m.attrs.color) highlight = String(m.attrs.color);
    }
    if (!color && !highlight) return;
    const attrs = attrsFor(color, highlight);
    if (attrs) decos.push(Decoration.inline(pos, pos + node.nodeSize, attrs));
  });
  return DecorationSet.create(doc, decos);
}

export const SwContrast = Extension.create({
  name: 'swContrast',
  addProseMirrorPlugins() {
    return [new Plugin<DecorationSet>({
      key,
      state: {
        init: (_, state) => build(state.doc),
        apply: (tr, old) => (tr.docChanged ? build(tr.doc) : old),
      },
      props: { decorations: state => key.getState(state) },
    })];
  },
});
