/** 파일 고르기 창을 띄우고 고른 파일을 돌려준다(작업 024 — 근거 칩 "없음"·[고르기]). 그만두면 빈 배열. */
export const COMMITTEE_ACCEPT = '.hwpx,.hwp,.pdf,.txt';

export function pickFiles(multiple = true, accept = COMMITTEE_ACCEPT): Promise<File[]> {
  return new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    input.onchange = () => resolve(Array.from(input.files ?? []));
    input.addEventListener('cancel', () => resolve([]));
    input.click();
  });
}
