// ① 파일 놓기 칸 (작업 024 2-1) — 1년 보기 맨 위 한 줄. 끌고 오면 칸 전체가 "놓으면 올리기 표를 엽니다".
import type { ReactNode } from 'react';
import { useFileDrop } from '../../../hooks/useFileDrop';
import { pickFiles } from '../../../utils/pickFiles';
import { BTN_SM, MUTED } from './csStyles';

export function CommitteeDropZone({ onFiles, children }: { onFiles: (files: File[]) => void; children?: ReactNode }) {
  const drop = useFileDrop(onFiles);
  const pick = async () => { const files = await pickFiles(); if (files.length) onFiles(files); };
  return (
    // 칸은 놓는 자리(region), 키보드는 안의 [파일 고르기] 버튼 하나(중첩 버튼 없음 — 리뷰 F9)
    <div {...drop.props} role="region" aria-label="파일 올리기"
      className={`sw-print-hide mx-4 mt-2.5 flex h-[44px] shrink-0 items-center gap-2 rounded-lg border-[1.5px] border-dashed pl-3.5 pr-1.5 text-[13px] font-semibold v2:rounded-md ${drop.over
        ? 'border-2 border-blue-600 bg-blue-50 text-blue-700 dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-300 v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]'
        : 'border-slate-400 bg-slate-50/80 text-slate-700 dark:border-slate-600 dark:bg-slate-800/60 dark:text-slate-200 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] v2:text-[var(--v2-text)]'}`}>
      {drop.over ? <span className="flex-1 text-center text-[15px] font-bold">놓으면 올리기 표를 엽니다</span> : (
        <>
          <span aria-hidden="true" className="text-[16px] text-blue-700 dark:text-sky-300 v2:text-[var(--v2-accent)]">⇩</span>
          <span>파일 끌어다 놓기</span>
          <span className={`text-[12px] font-normal ${MUTED}`}>심의 문서 · 배포 문서</span>
          <span className="flex-1" />
          {children}
          <button type="button" onClick={() => void pick()} className={BTN_SM}>파일 고르기</button>
        </>
      )}
    </div>
  );
}
