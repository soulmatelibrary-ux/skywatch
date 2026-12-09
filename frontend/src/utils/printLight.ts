// 인쇄는 테마와 상관없이 항상 라이트 — 인쇄 동안 <html> 의 dark 를 잠시 빼고 끝나면 되돌린다
export function installPrintLightMode(): void {
  const root = document.documentElement;
  let restore: { dark: boolean; scheme: string } | null = null;

  window.addEventListener('beforeprint', () => {
    if (restore) return;
    restore = { dark: root.classList.contains('dark'), scheme: root.style.colorScheme };
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  });

  window.addEventListener('afterprint', () => {
    if (!restore) return;
    root.classList.toggle('dark', restore.dark);
    root.style.colorScheme = restore.scheme;
    restore = null;
  });
}
