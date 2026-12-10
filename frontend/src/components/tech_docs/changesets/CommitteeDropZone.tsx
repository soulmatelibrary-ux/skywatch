// ① 파일 놓기 칸 (작업 024 2-1) — 1년 보기 맨 위 한 줄. 끌고 오면 칸 전체가 "놓으면 올리기 표를 엽니다".
import type { ReactNode } from 'react';
import { useFileDrop } from '../../../hooks/useFileDrop';
import { pickFiles } from '../../../utils/pickFiles';
import { EMPH_SM, MUTED } from './csStyles';

export function CommitteeDropZone({ onFiles, children }: { onFiles: (files: File[]) => void; children?: ReactNode }) {
  const drop = useFileDrop(onFiles);
  const pick = async () => { const files = await pickFiles(); if (files.length) onFiles(files); };
  return (
    // 칸은 놓는 자리(region), 키보드는 안의 [파일 올리기] 버튼 하나(중첩 버튼 없음 — 리뷰 F9)
    <div {...drop.props} role="region" aria-label="파일 올리기"
      className={`sw-print-hide mx-4 mt-2.5 flex h-[42px] shrink-0 items-center gap-2 rounded-lg border-[1.5px] border-dashed pl-3.5 pr-2 text-[12.5px] font-semibold transition v2:rounded-md ${drop.over
        ? 'border-2 border-blue-600 bg-blue-50 text-blue-700 dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-300 v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]'
        : 'border-slate-300 bg-slate-50/80 text-slate-700 hover:border-blue-400/70 dark:border-slate-600 dark:bg-slate-800/55 dark:text-slate-200 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] v2:text-[var(--v2-text)]'}`}>
      {drop.over ? <span className="flex-1 text-center text-[14px] font-bold">여기에 놓으면 문서 올리기 창이 열립니다</span> : (
        <>
          <span aria-hidden="true" className="text-[15px] text-blue-600 dark:text-sky-400 v2:text-[var(--v2-accent)]">⇩</span>
          <span>심의·배포 문서 올리기</span>
          <span className={`text-[12px] font-normal ${MUTED}`}>파일을 끌어다 놓거나 선택하세요</span>
          <span className="flex-1" />
          {children}
          <button type="button" onClick={() => void pick()} className={EMPH_SM}>＋ 파일 선택</button>
        </>
      )}
    </div>
  );
}
