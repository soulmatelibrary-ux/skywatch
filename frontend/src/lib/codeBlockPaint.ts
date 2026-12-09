// 편집기 코드 칸 색칠·강조 꾸밈 (작업 028) — 저장 HTML 에는 들어가지 않는 ProseMirror 꾸밈.
// 색칠은 칸 노드별로 캐시하고, 거래(transaction)가 건드린 범위의 칸만 다시 계산한다(1,000줄 칸이 있어도 다른 곳 입력이 가볍게).
import type { Node as PmNode } from '@tiptap/pm/model';
import { Plugin, PluginKey, type Transaction } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { langId, tokenize, tooBigToPaint } from '../utils/codeHighlight';

const NAME = 'codeBlock';
const paintKey = new PluginKey<DecorationSet>('swCodePaint');
const activeKey = new PluginKey('swCodeActive');
type Span = [from: number, to: number, cls: string];
const cache = new WeakMap<PmNode, Span[]>();

function spansOf(node: PmNode): Span[] {
  let spans = cache.get(node);
  if (spans) return spans;
  spans = [];
  const text = node.textContent;
  const id = langId(node.attrs.language as string | null);
  if (id && !tooBigToPaint(text)) {
    let off = 0;
    for (const [k, t] of tokenize(text, id)) {
      if (k) spans.push([off, off + t.length, `sw-tk-${k}`]);
      off += t.length;
    }
  }
  cache.set(node, spans);
  return spans;
}
const decosOf = (node: PmNode, pos: number) => spansOf(node).map(([a, b, cls]) => Decoration.inline(pos + 1 + a, pos + 1 + b, { class: cls }));

function buildAll(doc: PmNode): DecorationSet {
  const out: Decoration[] = [];
  doc.descendants((n, pos) => {
    if (n.type.name === NAME) { out.push(...decosOf(n, pos)); return false; }
    return !n.isTextblock;
  });
  return DecorationSet.create(doc, out);
}

/** 이 거래가 바꾼 범위(새 문서 기준) */
function changedRanges(tr: Transaction): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  tr.mapping.maps.forEach((map, i) => {
    map.forEach((_os, _oe, from, to) => {
      const rest = tr.mapping.slice(i + 1);
      out.push([rest.map(from, -1), rest.map(to, 1)]);
    });
  });
  return out;
}

function update(tr: Transaction, old: DecorationSet): DecorationSet {
  const ranges = changedRanges(tr);
  if (!ranges.length) return buildAll(tr.doc); // 위치 변화 없는 속성 변경 등 — 캐시 덕에 가볍다
  let set = old.map(tr.mapping, tr.doc);
  const max = tr.doc.content.size;
  for (const [a, b] of ranges) {
    tr.doc.nodesBetween(Math.max(0, a - 1), Math.min(max, b + 1), (n, pos) => {
      if (!n.isTextblock) return true;
      const stale = set.find(pos, pos + n.nodeSize);
      if (stale.length) set = set.remove(stale);
      if (n.type.name === NAME) set = set.add(tr.doc, decosOf(n, pos));
      return false;
    });
  }
  return set;
}

/** 색칠 + 커서가 든 칸 강조(is-active) */
export function codeBlockPlugins(): Plugin[] {
  return [
    new Plugin<DecorationSet>({
      key: paintKey,
      state: {
        init: (_, state) => buildAll(state.doc),
        apply: (tr, old) => (tr.docChanged ? update(tr, old) : old),
      },
      props: { decorations: state => paintKey.getState(state) },
    }),
    new Plugin({
      key: activeKey,
      props: {
        decorations: state => {
          const { $from } = state.selection;
          for (let d = $from.depth; d > 0; d--) {
            const n = $from.node(d);
            if (n.type.name !== NAME) continue;
            const pos = $from.before(d);
            return DecorationSet.create(state.doc, [Decoration.node(pos, pos + n.nodeSize, { class: 'is-active' })]);
          }
          return null;
        },
      },
    }),
  ];
}
