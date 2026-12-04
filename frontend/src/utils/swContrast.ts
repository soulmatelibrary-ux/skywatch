// 보기 화면 본문: DOMPurify 정화 결과에 테마별 글자색·칠 변수를 붙인다 (작업 010, 가이드 B-2~B-4)
// 저장 HTML 은 바꾸지 않는다 — 보여 줄 때만 data-sw-fg / data-sw-bg 와 --sw-* 변수를 더하고 index.css 가 테마별로 고른다.
import DOMPurify from 'dompurify';
import { REF_D, REF_L, chroma, contrast, fromHsl, isAutoFg, lum, parseColor, swFit, toHex, toHsl, type Rgb, type Rgba } from './swColor';

const INK_DARK: Rgb = [15, 23, 42]; // 밝은 칠 위 기본 글자 #0f172a
const INK_LIGHT: Rgb = [241, 245, 249]; // 어두운 칠 위 기본 글자 #f1f5f9

const BLOCK = new Set(['TABLE', 'TBODY', 'THEAD', 'TR', 'TD', 'TH', 'P', 'DIV', 'LI', 'UL', 'OL', 'H1', 'H2', 'H3', 'H4', 'BLOCKQUOTE', 'PRE']);
/** 바탕 칠 → 테마별 칠 (null = 투명). 알파 0.1 미만이면 칠 없음(undefined) */
export function swBg(tag: string, c: Rgba): { l: Rgb | null; d: Rgb | null } | undefined {
  if (c[3] < 0.1) return undefined;
  const Y = lum(c), ch = chroma(c);
  if (Y < 0.02 && ch < 24) return { l: null, d: null }; // 붙여넣은 검정 칠
  if (tag === 'MARK') return { l: c, d: c }; // 형광펜은 두 테마 같은 칠
  if (Y >= 0.8 && ch < 24) return { l: c, d: null }; // 흰색에 가까운 칠은 다크에서 투명
  if (!BLOCK.has(tag)) return { l: c, d: c }; // 글자 칠
  if (Y >= 0.45) { const [h, s] = toHsl(c); return { l: c, d: fromHsl(h, Math.min(s, 0.35), 0.2) }; } // 밝은 칸
  return { l: c, d: c }; // 진한 칸
}

/** 칠 위 기본 글자: #0f172a / #f1f5f9 중 대비가 큰 쪽 */
export const inkFor = (bg: Rgb) => toHex(contrast(INK_DARK, bg) >= contrast(INK_LIGHT, bg) ? INK_DARK : INK_LIGHT);

interface Ctx { bgL: Rgb | null; bgD: Rgb | null; fg: Rgb | null }
const BASE: Ctx = { bgL: null, bgD: null, fg: null };
const ctxMap = new WeakMap<Element, Ctx>();

function parentCtx(el: Element): Ctx {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const c = ctxMap.get(p);
    if (c) return c;
  }
  return BASE;
}

/** 요소 하나에 표시용 속성을 붙인다. 부모가 먼저 처리돼 있어야 한다(문서 순서) */
export function swMarkElement(el: HTMLElement): void {
  const style = el.style;
  if (!style) return;
  const rawFg = parseColor(style.color) ?? (el.tagName === 'FONT' ? parseColor(el.getAttribute('color')) : null);
  const rawBgStr = style.backgroundColor || (el.tagName === 'MARK' ? el.getAttribute('data-color') : '');
  const rawBg = parseColor(rawBgStr);
  const bg = rawBg ? swBg(el.tagName, rawBg) : undefined;
  if (!rawFg && !bg) return;
  const par = parentCtx(el);
  const own = rawFg && !isAutoFg(rawFg) ? rawFg : null;
  const fg = rawFg ? own : par.fg; // auto 글자면 위의 색 계승을 끊는다
  const bgL = bg ? (bg.l ?? par.bgL) : par.bgL;
  const bgD = bg ? (bg.d ?? par.bgD) : par.bgD;
  ctxMap.set(el, { bgL, bgD, fg });
  if (bg) {
    el.setAttribute('data-sw-bg', '');
    style.setProperty('--sw-bg-l', bg.l ? toHex(bg.l) : 'transparent');
    style.setProperty('--sw-bg-d', bg.d ? toHex(bg.d) : 'transparent');
  }
  if (fg) {
    el.setAttribute('data-sw-fg', '');
    style.setProperty('--sw-fg-l', swFit(fg, bgL ?? REF_L));
    style.setProperty('--sw-fg-d', swFit(fg, bgD ?? REF_D));
  } else if (bg && (bgL || bgD)) {
    // 칠은 있는데 글자색이 없거나 auto: 칠이 남는 테마는 칠에 맞는 기본 글자, 투명이면 화면 기본 글자
    el.setAttribute('data-sw-fg', '');
    style.setProperty('--sw-fg-l', bgL ? inkFor(bgL) : 'currentColor');
    style.setProperty('--sw-fg-d', bgD ? inkFor(bgD) : 'currentColor');
  } else {
    el.setAttribute('data-sw-fg', 'auto');
  }
}

let installed = false;
/** 앱 시작 때 한 번 — 모든 DOMPurify.sanitize 결과에 적용된다 */
export function installSwContrastHook(): void {
  if (installed) return;
  installed = true;
  DOMPurify.addHook('afterSanitizeAttributes', node => {
    if (node.nodeType !== 1) return;
    try { swMarkElement(node as HTMLElement); } catch { /* 색 보정 실패해도 본문은 그대로 보인다 */ }
  });
}
