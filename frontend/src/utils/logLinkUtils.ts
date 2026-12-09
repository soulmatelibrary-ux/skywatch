// 코드 칸(<pre>) 안 글자는 링크로 바꾸지 않는다 — 코드·쿼리 속 #LOG:1 같은 글자가 그대로 보이고 복사되게 (작업 028)
const PRE_BLOCK = /(<pre\b[\s\S]*?<\/pre>)/i;
function outsidePre(html: string, fn: (part: string) => string): string {
  return html.split(PRE_BLOCK).map((part, i) => (i % 2 ? part : fn(part))).join('');
}

export function injectLogLinks(html: string): string {
  return outsidePre(html, part => part.replace(/#LOG[:\-](\d+)/gi,
    (_, id) => `<a href="#log-${id}" class="sw-log-link" data-log-id="${id}">#${id} 일지</a>`
  ));
}

export function injectTechDocLinks(html: string): string {
  return outsidePre(html, part => part.replace(/#TD[:\-](\d+)/gi,
    (_, id) => `<a href="#" class="sw-td-link" data-techdoc-id="${id}">#TD:${id}</a>`
  ));
}
