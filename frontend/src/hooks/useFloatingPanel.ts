// 드래그·리사이즈 가능한 팝업 창 위치·크기 상태 (localStorage 저장)
import { useEffect, useState } from 'react';

interface RectState {
  position: { x: number; y: number };
  size: { width: number; height: number };
}

export function useFloatingPanel(storageKey: string, disabled: boolean, defaultW = 860, defaultH = 660) {
  const [size, setSize] = useState<{ width: number; height: number }>(() => {
    if (disabled) return { width: defaultW, height: defaultH };
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Partial<RectState> | null;
      if (stored?.size && typeof stored.size.width === 'number' && typeof stored.size.height === 'number') {
        return {
          width: Math.max(520, Math.min(stored.size.width, window.innerWidth - 32)),
          height: Math.max(400, Math.min(stored.size.height, window.innerHeight - 32)),
        };
      }
    } catch { /* ignore */ }
    return {
      width: Math.min(defaultW, window.innerWidth - 32),
      height: Math.min(defaultH, window.innerHeight - 48),
    };
  });

  const [position, setPosition] = useState<{ x: number; y: number }>(() => {
    if (disabled) return { x: 0, y: 0 };
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Partial<RectState> | null;
      if (stored?.position && typeof stored.position.x === 'number' && typeof stored.position.y === 'number') {
        return {
          x: Math.max(16, Math.min(stored.position.x, window.innerWidth - 420)),
          y: Math.max(16, Math.min(stored.position.y, window.innerHeight - 200)),
        };
      }
    } catch { /* ignore */ }
    return {
      x: Math.max(16, Math.round((window.innerWidth - Math.min(defaultW, window.innerWidth - 32)) / 2)),
      y: Math.max(16, Math.round((window.innerHeight - Math.min(defaultH, window.innerHeight - 48)) / 3)),
    };
  });

  const [mode, setMode] = useState<'idle' | 'drag' | 'resize'>('idle');
  const [origin, setOrigin] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (mode === 'idle') return;
    const onMove = (e: MouseEvent) => {
      if (mode === 'drag') {
        setPosition({
          x: Math.max(0, Math.min(e.clientX - origin.x, window.innerWidth - 200)),
          y: Math.max(0, Math.min(e.clientY - origin.y, window.innerHeight - 80)),
        });
      } else {
        setSize({
          width: Math.max(520, Math.min(e.clientX - position.x, window.innerWidth - position.x - 8)),
          height: Math.max(400, Math.min(e.clientY - position.y, window.innerHeight - position.y - 8)),
        });
      }
    };
    const onUp = () => setMode('idle');
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
  }, [mode, origin, position]);

  useEffect(() => {
    if (disabled || mode !== 'idle') return;
    try { localStorage.setItem(storageKey, JSON.stringify({ position, size })); } catch { /* ignore */ }
  }, [disabled, mode, position, size, storageKey]);

  const onHeaderMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled || (e.target as HTMLElement).closest('button, input, select')) return;
    setMode('drag');
    setOrigin({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const onResizeMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    setMode('resize');
    setOrigin({ x: e.clientX, y: e.clientY });
  };

  return { position, size, onHeaderMouseDown, onResizeMouseDown };
}
