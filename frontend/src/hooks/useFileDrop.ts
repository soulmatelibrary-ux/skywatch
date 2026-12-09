import { useState, type DragEvent } from 'react';

const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files');

/** 끌어다 놓기 받기(칸·묶음 자세히·건 자세히 공용). 놓은 파일을 onFiles 로.
 *  안쪽 칸(예: 묶음 자세히의 "결과" 칸)이 먼저 받으면 바깥(본문 전체)은 건너뛴다 — 칸의 문서 종류가 살아 있게(리뷰 F1).
 *  disabled 면 받지 않는다(올리는 중). */
export function useFileDrop(onFiles: (files: File[]) => void, disabled = false) {
  const [over, setOver] = useState(false);
  return {
    over: over && !disabled,
    props: {
      onDragOver: (e: DragEvent) => {
        if (e.defaultPrevented || !hasFiles(e)) return;
        e.preventDefault();   // 막혀 있어도 브라우저가 파일을 열지 않게
        e.stopPropagation();
        if (!disabled) setOver(true);
      },
      onDragLeave: (e: DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); },
      onDrop: (e: DragEvent) => {
        setOver(false);
        if (e.defaultPrevented || !hasFiles(e)) return;
        e.preventDefault();
        e.stopPropagation();
        if (disabled) return;
        const files = Array.from(e.dataTransfer.files);
        if (files.length) onFiles(files);
      },
    },
  };
}
