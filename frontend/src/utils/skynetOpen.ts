/** SkyNet 문서 원문(그룹웨어)을 가운데 1100×750 창으로 연다 — 문서 목록·키워드 알림 상자 공용 (작업 040) */
export function openDoc(url: string) {
  const w = 1100;
  const h = 750;
  const left = Math.round((screen.width - w) / 2);
  const top = Math.round((screen.height - h) / 2);
  window.open(url, 'skynet_doc', `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`);
}
