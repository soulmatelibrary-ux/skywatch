# 글자색 가독성 가이드라인 (라이트/다크)

작업 010 (2026-12-04). 라이트에서 쓴 글을 다크에서 읽어도, 다크에서 쓴 글을 라이트에서 읽어도 모든 글자가 읽히게 하는 규칙이다.
새 화면을 만들거나 고칠 때 이 문서의 표를 그대로 쓴다. 목업: `skywatch/mockup/color-contrast.html` (브라우저로 열면 보정 전/후와 실제 대비값이 보인다. 계산 로직은 목업 안 `<script>` 에 있다).


## 요약 (루트 CLAUDE.md 에 그대로 옮김)
> **색 가독성 규칙 (작업 010, `skywatch/docs/color-contrast-guide.md`)**
> - 글자 대비: 본문·라벨·안내문 4.5:1, 굵은(700+)·24px+·배지 3:1. 다크 기준 바탕은 `#1E293B`, 라이트는 `#FAFAF8`.
> - 글자·바탕 클래스는 라이트↔다크 짝으로 쓴다: `text-slate-700 dark:text-slate-200`, `text-slate-500 dark:text-slate-400`(안내문 최소), `bg-white dark:bg-slate-900`(팝업 안 상자는 `dark:bg-slate-800`), 상태색 `bg-{색}-100 text-{색}-700 dark:bg-{색}-500/15 dark:text-{색}-300`.
> - 새 코드의 상태색 글자는 700(흰 바탕에서 600 은 amber·green·orange·sky·cyan 이 4.5 미달). `text-slate-400` 은 글자에 쓰지 않는다. 진한 노랑 칠 위 글자는 `text-slate-900`, 흰 글자 금지.
> - v2 는 `--v2-text`·`--v2-muted`·`--v2-panel` 변수를 먼저 쓴다. classic 은 라이트 클래스를 두고 `dark:` 만 덧붙인다.
> - `src/styles/dark-safety.css` 가 짝 없는 옛 클래스를 다크에서 받쳐 주지만 새 코드는 기대지 않는다. 밝은 칠을 다크에서도 그대로 둘 요소는 `sw-keep-color`.
> - 사용자 본문(일지·카드·문의·PR·문서)은 저장 HTML 을 바꾸지 않는다. 보여 줄 때 DOMPurify 훅(보기)·`SwContrast` 꾸밈(편집기)이 `data-sw-fg/bg` 와 `--sw-fg-l/-d`·`--sw-bg-l/-d` 를 붙이고 CSS 가 `.dark` 로 고른다(색상은 그대로, 밝기만).
> - 형광펜은 두 테마 같은 칠 + 진한 글자 `#0f172a`. 붙여넣은 흰 칠은 다크에서 투명, 밝은 표 칸은 같은 색조의 어두운 칸.
> - `components/logs/` 에 새 클래스를 쓰면 index.css `@source inline(...)` 에 등록. index.css 주석에 별표+슬래시 금지.

---

## A. 원칙

### A-1. 대비 기준 (WCAG 2.1 AA)
| 대상 | 최소 대비 |
|---|---|
| 본문·버튼 글자·라벨·안내문 (보통 굵기, 24px 미만) | **4.5 : 1** |
| 굵은 글자(700 이상)·24px 이상 글자·배지 글자 | **3 : 1** |
| 아이콘만 있는 버튼, 입력칸 테두리, 선택 표시 | 3 : 1 (바탕 대비) |
| 사용 안 함(disabled) 글자, 장식 구분선 | 기준 없음. 단 "안 보여서 못 읽는" 정보는 두지 않는다 |

- 계산은 WCAG 상대 휘도 공식 그대로 쓴다(목업 `lum()`·`contrast()`).
- 사용자 본문 보정은 **4.6** 을 목표로 계산한다(반올림·글꼴 렌더링 여유 0.1).

### A-2. 기준 바탕색
글자는 "그 글자가 놓일 수 있는 바탕 중 가장 불리한 쪽"에서 기준을 넘어야 한다.

| 테마 | 화면 | 바탕 (휘도) | 쓰는 곳 |
|---|---|---|---|
| 라이트 | 기존(classic) | `#FAFAF8` (0.955) body, `#FFFFFF` 카드 | **본문 보정 기준 = `#FAFAF8`** |
| 라이트 | 새(v2) | `--v2-panel #FFFFFF`, `--v2-sub #F7F9FB`, `--v2-bg #F2F4F7` (0.903), `--v2-sel #EEF4FE` | 본문은 panel 위. 틀 글자는 `--v2-bg`·`--v2-sel` 위에서도 4.5 |
| 다크 | 기존(classic) | `#0f172a` (0.009) body·slate-900, `#1e293b` (0.022) slate-800 카드·표 머리 | **본문 보정 기준 = `#1E293B`** |
| 다크 | 새(v2) | `--v2-bg #0E1521`, `--v2-panel #151E2B`, `--v2-sub #111926`, `--v2-hover #1A2433`, `--v2-sel #1B2A44` (0.023) | `#1E293B` 기준 4.6 이면 `#1B2A44` 위에서도 4.5 이상 |

- 다크 기준을 `#0f172a` 가 아니라 **더 밝은 `#1E293B`** 로 잡는다. 여기서 4.6 이면 `#0f172a` 위에서는 약 5.6 이 된다.
- 라이트 기준을 흰색이 아니라 `#FAFAF8` 로 잡는다. 지금 팔레트의 빨강 `#dc2626` 은 여기서 4.62 로 통과해 **라이트 모양이 그대로** 남는다.

### A-3. 화면 두 벌 공통 원칙
1. **저장값은 바꾸지 않는다.** 본문 HTML 은 작성자가 고른 색 그대로 DB 에 남고, 보여 줄 때만 테마에 맞춘다(데이터 이전 없음).
2. **색상 계열은 지키고 밝기만 바꾼다.** 빨강은 다크에서 밝은 빨강, 남색은 밝은 남색. HSL 의 H·S 는 두고 L 만 움직인다.
3. **라이트에서 이미 기준을 넘는 색은 라이트에서 그대로.** 기준 미달인 색(연회색, 옅은 노랑 등)만 라이트에서 조금 어두워진다.
4. classic 화면은 **클래스 덧붙이기만** 한다. 라이트 모양은 그대로, `dark:` 쪽만 보강한다.
5. v2 화면은 `--v2-*` 변수를 먼저 쓴다. Tailwind 회색·파랑은 v2 안에서 이미 v2 색으로 바뀐다(index.css `.ui-v2 { --color-slate-*… }`).
6. 외부 라이브러리·글꼴을 추가하지 않는다. 색 계산은 직접 쓴 작은 함수로 한다(목업 참고, 약 60줄).

---

## B. 사용자 본문 규칙 (편집기에서 쓴 글·붙여넣은 글)

### B-1. 적용 범위
| 경로 | 선택자 | 방법 |
|---|---|---|
| 보기 화면 (일지·카드·문의·PR·관제문서, 9곳 모두 `DOMPurify.sanitize` 사용) | `.sw-content` | DOMPurify 전역 훅 `afterSanitizeAttributes` 한 곳 |
| 편집기 5곳 (`logs/CardEditor`·`CardInlineEdit`·`CardWriteItem`, `inquiry/InquiryDetailPanel`, `pr_batches/PrRichEditor`) | `.tiptap` (ProseMirror 뿌리) | TipTap 확장 `SwContrast` — ProseMirror **꾸밈(decoration)** 으로만 붙인다. `renderHTML` 을 고치면 저장 HTML 이 바뀌므로 쓰지 않는다 |

테마 판정은 지금처럼 `<html class="dark">` 하나다. 테마를 바꿔도 다시 그릴 필요가 없도록, 두 테마 값을 미리 CSS 변수로 붙이고 CSS 가 고른다.

### B-2. 붙이는 속성·변수 이름 (확정)
| 이름 | 붙는 곳 | 값 |
|---|---|---|
| `data-sw-fg` | 인라인 글자색이 있거나, 바탕 칠이 있는 요소 | `""`(값 없음) = 아래 두 변수 사용 / `"auto"` = 화면 기본 글자색을 따름 |
| `--sw-fg-l` / `--sw-fg-d` | `data-sw-fg=""` 요소의 `style` | 라이트용 / 다크용 글자색 `#RRGGBB` 또는 `currentColor`(= 위 글자색을 따름) |
| `data-sw-bg` | 인라인 `background-color`(형광펜 `mark` 포함)가 있는 요소 | `""` |
| `--sw-bg-l` / `--sw-bg-d` | `data-sw-bg` 요소의 `style` | 라이트용 / 다크용 바탕 `#RRGGBB` 또는 `transparent` |

- 원래 `style="color:…; background-color:…"` 는 지우지 않는다(정화된 결과에 변수만 더한다).
- 붙여넣기의 `<font color="…">` 도 같은 글자색으로 다룬다.

### B-3. 글자색 계산 규칙 (`color`)
입력: 저장된 색 `c` (`#rgb`·`#rrggbb`·`rgb()`·`rgba()`·이름색·`windowtext`). `inherit`·`currentColor`·`var(…)`·`transparent` 는 무시(속성 안 붙임).
1. **기본 글자 판정 (auto)** — 채도 차 `max(R,G,B) − min(R,G,B) < 32` 이고 휘도 `< 0.08`(거의 검정) 또는 `> 0.75`(거의 흰색)이면 `data-sw-fg="auto"`.
   - 붙여넣기의 `black`·`#000`·`windowtext`·`#0f172a`·`#374151`, 다크에서 쓴 `#e2e8f0`·`#fff` 가 여기에 든다. 두 테마 모두 화면 기본 글자색(라이트 `#1a1a2e`, 다크 `#e2e8f0`, v2 `--v2-text`)으로 보인다.
   - 결과로 "검정으로 칠한 글"은 라이트에서 거의 같은 색(`#1a1a2e`)으로, 다크에서 밝은 기본 글자로 보인다.
2. 그 밖의 색: 테마별 바탕 `bg` 에 대해 `fit(c, bg)`.
   - `bg` = 가장 가까운 조상 칠(B-4 결과, 그 테마에서 `transparent` 면 건너뜀). 없으면 라이트 `#FAFAF8`, 다크 `#1E293B`.
   - `fit`: `contrast(c, bg) ≥ 4.6` 이면 **c 그대로**. 아니면 HSL 로 바꿔 H·S 를 고정하고, 바탕이 어두우면(흰 글자가 검정보다 대비가 크면) L 을 올리고, 밝으면 L 을 내린다. 이분 탐색 20회로 **4.6 에 처음 닿는 L** 을 쓴다(원래 색에서 가장 덜 바뀐 색).
   - `--sw-fg-l = fit(c, 라이트 bg)`, `--sw-fg-d = fit(c, 다크 bg)`.
3. auto 글자 아래의 자식은 조상 색을 물려받지 않는다(계승을 끊는다).

계산 예 (보정 없이 → 보정 후):
| 저장값 | 라이트 표시 | 다크 표시 (#1E293B / #0f172a 대비) |
|---|---|---|
| `#1e3a8a` 진남색 | 그대로 (10.36) | `#708DE0` (4.58 / 5.59) |
| `#065f46` 진녹색 | 그대로 (7.68) | `#0AA479` (4.60 / 5.61) |
| `#b91c1c` 진빨강 | 그대로 (6.47) | `#E86868` (4.61 / 5.62) |
| `#92400e` 갈색 | 그대로 (7.09) | `#E96B1E` (4.59 / 5.60) |
| `#cbd5e1` 연회색(다크에서 씀) | `#577497` (4.83) | 그대로 (9.85 / 12.02) |
| `#d97706` 호박 | `#AC5E05` (4.82) — 라이트에서 조금 진해짐 | 그대로 (4.59 / 5.60) |
| `#0f172a`·`black` | auto (기본 글자) | auto (기본 글자) |

### B-4. 바탕 칠 규칙 (`background-color`, 형광펜 `mark` 포함)
바탕 색 `b` (알파 0.1 미만이면 무시). `Y` = 휘도, `ch` = 채도 차.

| 경우 | 판정 | `--sw-bg-l` | `--sw-bg-d` |
|---|---|---|---|
| 다크 웹에서 붙여넣은 검정 칠 | `Y < 0.02` 이고 `ch < 24` | `transparent` | `transparent` |
| **편집기 형광펜** (`<mark>`) | 태그가 `MARK` | `b` | `b` (형광펜은 다크에서도 형광펜) |
| 흰색에 가까운 칠 (붙여넣기 흰 바탕) | `Y ≥ 0.80` 이고 `ch < 24` | `b` | `transparent` |
| 글자 칠 (웹 노란 칠 등 `span`·`font`) | 블록이 아닌 태그 | `b` | `b` |
| 밝은 칸 (표 칸·문단의 회색·하늘색·연노랑) | 블록 태그이고 `Y ≥ 0.45` | `b` | 같은 색조 어두운 칸 `hsl(H, min(S, 35%), 20%)` |
| 진한 칸 (머리줄 남색 등) | 블록 태그이고 `Y < 0.45` | `b` | `b` |

블록 태그: `TABLE TBODY THEAD TR TD TH P DIV LI UL OL H1~H4 BLOCKQUOTE PRE`.

**칠 위의 글자** — 칠이 있는 요소는 항상 `data-sw-fg` 도 받는다.
- 자기·조상 글자색이 있으면(auto 제외) 그 테마의 칠에 대해 `fit` 한다. 예: 형광펜 `#fca5a5` 위 빨강 `#dc2626` → 라이트·다크 모두 `#941818` 로 진해짐(칠 대비 4.60).
- 글자색이 없거나 auto 면 그 테마에 칠이 남을 때 **칠에 맞는 기본 글자**: `#0f172a` 와 `#f1f5f9` 중 대비가 큰 쪽. 칠이 `transparent` 면 `currentColor`(화면 기본 글자).
- 따라서 **형광펜 위 글자는 두 테마 모두 진한 남색 `#0f172a`** 이다(지금 다크에서는 `#e2e8f0` 이 노란 바탕에 1.06 으로 묻힌다). TipTap 이 붙이는 `color: inherit` 는 아래 CSS 의 `!important` 가 이긴다.

### B-5. 표 테두리·머리줄·링크 칩 (CSS 만)
| 요소 | 라이트 | 다크 classic | 다크 v2 |
|---|---|---|---|
| 본문 기본 글자 | 상속 (`#1a1a2e`) | `#e2e8f0` | `var(--v2-text)` |
| `td`·`th`·`table` 테두리 | 지금 그대로(`#cbd5e1`, 붙여넣은 `#000` 도 그대로) | `#475569 !important` (붙여넣은 검정 테두리가 안 보이는 문제) | `var(--v2-line) !important` |
| `th` 바탕 (칠 없는 머리줄) | `#f8fafc` 그대로 | `#1e293b`, 글자 `#e2e8f0` | `var(--v2-sub)` |
| 카드 링크 `.sw-link`, `a[data-card-id]` | 지금 그대로 (5.49) | 바탕 `rgba(14,165,233,.14)` 글자 `#bae6fd` 테두리 `rgba(103,232,249,.28)` (10.9) | 같음 |
| 관제문서 링크 `.sw-td-link` | 그대로 | 바탕 `rgba(59,130,246,.15)` 글자 `#93c5fd` (8.2) | 같음 |
| 일지 링크 `.sw-log-link` | 그대로 (5.98) | 바탕 `rgba(139,92,246,.15)` 글자 `#c4b5fd` (8.2) | 같음 |
| 일반 링크 `a` (칩·색 지정 아님) | 그대로 (`#2563eb`, 5.17) | `#93c5fd` (9.90) — 지금 `#2563eb` 은 3.45 | 같음 |

지금 다크 링크·표 규칙은 `.dark :is(.bg-slate-900, …) .sw-content` 안에서만 걸린다. **조상 바탕과 상관없이 `.dark .sw-content` 로 넓힌다**(기존 규칙은 지우지 않아도 같은 값이라 충돌 없음). 이렇게 하면 `bg-slate-800`·v2 패널 위 본문도 보정된다.
> 전제: `.sw-content` 를 감싸는 상자는 다크에서 반드시 어두운 바탕이어야 한다(C 장 배경 짝). 다크에서 흰 상자 안에 본문을 두면 밝은 글자가 흰 바탕에 놓인다 — 점검표 D-1 의 3번.

### B-6. CSS (index.css 에 그대로 추가 — 주석 안에 별표+슬래시 금지)
```css
/* 사용자 본문 글자색·칠: 저장값은 그대로, 테마별 표시값은 data-sw-* 변수로 (작업 010) */
:is(.sw-content, .tiptap) [data-sw-fg] { color: var(--sw-fg-l) !important; }
.dark :is(.sw-content, .tiptap) [data-sw-fg] { color: var(--sw-fg-d) !important; }
:is(.sw-content, .tiptap) [data-sw-fg="auto"],
.dark :is(.sw-content, .tiptap) [data-sw-fg="auto"] { color: inherit !important; }
:is(.sw-content, .tiptap) [data-sw-bg] { background-color: var(--sw-bg-l) !important; }
.dark :is(.sw-content, .tiptap) [data-sw-bg] { background-color: var(--sw-bg-d) !important; }

.dark :is(.sw-content, .tiptap) { color: #e2e8f0; }
.dark .ui-v2 :is(.sw-content, .tiptap), .ui-v2.dark :is(.sw-content, .tiptap) { color: var(--v2-text); }
.dark :is(.sw-content, .tiptap) :is(table, th, td) { border-color: #475569 !important; }
.dark :is(.sw-content, .tiptap) th:not([data-sw-bg]) { background: #1e293b; color: #e2e8f0; }
:is(.dark .ui-v2, .ui-v2.dark) :is(.sw-content, .tiptap) :is(table, th, td) { border-color: var(--v2-line) !important; }
:is(.dark .ui-v2, .ui-v2.dark) :is(.sw-content, .tiptap) th:not([data-sw-bg]) { background: var(--v2-sub); }
.dark :is(.sw-content, .tiptap) a:not(.sw-link, .sw-td-link, .sw-log-link, [data-card-id], [data-sw-fg]) { color: #93c5fd; }
.dark .sw-content :is(a[data-card-id], .sw-link) { background: rgba(14,165,233,.14); color: #bae6fd; border-color: rgba(103,232,249,.28); }
.dark .sw-content .sw-td-link { background: rgba(59,130,246,.15); color: #93c5fd; border-color: rgba(96,165,250,.3); }
.dark .sw-content .sw-log-link { background: rgba(139,92,246,.15); color: #c4b5fd; border-color: rgba(167,139,250,.3); }

/* 인쇄(한장 보기 인쇄)는 종이가 흰색이므로 라이트 값 */
@media print {
  .dark :is(.sw-content, .tiptap) [data-sw-fg] { color: var(--sw-fg-l) !important; }
  .dark :is(.sw-content, .tiptap) [data-sw-bg] { background-color: var(--sw-bg-l) !important; }
}
```
- index.css 의 규칙은 레이어 밖이라 Tailwind 유틸리티(`CardContentView` 의 `[&_a]:text-blue-600`, `[&_.sw-link]:bg-blue-100` 등)를 이긴다. 그래서 `components/logs/` 에 새 클래스를 더할 필요가 없고 `@source inline` 등록도 이 CSS 에는 필요 없다.
- `[data-sw-fg="auto"]` 규칙은 다크 규칙보다 구체성이 높아야 하므로 두 줄 모두 적는다(위 그대로).

### B-7. 코드 위치 (코더용)
| 파일 (새로 만듦) | 내용 | 줄 수 목표 |
|---|---|---|
| `frontend/src/utils/swColor.ts` | `parseColor`(이름색은 canvas `fillStyle` 로 정규화, `windowtext`→검정), `lum`, `contrast`, `toHsl`/`fromHsl`, `swFit`, `isAutoFg`, `swBg(tag, color)`, `inkFor`, 상수 `REF_L=#FAFAF8`·`REF_D=#1E293B`·`TARGET=4.6`. 결과를 `Map` 으로 캐시 | 100 |
| `frontend/src/utils/swContrast.ts` | `swMarkElement(el, parentCtx)` (목업 `swApply` 의 반복 안쪽), `installSwContrastHook()` — `DOMPurify.addHook('afterSanitizeAttributes', node => …)`. 조상 문맥은 `WeakMap<Element, {bgL,bgD,fg}>` 에서 `parentElement` 를 따라 찾는다(DOMPurify 는 문서 순서로 돌아 부모가 먼저 처리된다) | 80 |
| `frontend/src/lib/swContrastExtension.ts` | TipTap `Extension.create({ name: 'swContrast' })` + ProseMirror `Plugin`. 문서가 바뀔 때만 다시 계산: 글자 노드마다 `textStyle.attrs.color`·`highlight.attrs.color` 를 읽어 `Decoration.inline(from, to, { 'data-sw-fg': '' 또는 'auto', style: '--sw-fg-l:…;--sw-fg-d:…' })`. 형광펜 칠 자체는 두 테마 같은 값이라 꾸밈 불필요. 색 조합별 결과 캐시 | 60 |

| 파일 (고침) | 바뀌는 범위 |
|---|---|
| `frontend/src/main.tsx` | `installSwContrastHook()` 한 줄 호출(첫 렌더 전) |
| `frontend/src/lib/editorExtensions.ts` | `SwContrast` 내보내기 한 줄 |
| `components/logs/CardEditor.tsx`·`CardInlineEdit.tsx`·`CardWriteItem.tsx`, `inquiry/InquiryDetailPanel.tsx`, `pr_batches/PrRichEditor.tsx` | `extensions` 배열에 `SwContrast` 추가만 |
| `frontend/src/index.css` | B-6 블록 추가(기존 `.bg-slate-900` 한정 규칙은 그대로 둔다) |
| `components/logs/ToolbarColorPicker.tsx` | B-8 팔레트·안내 문구·다크 견본 |
| `frontend/src/styles/dark-safety.css` (새로 만듦) | C-6 의 CSS 그대로 |
| `frontend/src/index.css` 2행 | `@import "./styles/dark-safety.css";` 한 줄 (`@import "tailwindcss";` 바로 다음, 다른 규칙보다 앞) |
| `frontend/src/index.css` 142~165행 (기존 다크 표면 글자 보정 3개 규칙) | 각 `:is(.text-…)` 뒤에 `:not(.sw-keep-color)` 만 덧붙인다 — 지금은 다크 표면 안 검색어 강조(노란 칠 + `text-slate-900`)까지 밝은 글자로 바꿔 안 보인다 |
| `components/logs/LogRow.tsx` 138행 (`NEW` 노란 배지), `components/logs/LogRefCardModal.tsx` 21행 (검색어 `<mark>`), `components/skynet/SkynetSettingsDeptTab.tsx` 49행 (켜기/끄기 손잡이) | 클래스 끝에 `sw-keep-color` 한 단어. 일반 CSS 표지라 `@source inline` 등록 불필요 |

### B-8. 편집기 팔레트 (ToolbarColorPicker)
**글자색 16개** — 저장값은 라이트 색. 모두 흰 바탕 4.5 이상, 다크 표시값은 B-3 규칙으로 계산된 값(코드에 따로 적지 않는다). 4 × 4 칸 순서 그대로:

| 칸 | 이름 (`title`) | 저장값 | 흰 바탕 | #FAFAF8 | #0f172a 보정 없이 | 다크 표시값 | #0f172a | #1e293b |
|---|---|---|---|---|---|---|---|---|
| 1-1 | 회색 | `#475569` | 7.58 | 7.25 | 2.36 | `#8192AA` | 5.63 | 4.62 |
| 1-2 | 연한 회색 | `#64748b` | 4.76 | 4.55 | 3.75 | `#8392A6` | 5.63 | 4.62 |
| 1-3 | 갈색 | `#92400e` | 7.09 | 6.78 | 2.52 | `#E96B1E` | 5.60 | 4.59 |
| 1-4 | 진빨강 | `#991b1b` | 8.31 | 7.95 | 2.15 | `#E56A6A` | 5.61 | 4.60 |
| 2-1 | 빨강 | `#dc2626` | 4.83 | 4.62 | 3.70 | `#E76969` | 5.63 | 4.61 |
| 2-2 | 주황 | `#c2410c` | 5.18 | 4.96 | 3.45 | `#F26429` | 5.64 | 4.62 |
| 2-3 | 호박 | `#b45309` | 5.02 | 4.81 | 3.56 | `#E96C0C` | 5.62 | 4.61 |
| 2-4 | 연두 | `#4d7c0f` | 4.99 | 4.78 | 3.58 | `#64A013` | 5.59 | 4.58 |
| 3-1 | 초록 | `#15803d` | 5.02 | 4.80 | 3.56 | `#1BA64F` | 5.62 | 4.61 |
| 3-2 | 청록 | `#0f766e` | 5.47 | 5.24 | 3.26 | `#15A196` | 5.59 | 4.58 |
| 3-3 | 하늘 | `#0369a1` | 5.93 | 5.68 | 3.01 | `#0497E8` | 5.61 | 4.60 |
| 3-4 | 파랑 | `#2563eb` | 5.17 | 4.95 | 3.45 | `#608DF0` | 5.58 | 4.57 |
| 4-1 | 남색 | `#4338ca` | 7.90 | 7.56 | 2.26 | `#8D86DF` | 5.62 | 4.60 |
| 4-2 | 보라 | `#7c3aed` | 5.70 | 5.45 | 3.13 | `#A578F3` | 5.59 | 4.58 |
| 4-3 | 자주 | `#a21caf` | 6.32 | 6.05 | 2.82 | `#D95CE5` | 5.62 | 4.61 |
| 4-4 | 분홍 | `#be185d` | 6.04 | 5.78 | 2.96 | `#EB5F99` | 5.64 | 4.62 |

빠진 색과 이유: 검정 `#0f172a`·진회색 `#374151` (= 기본 글자와 같아 "색 해제"로 충분, 다크에서 auto 처리), 연회색 `#cbd5e1` (라이트 1.48 로 안 보임), `#ea580c`·`#d97706`·`#16a34a`·`#0891b2` (라이트 3.0~3.7 로 기준 미달 → 같은 계열의 진한 색으로 교체). 기존 글에 남은 이 색들은 B-3 규칙이 보여 줄 때 맞춘다.

**형광펜 16개** — 두 테마 같은 바탕, 위 글자는 `#0f172a`. 모두 Tailwind 200 단계(진노랑만 300). 흰 바탕과 1.16~1.49 로 구분되고, 글자 대비는 최저 11.97.

| 칸 | 이름 | 값 | 흰 바탕과 구분 | #0f172a 바탕과 구분 | 글자 #0f172a | 지금 다크 글자 #e2e8f0 |
|---|---|---|---|---|---|---|
| 1-1 | 노랑 | `#fef08a` | 1.16 | 15.34 | 15.34 | 1.06 |
| 1-2 | 진노랑 | `#fde047` | 1.32 | 13.54 | 13.54 | 1.07 |
| 1-3 | 살구 | `#fde68a` | 1.25 | 14.33 | 14.33 | 1.01 |
| 1-4 | 주황 | `#fed7aa` | 1.35 | 13.19 | 13.19 | 1.10 |
| 2-1 | 빨강 | `#fecaca` | 1.45 | 12.34 | 12.34 | 1.17 |
| 2-2 | 분홍 | `#fbcfe8` | 1.38 | 12.92 | 12.92 | 1.12 |
| 2-3 | 자주 | `#f5d0fe` | 1.37 | 13.04 | 13.04 | 1.11 |
| 2-4 | 보라 | `#ddd6fe` | 1.39 | 12.86 | 12.86 | 1.13 |
| 3-1 | 남색 | `#c7d2fe` | 1.49 | 11.97 | 11.97 | 1.21 |
| 3-2 | 파랑 | `#bfdbfe` | 1.42 | 12.56 | 12.56 | 1.15 |
| 3-3 | 하늘 | `#bae6fd` | 1.33 | 13.45 | 13.45 | 1.08 |
| 3-4 | 물빛 | `#a5f3fc` | 1.25 | 14.30 | 14.30 | 1.01 |
| 4-1 | 청록 | `#99f6e4` | 1.26 | 14.16 | 14.16 | 1.02 |
| 4-2 | 초록 | `#bbf7d0` | 1.21 | 14.73 | 14.73 | 1.02 |
| 4-3 | 연두 | `#d9f99d` | 1.17 | 15.29 | 15.29 | 1.06 |
| 4-4 | 회색 | `#e2e8f0` | 1.23 | 14.48 | 14.48 | 1.00 |

빠진 색: `#ecfeff`·`#f5f3ff`·`#fdf4ff`·`#fff3cd` 등 흰색에 가까운 칠(흰 카드 위에서 칠이 안 보임). 형광펜 위에 색 글자를 쓰면(예: 남색 칠 + 연한 회색 글자 3.19) 보여 줄 때 칠에 맞춰 진해진다(계산 후 최저 4.57).

**팔레트 화면 (ToolbarColorPicker)** — 기능·버튼 이름은 그대로("색상 해제", "형광펜 해제").
```
┌ 글자 색상 ─────────────────┐   192px 폭 그대로
│ [■][■][■][■]               │   견본 32px, title = 이름 (예: "빨강")
│ [■][■][■][■]               │   다크 테마에서는 견본을 다크 표시값으로 칠한다
│ [■][■][■][■]               │   (= 다크에서 보이는 모양 그대로 고른다)
│ [■][■][■][■]               │
│ 고르지 않으면 화면에 맞는     │   안내 11px, 라이트 text-slate-500 / 다크 dark:text-slate-400
│ 기본 글자색으로 보입니다.     │   (형광펜 쪽: "형광펜 위 글자는 진하게 보입니다.")
│ [        색상 해제        ]   │
└────────────────────────────┘
```
- 견본 `title` 을 hex 에서 이름으로 바꾼다(근무자는 hex 를 읽지 않는다). 버튼 동작·저장값은 그대로 라이트 hex.
- 안내 문구 클래스 `mb-[8px] text-[11px] leading-[16px] text-slate-500 dark:text-slate-400` — `components/logs/` 라 index.css `@source inline("mb-[8px] leading-[16px] text-[11px] text-slate-500 dark:text-slate-400")` 에 등록한다(`text-[11px]`·`text-slate-500`·`dark:text-slate-400` 은 이미 이 파일에서 쓰여 있으나 이 폴더는 Tailwind 가 읽지 않으므로 새 조합 전부를 inline 에 적는다).

---

## C. 화면 틀 규칙 (Tailwind 클래스)

수치는 Tailwind 기본 팔레트(v3 hex 기준, v4 OKLCH 값과 ±0.1 이내) 로 계산했다.

### C-1. 글자색 짝 (라이트 → 다크)
| 용도 | 라이트 | 흰 바탕 대비 | 다크 짝 | #0f172a / #1e293b 대비 |
|---|---|---|---|---|
| 제목·강한 글자 | `text-slate-900` / `text-slate-800` | 17.9 / 14.6 | `dark:text-slate-100` | 16.3 / 13.4 |
| 본문 | `text-slate-700` | 10.35 | `dark:text-slate-200` | 14.5 / 11.9 |
| 보조 글 | `text-slate-600` | 7.58 | `dark:text-slate-300` | 12.0 / 9.85 |
| **안내문(muted) 최소** | `text-slate-500` | 4.76 (slate-100 위 4.34 → 그 위에서는 `slate-600`) | `dark:text-slate-400` | 6.96 / 5.71 (slate-700 위 4.04 → 그 위에서는 `slate-300`) |
| 쓰지 않음 (글자) | `text-slate-400` | 2.56 | `dark:text-slate-500` | 3.75 / 3.07 |
| 빨강 (오류·삭제) | `text-red-700` (`red-600`) | 6.47 (4.83) | `dark:text-red-300` (`dark:text-red-400`) | 9.41 / 7.71 (6.45 / 5.29) |
| 주황 | `text-orange-700` | 5.18 | `dark:text-orange-300` | 10.6 / 8.67 |
| 호박 (주의) | `text-amber-700` | 5.02 | `dark:text-amber-300` | 12.4 / 10.2 |
| 초록 (완료) | `text-green-700` / `text-emerald-700` | 5.02 / 5.48 | `dark:text-green-300` / `dark:text-emerald-300` | 12.7 / 10.4 · 11.7 / 9.6 |
| 하늘·파랑 (링크·정보) | `text-sky-700` / `text-blue-700` | 5.93 / 6.70 | `dark:text-sky-300` / `dark:text-blue-300` | 10.7 / 8.77 · 9.90 / 8.11 |
| 보라 | `text-violet-700` | 7.10 | `dark:text-violet-300` | 9.67 / 7.92 |
| 청록 | `text-cyan-700` | 5.36 | `dark:text-cyan-300` | 12.3 / 10.1 |

- **라이트 600 단계 중 흰 바탕 4.5 미달**: orange 3.56, amber 3.19, green 3.30, emerald 3.77, sky 4.10, cyan 3.68. 새 코드는 이 계열 글자를 **700** 으로 쓴다. 기존 classic 라이트의 600 은 바꾸지 않는다(라이트 불변). 굵은 글자(3:1)라면 그대로 둬도 기준 안이다.
- 다크 짝은 hue 300 이 기본. 400 은 red·blue 의 굵은 글자나 아이콘에만.
- 입력칸 placeholder: 새 코드 `placeholder:text-slate-500 dark:placeholder:text-slate-400`. 기존 `placeholder:text-slate-400` 은 classic 라이트에서 그대로 둔다.

### C-2. 밝은 바탕 짝
| 라이트 | 다크 짝 | 비고 |
|---|---|---|
| `bg-white` (페이지 위 카드·패널) | `dark:bg-slate-900` | 같은 파일의 이웃 패널과 맞춘다 |
| `bg-white` (팝업·카드 안에 띄운 상자) | `dark:bg-slate-800` | |
| `bg-slate-50` / `bg-gray-50` | `dark:bg-slate-800/60` | |
| `bg-slate-100` | `dark:bg-slate-800` | |
| `bg-slate-200` | `dark:bg-slate-700` | 그 위 글자는 `dark:text-slate-100` |
| `hover:bg-slate-50` / `hover:bg-slate-100` | `dark:hover:bg-slate-800` | |
| `bg-{색}-50` | `dark:bg-{색}-500/10` | |
| `bg-{색}-100` | `dark:bg-{색}-500/15` | |
| `bg-{색}-200` | `dark:bg-{색}-500/25` | |
| `border-slate-200` / `-300` | `dark:border-slate-700` | |
| `border-{색}-200` / `-300` | `dark:border-{색}-500/40` | |

### C-3. 배지·상태색
| 종류 | 라이트 | 다크 | 대비 (라이트 / 다크 slate-900 위, slate-800 위) |
|---|---|---|---|
| 옅은 배지 | `bg-{색}-100 text-{색}-700` | `dark:bg-{색}-500/15 dark:text-{색}-300` | red 5.30 / 8.16·6.75, amber 4.51 / 9.66·7.75, green 4.57 / 9.90·8.02, blue 5.49 / 8.20·6.72, sky 5.17 / 8.56·6.89, emerald 4.84 / 9.30·7.45, violet 5.98 / 8.23·6.72, orange 4.52 / 8.71·7.10 |
| 진한 배지 (흰 글자) | `bg-{색}-600 text-white` 는 red 4.83·blue 5.17·violet 5.70·indigo 6.29 만. 나머지 색은 `bg-{색}-700 text-white` (5.02 이상) | 같은 클래스 (다크에서도 같은 칠) | |
| 노랑·호박 진한 배지 | `bg-amber-500 text-slate-900` (8.31). `text-white` 금지 (2.15) | 같음 | |
| 근무 구분 (v2) | `.v2-shift[data-shift]` 변수 그대로 | 그대로 | 주간 5.80/7.53, 야간 7.38/7.27, 주야 5.61/7.36 — 이미 통과 |

### C-4. classic 화면 고치는 법
- 클래스 **뒤에 `dark:` 짝만 덧붙인다.** 라이트 클래스는 지우거나 바꾸지 않는다.
- 예: `text-slate-700` → `text-slate-700 dark:text-slate-200`, `bg-white border-slate-200` → `bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-700`, `bg-red-50 text-red-700` → `bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300`.
- 짝 없는 옛 클래스는 C-6 안전망이 다크에서 받친다. 이번 작업에서 손으로 고칠 곳은 C-7 표뿐이고, 나머지 파일은 다음에 그 파일을 고칠 때 이 규칙대로 짝을 적는다.
- **`components/logs/` 의 새 `dark:` 클래스는 Tailwind 가 읽지 않는다.** 덧붙인 클래스를 모두 index.css `@source inline("…")` 에 같은 문자열로 등록한다(예: `@source inline("dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:bg-red-500/10 dark:text-red-300")`). 폴더 전체 `@source` 는 금지.
- 높이·간격을 새로 정할 때는 px 로 적는다(`min-h-[40px]`, 이 프로젝트에서 `min-h-9` = 40.5px).
- `[@media(...)]:` 같은 클래스는 문자열 조합 금지, 통째로 적는다.

### C-5. v2 화면
- 글자는 `v2:text-[var(--v2-text)]`, 보조 글은 `v2:text-[var(--v2-muted)]`, 바탕은 `v2:bg-[var(--v2-panel)]`·`--v2-sub`, 선 `--v2-line`. `v2Styles.ts` 묶음을 먼저 쓴다.
- v2 안에서는 Tailwind slate·gray·sky·blue 가 v2 색으로 바뀌므로 classic 의 `dark:` 짝이 그대로 v2 색으로 맞춰진다. 별도 클래스 불필요.
- **변수 조정 제안 1건**: 라이트 `--v2-muted #6B7685` 가 `--v2-bg #F2F4F7` 위 4.18, `--v2-sel #EEF4FE` 위 4.17 로 기준 미달. **`#606B7A`** 로 바꾸면 4.91 / 4.90 (흰 패널 5.41). 다크 `--v2-muted #8A96A6` 은 panel 5.58·sel 4.79 로 통과, 그대로.
- v2 라이트의 `text-slate-400`(= `#8C97A6`, 흰 바탕 2.96)은 글자에 쓰지 않는다(classic 과 같은 규칙).

### C-6. 다크 안전망 CSS (`src/styles/dark-safety.css`)
`dark:` 짝 없이 남은 옛 클래스(조사 시점 글자 187곳·바탕 91곳·안내문 `text-slate-500` 113곳, 80여 파일)를 **컴포넌트를 고치지 않고** 다크에서 받친다.
- 걸리는 조건: `<html class="dark">` 이고, 그 요소의 실제 class 문자열에 `dark:text-`(바탕은 `dark:bg-`, 마우스 올림은 `dark:hover:`, 테두리는 `dark:border-`)가 **없을 때만**. 조건부로 붙는 클래스도 화면에 붙은 최종 문자열로 판단하므로 정적 grep 보다 정확하다. v2 에서는 `v2:text-`·`v2:bg-` 등이 있어도 건너뛴다(v2 변수가 이미 맞춤).
- 라이트는 한 줄도 안 바뀐다(모든 규칙이 `html.dark` 아래). 인쇄도 안 바뀐다(`@media screen`).
- 값: 회색 글자 900·800→slate-100, 700→200, 600→300, 500→400 / 상태색 글자 700~900→300, 600→400 / `bg-white`·`slate-100`→slate-800, `slate-50`→slate-800 60%, `slate-200`→slate-700 / 상태색 칠 50·100·200 → 그 색 500 의 10·15·25% / 회색 테두리 200·300→slate-700. 변수 `var(--color-…, 대체값)` 를 쓰므로 v2 에서는 v2 회색·파랑으로 나온다.
- 끄기: 다크에서도 밝은 칠을 그대로 둘 요소(진한 노랑 배지, 켜기/끄기 손잡이, 흰 종이 미리보기)는 클래스에 `sw-keep-color`.
- 한계: 같은 요소의 `group-hover:`·`disabled:`·`aria-*:` 글자·바탕 변형은 다크에서 이 규칙에 진다(색 유지가 읽힘보다 덜 중요해 받아들임). 고쳐야 하면 그 요소에 `dark:` 짝을 직접 적는다.
- 이 파일은 **안전망**이다. 새 코드·손대는 파일은 C-1~C-3 짝을 직접 적고, 이 규칙에 기대지 않는다. 짝을 적으면 그 요소에서는 이 규칙이 자동으로 빠진다.
- 주석 안에 별표+슬래시를 쓰지 않는다(아래 그대로 옮기면 안전).

```css
/* 작업 010 다크 안전망: dark 짝 없이 남은 화면 틀 색을 다크에서만 받친다. 라이트·인쇄는 그대로.
   새 코드는 기대지 말고 짝을 직접 적는다. 끄기: 요소에 sw-keep-color */
@media screen {
  /* 1. 글자: 회색 */
  :where(html.dark:not(.ui-v2)) :is(.text-slate-900, .text-slate-800, .text-gray-900, .text-gray-800, .text-black):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-slate-900, .text-slate-800, .text-gray-900, .text-gray-800, .text-black):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-slate-100, #f1f5f9); }
  :where(html.dark:not(.ui-v2)) :is(.text-slate-700, .text-gray-700):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-slate-700, .text-gray-700):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-slate-200, #e2e8f0); }
  :where(html.dark:not(.ui-v2)) :is(.text-slate-600, .text-gray-600):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-slate-600, .text-gray-600):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-slate-300, #cbd5e1); }
  :where(html.dark:not(.ui-v2)) :is(.text-slate-500, .text-gray-500):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-slate-500, .text-gray-500):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-slate-400, #94a3b8); }
  /* 2. 글자: 상태색 (700 이상 -> 300, 600 -> 400) */
  :where(html.dark:not(.ui-v2)) :is(.text-red-700, .text-red-800, .text-red-900):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-red-700, .text-red-800, .text-red-900):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-red-300, #fca5a5); }
  :where(html.dark:not(.ui-v2)) :is(.text-red-600):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-red-600):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-red-400, #f87171); }
  :where(html.dark:not(.ui-v2)) :is(.text-orange-700, .text-orange-800, .text-orange-900):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-orange-700, .text-orange-800, .text-orange-900):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-orange-300, #fdba74); }
  :where(html.dark:not(.ui-v2)) :is(.text-orange-600):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-orange-600):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-orange-400, #fb923c); }
  :where(html.dark:not(.ui-v2)) :is(.text-amber-700, .text-amber-800, .text-amber-900):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-amber-700, .text-amber-800, .text-amber-900):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-amber-300, #fcd34d); }
  :where(html.dark:not(.ui-v2)) :is(.text-amber-600):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-amber-600):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-amber-400, #fbbf24); }
  :where(html.dark:not(.ui-v2)) :is(.text-yellow-700, .text-yellow-800, .text-yellow-900):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-yellow-700, .text-yellow-800, .text-yellow-900):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-yellow-300, #fde047); }
  :where(html.dark:not(.ui-v2)) :is(.text-yellow-600):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-yellow-600):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-yellow-400, #facc15); }
  :where(html.dark:not(.ui-v2)) :is(.text-green-700, .text-green-800, .text-green-900):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-green-700, .text-green-800, .text-green-900):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-green-300, #86efac); }
  :where(html.dark:not(.ui-v2)) :is(.text-green-600):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-green-600):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-green-400, #4ade80); }
  :where(html.dark:not(.ui-v2)) :is(.text-emerald-700, .text-emerald-800, .text-emerald-900):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-emerald-700, .text-emerald-800, .text-emerald-900):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-emerald-300, #6ee7b7); }
  :where(html.dark:not(.ui-v2)) :is(.text-emerald-600):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-emerald-600):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-emerald-400, #34d399); }
  :where(html.dark:not(.ui-v2)) :is(.text-sky-700, .text-sky-800, .text-sky-900):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-sky-700, .text-sky-800, .text-sky-900):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-sky-300, #7dd3fc); }
  :where(html.dark:not(.ui-v2)) :is(.text-sky-600):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-sky-600):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-sky-400, #38bdf8); }
  :where(html.dark:not(.ui-v2)) :is(.text-blue-700, .text-blue-800, .text-blue-900):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-blue-700, .text-blue-800, .text-blue-900):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-blue-300, #93c5fd); }
  :where(html.dark:not(.ui-v2)) :is(.text-blue-600):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-blue-600):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-blue-400, #60a5fa); }
  :where(html.dark:not(.ui-v2)) :is(.text-indigo-700, .text-indigo-800, .text-indigo-900):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-indigo-700, .text-indigo-800, .text-indigo-900):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-indigo-300, #a5b4fc); }
  :where(html.dark:not(.ui-v2)) :is(.text-indigo-600):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-indigo-600):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-indigo-400, #818cf8); }
  :where(html.dark:not(.ui-v2)) :is(.text-violet-700, .text-violet-800, .text-violet-900):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-violet-700, .text-violet-800, .text-violet-900):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-violet-300, #c4b5fd); }
  :where(html.dark:not(.ui-v2)) :is(.text-violet-600):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-violet-600):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-violet-400, #a78bfa); }
  :where(html.dark:not(.ui-v2)) :is(.text-purple-700, .text-purple-800, .text-purple-900):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-purple-700, .text-purple-800, .text-purple-900):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-purple-300, #d8b4fe); }
  :where(html.dark:not(.ui-v2)) :is(.text-purple-600):not([class*="dark:text-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.text-purple-600):not([class*="dark:text-"], .sw-keep-color, [class*="v2:text-"]) { color: var(--color-purple-400, #c084fc); }
  /* 3. 바탕: 흰색·회색 */
  :where(html.dark:not(.ui-v2)) :is(.bg-white):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-white):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: var(--color-slate-800, #1e293b); }
  :where(html.dark:not(.ui-v2)) :is(.bg-slate-50, .bg-gray-50):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-slate-50, .bg-gray-50):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(30, 41, 59, 0.6); }
  :where(html.dark:not(.ui-v2)) :is(.bg-slate-100, .bg-gray-100):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-slate-100, .bg-gray-100):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: var(--color-slate-800, #1e293b); }
  :where(html.dark:not(.ui-v2)) :is(.bg-slate-200, .bg-gray-200):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-slate-200, .bg-gray-200):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: var(--color-slate-700, #334155); }
  /* 4. 바탕: 상태색 (50 -> 10%, 100 -> 15%, 200 -> 25%) */
  :where(html.dark:not(.ui-v2)) :is(.bg-red-50):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-red-50):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(239,68,68, 0.10); }
  :where(html.dark:not(.ui-v2)) :is(.bg-red-100):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-red-100):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(239,68,68, 0.15); }
  :where(html.dark:not(.ui-v2)) :is(.bg-red-200):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-red-200):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(239,68,68, 0.25); }
  :where(html.dark:not(.ui-v2)) :is(.bg-orange-50):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-orange-50):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(249,115,22, 0.10); }
  :where(html.dark:not(.ui-v2)) :is(.bg-orange-100):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-orange-100):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(249,115,22, 0.15); }
  :where(html.dark:not(.ui-v2)) :is(.bg-orange-200):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-orange-200):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(249,115,22, 0.25); }
  :where(html.dark:not(.ui-v2)) :is(.bg-amber-50):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-amber-50):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(245,158,11, 0.10); }
  :where(html.dark:not(.ui-v2)) :is(.bg-amber-100):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-amber-100):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(245,158,11, 0.15); }
  :where(html.dark:not(.ui-v2)) :is(.bg-amber-200):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-amber-200):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(245,158,11, 0.25); }
  :where(html.dark:not(.ui-v2)) :is(.bg-yellow-50):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-yellow-50):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(234,179,8, 0.10); }
  :where(html.dark:not(.ui-v2)) :is(.bg-yellow-100):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-yellow-100):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(234,179,8, 0.15); }
  :where(html.dark:not(.ui-v2)) :is(.bg-yellow-200):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-yellow-200):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(234,179,8, 0.25); }
  :where(html.dark:not(.ui-v2)) :is(.bg-green-50):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-green-50):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(34,197,94, 0.10); }
  :where(html.dark:not(.ui-v2)) :is(.bg-green-100):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-green-100):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(34,197,94, 0.15); }
  :where(html.dark:not(.ui-v2)) :is(.bg-green-200):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-green-200):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(34,197,94, 0.25); }
  :where(html.dark:not(.ui-v2)) :is(.bg-emerald-50):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-emerald-50):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(16,185,129, 0.10); }
  :where(html.dark:not(.ui-v2)) :is(.bg-emerald-100):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-emerald-100):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(16,185,129, 0.15); }
  :where(html.dark:not(.ui-v2)) :is(.bg-emerald-200):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-emerald-200):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(16,185,129, 0.25); }
  :where(html.dark:not(.ui-v2)) :is(.bg-sky-50):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-sky-50):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(14,165,233, 0.10); }
  :where(html.dark:not(.ui-v2)) :is(.bg-sky-100):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-sky-100):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(14,165,233, 0.15); }
  :where(html.dark:not(.ui-v2)) :is(.bg-sky-200):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-sky-200):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(14,165,233, 0.25); }
  :where(html.dark:not(.ui-v2)) :is(.bg-blue-50):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-blue-50):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(59,130,246, 0.10); }
  :where(html.dark:not(.ui-v2)) :is(.bg-blue-100):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-blue-100):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(59,130,246, 0.15); }
  :where(html.dark:not(.ui-v2)) :is(.bg-blue-200):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-blue-200):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(59,130,246, 0.25); }
  :where(html.dark:not(.ui-v2)) :is(.bg-indigo-50):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-indigo-50):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(99,102,241, 0.10); }
  :where(html.dark:not(.ui-v2)) :is(.bg-indigo-100):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-indigo-100):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(99,102,241, 0.15); }
  :where(html.dark:not(.ui-v2)) :is(.bg-indigo-200):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-indigo-200):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(99,102,241, 0.25); }
  :where(html.dark:not(.ui-v2)) :is(.bg-violet-50):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-violet-50):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(139,92,246, 0.10); }
  :where(html.dark:not(.ui-v2)) :is(.bg-violet-100):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-violet-100):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(139,92,246, 0.15); }
  :where(html.dark:not(.ui-v2)) :is(.bg-violet-200):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-violet-200):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(139,92,246, 0.25); }
  :where(html.dark:not(.ui-v2)) :is(.bg-purple-50):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-purple-50):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(168,85,247, 0.10); }
  :where(html.dark:not(.ui-v2)) :is(.bg-purple-100):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-purple-100):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(168,85,247, 0.15); }
  :where(html.dark:not(.ui-v2)) :is(.bg-purple-200):not([class*="dark:bg-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.bg-purple-200):not([class*="dark:bg-"], .sw-keep-color, [class*="v2:bg-"]) { background-color: rgba(168,85,247, 0.25); }
  /* 5. 마우스 올림 */
  :where(html.dark:not(.ui-v2)) :is(.hover\:bg-slate-50:hover, .hover\:bg-slate-100:hover, .hover\:bg-gray-50:hover, .hover\:bg-gray-100:hover):not([class*="dark:hover:"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.hover\:bg-slate-50:hover, .hover\:bg-slate-100:hover, .hover\:bg-gray-50:hover, .hover\:bg-gray-100:hover):not([class*="dark:hover:"], .sw-keep-color, [class*="v2:hover:"]) { background-color: var(--color-slate-800, #1e293b); }
  :where(html.dark:not(.ui-v2)) :is(.hover\:text-slate-600:hover, .hover\:text-slate-700:hover, .hover\:text-slate-800:hover, .hover\:text-slate-900:hover):not([class*="dark:hover:"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.hover\:text-slate-600:hover, .hover\:text-slate-700:hover, .hover\:text-slate-800:hover, .hover\:text-slate-900:hover):not([class*="dark:hover:"], .sw-keep-color, [class*="v2:hover:"]) { color: var(--color-slate-100, #f1f5f9); }
  :where(html.dark:not(.ui-v2)) :is(.hover\:text-blue-600:hover, .hover\:text-blue-700:hover):not([class*="dark:hover:"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.hover\:text-blue-600:hover, .hover\:text-blue-700:hover):not([class*="dark:hover:"], .sw-keep-color, [class*="v2:hover:"]) { color: var(--color-blue-300, #93c5fd); }
  :where(html.dark:not(.ui-v2)) :is(.hover\:text-red-600:hover, .hover\:text-red-700:hover):not([class*="dark:hover:"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.hover\:text-red-600:hover, .hover\:text-red-700:hover):not([class*="dark:hover:"], .sw-keep-color, [class*="v2:hover:"]) { color: var(--color-red-300, #fca5a5); }
  /* 6. 테두리 */
  :where(html.dark:not(.ui-v2)) :is(.border-slate-200, .border-slate-300, .border-gray-200, .border-gray-300):not([class*="dark:border-"], .sw-keep-color),
  :where(html.dark.ui-v2) :is(.border-slate-200, .border-slate-300, .border-gray-200, .border-gray-300):not([class*="dark:border-"], .sw-keep-color, [class*="v2:border-"]) { border-color: var(--color-slate-700, #334155); }
}
```

### C-7. 손으로 고칠 곳 (안전망이 못 맡는 것)
| 우선 | 파일·행 | 지금 | 고칠 것 | 이유 |
|---|---|---|---|---|
| 1 | `index.css` 142~165행 | 다크 표면 안 `text-slate-900` 등을 `!important` 로 밝힘 | `:not(.sw-keep-color)` 덧붙임 | 노란 칠 위 검색어가 밝은 글자로 바뀌어 안 보임 |
| 1 | `logs/LogRow.tsx` 138 | `bg-yellow-400 text-yellow-900` NEW 배지 | `sw-keep-color` | 안전망이 글자만 밝히면 노란 바탕에 묻힘 |
| 1 | `logs/LogRefCardModal.tsx` 21 | 검색어 `<mark class="bg-yellow-300 text-slate-900 …">` | 클래스에 `sw-keep-color` | 같음 |
| 1 | `skynet/SkynetSettingsDeptTab.tsx` 49 | 켜기/끄기 손잡이 `bg-white` | `sw-keep-color` | 손잡이는 두 테마 흰색 |
| 2 | 조사로 찾은 80여 파일 | `dark:` 짝 없음 | **지금은 고치지 않음** — 안전망으로 다크 가독성 확보. 다음에 그 파일을 고칠 때 C-4 대로 짝을 적는다 | 요청한 것만 수정 원칙, classic 라이트 불변 |
| — | `logs/ReferencePanel.tsx`, `logs/LogInfoSection.tsx`, `logs/AdditionalWorkerSelector.tsx` | 짝 없음이 가장 많음 | 고치지 않음 | 어디서도 가져다 쓰지 않는 파일(import 0건) |
| — | `logs/LogMetaEditForm.tsx` 68, `logs/LogWriteHeader.tsx` 78 | `<option style="color:#1e293b; background:#fff">` | 그대로 | 펼친 목록이 흰 바탕+진한 글자로 이미 읽힘 |

근무자가 자주 보는 화면 중 안전망 효과가 큰 곳(검사 때 먼저 볼 곳): 업무 지시(`/tasks` — `TaskForm`·`TemplatePanel`·`TaskDetail`·`TaskList`, 다크 `#1e293b` 패널 위 `text-slate-800` 제목이 지금 1.0 대 수준), 일지 보기의 댓글(`LogDetailComments`), 연결 체인 창(`CardLinkChainModal`), 확인 창(`ConfirmDialog` — 흰 상자), 홈 카드 배지(`MyInProgressTasksCard`·`TodayWorkersCard`·`UnreadLogsCard`), 문의 상태 배지(`InquiryDetailPanel` 21~25), 상태 배지 공용(`utils/formatters.ts`·`utils/taskUtils.ts`).

---

## D. 점검 방법

### D-1. 새 화면·고친 화면 체크리스트 (4가지 조합 모두)
| 확인 | 라이트 classic | 다크 classic | 라이트 v2 | 다크 v2 |
|---|---|---|---|---|
| 1. 모든 글자 4.5 이상 (굵은 글자·배지 3 이상) — 개발자 도구 "대비" 또는 목업 계산식 | ☐ | ☐ | ☐ | ☐ |
| 2. 안내문이 라이트 slate-500 / 다크 slate-400 보다 옅지 않다 | ☐ | ☐ | ☐ | ☐ |
| 3. `.sw-content`·편집기를 감싼 상자가 다크에서 어두운 바탕이다(`bg-white` 에 `dark:bg-` 짝) | — | ☐ | — | ☐ |
| 4. `bg-white`·`bg-*-50/100/200`·`border-*-200` 에 `dark:` 짝이 있다 | — | ☐ | — | ☐ |
| 5. 라이트 classic 모양이 고치기 전과 같다(스크린샷 비교) | ☐ | — | — | — |
| 6. `components/logs/` 의 새 클래스가 `@source inline` 에 있다(실제로 색이 나오는지 화면 확인) | ☐ | ☐ | ☐ | ☐ |
| 7. 960px 반쪽 창·1600px 전체 창에서 확인 | ☐ | ☐ | ☐ | ☐ |

### D-2. 본문 시험 문장 (편집기에 쓰고 저장 → 반대 테마에서 보기)
1. 팔레트 16색 각각으로 "레이더 2번 재부팅 후 정상" 을 칠한다 → 다크에서 모두 읽히고 빨강은 빨강 계열로 보인다.
2. 형광펜 노랑으로 "야간 근무자 꼭 확인" → 다크에서도 노란 칠 + 진한 글자.
3. 형광펜 빨강 칠 위에 빨강 글자 → 두 테마 모두 진한 빨강으로 읽힌다.
4. 다크 테마에서 예전 연회색(`#cbd5e1`)으로 쓴 글 → 라이트에서 회청색으로 읽힌다. (지금 팔레트에서 빠졌으므로 기존 글이나 붙여넣기로 시험)
5. 한글(HWP)에서 머리줄 남색·흰 글자, 회색 칸, 흰 칸 + 검정 글자, 검정 테두리 표를 붙여넣기 → 다크에서 흰 칸이 투명해지고 회색 칸은 어두운 회색, 테두리가 보이고, 머리줄은 그대로.
6. 웹 페이지에서 `color:black; background:white` 글을 붙여넣기 → 다크에서 흰 띠 없이 기본 글자로.
7. 카드 링크 `#card-번호`, `#TD:번호`, `#LOG:번호`, 일반 링크 → 다크 classic(`bg-slate-800` 위 포함)과 v2 패널에서 칩 색이 밝게 보인다.
8. 테마 버튼을 눌러 바꿔도 새로고침 없이 바로 맞는 색이 된다(CSS 변수 방식).
9. 한장 보기 인쇄 → 다크에서 인쇄해도 종이에는 라이트 색.
10. 편집기(쓰기·수정 중)에서 1~3이 같은 색으로 보이고, 저장한 HTML(개발자 도구 네트워크)에 `data-sw-` 가 들어가지 **않는다**.

목업 `skywatch/mockup/color-contrast.html` 을 열면 1~6 과 비슷한 본문의 보정 전/후를 네 칸에서 보고, 칸마다 "기준 미달 N곳"과 가장 낮은 대비가 실제 화면 색으로 계산된다(개발 PC 기준: 보정 전 라이트 5곳·다크 15곳 → 보정 후 0곳, 최저 4.60).

### D-3. 시험 본문 HTML (개발 DB 의 시험 카드 본문에 그대로 넣는다)
편집기는 붙여넣은 칸 바탕·글자 칠을 스키마에서 버리므로, 붙여넣기 표·흰 칠은 **보기 화면**에서만 시험된다(옛 가져오기 일지가 이런 HTML 이다). 아래를 시험 카드의 `content` 로 저장해 보기 화면(일지 보기·카드 미리보기·근무일지 일지 보기·문의 상세)에서 네 조합으로 본다.
```html
<p><span style="color:#1e3a8a">진남색 레이더 2번 재부팅 후 정상</span> / <span style="color:#b91c1c"><strong>진빨강 굵게</strong></span> / <span style="color:#065f46">진녹색</span> / <span style="color:#d97706">옛 호박</span> / <span style="color:#cbd5e1">다크에서 쓴 연회색</span> / <span style="color:#0f172a">검정 지정</span></p>
<p><mark data-color="#fef08a" style="background-color:#fef08a; color: inherit">야간 근무자 꼭 확인</mark> <mark data-color="#fecaca" style="background-color:#fecaca; color: inherit"><span style="color:#dc2626">칠 위 빨강</span></mark> <mark data-color="#c7d2fe" style="background-color:#c7d2fe; color: inherit"><span style="color:#64748b">칠 위 연한 회색</span></mark></p>
<p><span style="color: black; background-color: white">웹에서 붙여넣은 검정 글자 흰 칠</span> <span style="color: rgb(0, 0, 0); background-color: rgb(255, 255, 0)">노란 글자 칠</span></p>
<table style="border-collapse: collapse"><tbody>
<tr><td style="background-color:#1f3864; color:#ffffff; border:1px solid #000000">머리줄 남색</td><td style="background-color:#1f3864; border:1px solid #000000"><span style="color:#ffffff">흰 글자 span</span></td></tr>
<tr><td style="background-color:#d9d9d9; border:1px solid #000000">회색 칸</td><td style="background-color:#fff2cc; border:1px solid #000000"><span style="color:black">연노랑 칸 검정 글자</span></td></tr>
<tr><td style="background-color:#ffffff; color:#000000; border:1px solid #000000">흰 칸 검정 글자</td><td style="border:1px solid #000000"><font color="#0070c0">font 태그 파랑</font> <a href="#card-1">#card-1</a></td></tr>
</tbody></table>
```
기대 결과: 다크에서 진남색 `#708DE0`·진빨강 `#E86868`, 호박은 라이트에서 `#AC5E05` 다크에서 그대로, 연회색은 라이트 `#577497`, 검정 지정·`black` 은 두 테마 기본 글자, 형광펜 세 곳 모두 칠 그대로 + 진한 글자, 흰 칠은 다크에서 사라짐, 노란 글자 칠은 두 테마 노랑 + 진한 글자, 남색 머리줄은 두 테마 남색 + 흰 글자, 회색·연노랑 칸은 다크에서 같은 색조의 어두운 칸 + 밝은 글자, 흰 칸은 다크에서 투명, 표 테두리는 다크에서 `#475569`(v2 `--v2-line`).

---

## E. 근무자 수용 기준과 이 문서의 대응
| 기준 | 디자인이 맡는 부분 | 위치 |
|---|---|---|
| 1. 라이트 글 → 다크에서 읽힘 | 다크 표시값 계산·형광펜 글자·붙여넣기 칸 처리 | B-3, B-4, B-5 |
| 2. 다크 글 → 라이트에서 읽힘 | 라이트 기준 미달 색만 진하게, 흰 글자 auto | B-3 |
| 3. 저장 본문 불변 | 보여 줄 때만 변수 부착, 편집기는 꾸밈(decoration) | B-1, B-7 |
| 4. 색상 계열 유지 | H·S 고정, L 만 조정 | B-3 |
| 5. 편집기에도 같은 규칙 | `SwContrast` 확장 + `.tiptap` 선택자 | B-6, B-7 |
| 6. 화면 틀 두 화면 모두 | 짝 표, v2 변수, `--v2-muted` 조정 | C 장 |
| 7. 외부 라이브러리 없음 | 직접 쓴 계산 함수, canvas 로 이름색 정규화 | A-3, B-7 |

## F. 결정 (2026-12-04 사용자)
1. 라이트도 4.5 기준 유지 — 옛 주황 `#ea580c`·호박 `#d97706`·초록 `#16a34a`·물빛 `#0891b2`·분홍 `#db2777` 글은 라이트에서도 같은 계열로 조금 진하게 보인다.
2. 편집기 팔레트를 B-8 의 새 16색·형광펜 16색으로 교체한다.
3. v2 라이트 `--v2-muted` 를 `#6B7685` → `#606B7A` 로 바꾼다(index.css 30행 한 값).

### F-1. 남은 질문
- **classic 라이트의 옅은 상태색 글자(600 단계 38곳)**: `text-amber-600`(12곳, 흰 바탕 3.19)·`text-green-600`(9곳, 3.30)·`text-emerald-600`·`text-sky-600`·`text-orange-600`·`text-cyan-600` 과 500 단계 일부는 굵지 않으면 라이트에서도 4.5 미달이다(예: "이미지 올리는 중..."). classic 라이트 불변 원칙 때문에 이번 범위에서 뺐다. 700 으로 바꾸면 조금 진해질 뿐 뜻은 같다. 디자이너 권고: 다음 작업으로 굵지 않은 글자만 700 으로.
