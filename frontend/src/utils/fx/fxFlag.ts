// 태극기 SVG 문자열 (작업 018) — 가로 3 : 세로 2, 태극 지름 = 세로의 1/2, 괘는 대각선 위.
// 빨강 #CD2E3A 위 / 파랑 #0047A0 아래, 건(좌상)·곤(우하)·감(우상)·리(좌하). 아이콘과 효과(canvas 그림)가 같이 쓴다.

export function flagSvg(width: number): string {
  const h = (width * 2) / 3;
  const th = (Math.atan2(24, 36) * 180) / Math.PI; // 대각선 각도 33.69°
  const bar = (x: number, broken: boolean) => broken
    ? `<rect x="${x}" y="-3" width="1" height="2.75"/><rect x="${x}" y=".25" width="1" height="2.75"/>`
    : `<rect x="${x}" y="-3" width="1" height="6"/>`;
  // 안쪽부터 바깥쪽: 9, 10.5, 12 (두께 1, 간격 .5), 1 = 이어진 막대, 0 = 끊긴 막대
  const tri = (sign: number, pat: number[]) => pat.map((b, i) => bar(sign > 0 ? 9 + i * 1.5 : -(10 + i * 1.5), b === 0)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width.toFixed(1)}" height="${h.toFixed(1)}" viewBox="-18 -12 36 24" aria-hidden="true" style="display:block">`
    + '<rect x="-18" y="-12" width="36" height="24" fill="#fff" stroke="#9AA5B4" stroke-width=".4"/>'
    + `<g transform="rotate(${th})">`
    + '<path d="M-6 0A6 6 0 0 1 6 0Z" fill="#CD2E3A"/><path d="M-6 0A6 6 0 0 0 6 0Z" fill="#0047A0"/>'
    + '<circle cx="-3" cy="0" r="3" fill="#CD2E3A"/><circle cx="3" cy="0" r="3" fill="#0047A0"/>'
    + `<g fill="#000">${tri(-1, [1, 1, 1])}${tri(1, [0, 0, 0])}</g></g>`
    + `<g transform="rotate(${-th})"><g fill="#000">${tri(1, [0, 1, 0])}${tri(-1, [1, 0, 1])}</g></g>`
    + '</svg>';
}

let flagImg: HTMLImageElement | null = null;

/** canvas 에 그릴 태극기 그림 (한 번만 만든다, data: 주소라 외부 리소스 없음) */
export function flagImage(): HTMLImageElement {
  if (flagImg) return flagImg;
  flagImg = new Image();
  flagImg.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(flagSvg(120))}`;
  return flagImg;
}
