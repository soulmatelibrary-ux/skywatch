// 변경 건(작업 014) 화면 공용 클래스 — 메인화면·관제문서 버튼·입력칸·카드 CSS 와 통일.
import { V2_INPUT, V2_OUTLINE, V2_PANEL, V2_PRIMARY } from '../../common/v2Styles';

export const BTN = `inline-flex h-[32px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200/90 bg-white px-3 text-[12.5px] font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 disabled:pointer-events-none disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:shadow-none dark:hover:border-sky-400/50 dark:hover:bg-sky-500/10 dark:hover:text-sky-300 ${V2_OUTLINE} v2:shadow-none`;
export const BTN_SM = BTN.replace('h-[32px]', 'h-[28px]').replace('px-3 ', 'px-2.5 ').replace('text-[12.5px]', 'text-[12px]');
export const PRIMARY = `inline-flex h-[32px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-3.5 text-[12.5px] font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:pointer-events-none disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 ${V2_PRIMARY} v2:shadow-none`;
export const PRIMARY_SM = PRIMARY.replace('h-[32px]', 'h-[28px]').replace('px-3.5 ', 'px-2.5 ').replace('text-[12.5px]', 'text-[12px]');
/** 위험(건 삭제) 버튼 — 메인화면 일지/문서 삭제 버튼과 통일 */
export const DANGER_SM = 'inline-flex h-[28px] items-center justify-center whitespace-nowrap rounded-lg border border-red-200/85 bg-white px-2.5 text-[12px] font-semibold text-red-700 transition hover:bg-red-50 dark:border-red-400/30 dark:bg-slate-900 dark:text-red-300 dark:hover:bg-red-500/15 v2:rounded-md v2:border-transparent v2:bg-transparent';
/** 보조 강조 버튼("엑셀에서 붙여넣기" 등) — 메인화면 연파랑 액션 버튼과 통일 */
export const EMPH_SM = 'inline-flex h-[28px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50/75 px-2.5 text-[12px] font-semibold text-blue-700 transition hover:bg-blue-100/80 dark:border-sky-400/35 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25 v2:rounded-md v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]';
export const LINK = 'text-left text-[12.5px] font-medium text-blue-700 hover:underline dark:text-sky-300 v2:text-[var(--v2-accent)]';
export const INPUT = `h-[32px] rounded-lg border border-slate-200/90 bg-white px-2.5 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-400 ${V2_INPUT}`;
export const INPUT_SM = INPUT.replace('h-[32px]', 'h-[28px]').replace('px-2.5 ', 'px-2 ').replace('text-[13px]', 'text-[12px]');
export const TEXTAREA = `${INPUT.replace('h-[32px] ', '')} min-h-[64px] w-full resize-y py-1.5 font-mono text-[12.5px] leading-[1.55]`;
export const MUTED = 'text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]';
export const TEXT = 'text-slate-700 dark:text-slate-200 v2:text-[var(--v2-text)]';
export const STRONG = 'text-slate-900 dark:text-slate-100 v2:text-[var(--v2-text)]';
/** 테두리 카드(연결 문서·변경 줄 표 등) */
export const BOX = `rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-700/85 dark:bg-slate-900 dark:shadow-none ${V2_PANEL}`;
/** 안쪽 옅은 상자(메타 요약·안내) */
export const SUB_BOX = 'rounded-xl border border-slate-200/90 bg-slate-50/80 dark:border-slate-700/80 dark:bg-slate-800/60 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]';
export const EMPTY_BOX = `${SUB_BOX} border-dashed px-3.5 py-3 text-[13px] ${MUTED}`;
/** 묶음 버튼(세그먼트) */
export const SEG_WRAP = 'inline-flex flex-wrap items-center rounded-lg border border-slate-200/80 bg-slate-100/90 p-0.5 dark:border-slate-700 dark:bg-slate-800 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]';
export const segBtn = (on: boolean) => `inline-flex h-[24px] items-center justify-center whitespace-nowrap rounded-md px-2.5 text-[12px] transition ${on
  ? 'bg-white font-bold text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white v2:bg-[var(--v2-accent)] v2:text-[var(--v2-accent-text)]'
  : 'font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'}`;
export const LABEL = `text-[12.5px] font-semibold text-slate-600 dark:text-slate-300 v2:text-[var(--v2-muted)]`;
/** 코드 블록: 고정폭·옅은 바탕·줄바꿈 없이 가로 스크롤 */
export const NOTE_VIEW = 'text-[14.5px] leading-[1.8] text-slate-800 dark:text-slate-200 [&_pre]:my-1.5 [&_pre]:overflow-x-auto [&_pre]:whitespace-pre [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-slate-200/90 [&_pre]:bg-slate-50 [&_pre]:px-3 [&_pre]:py-2 [&_pre]:font-mono [&_pre]:text-[12.5px] dark:[&_pre]:border-slate-700 dark:[&_pre]:bg-slate-800';
/** 그림 섬네일 단추 */
export const THUMB = 'block w-full overflow-hidden rounded-xl border border-slate-200/90 bg-[#F4F7FA] p-0 transition hover:border-blue-400 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:hover:border-sky-400 v2:rounded-md v2:border-[var(--v2-line)]';
/** 그림·파일이 없는 쪽(점선) */
export const NONE_BOX = `flex aspect-[240/150] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200/90 bg-slate-50/80 p-2 text-center text-[12.5px] dark:border-slate-700 dark:bg-slate-800/60 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] ${MUTED}`;
/** 전·후 두 칸, 칸 폭 600 미만이면 위아래 */
export const PAIR = 'grid max-w-[640px] grid-cols-[minmax(0,1fr)_18px_minmax(0,1fr)] items-center gap-2 @max-[600px]:grid-cols-1';

/** 오른쪽 칸 머리 "닫기"(두 칸에서 목록이 옆에 보일 때) — 이 글이면 머리 오른쪽 끝 ✕ 버튼으로 그린다(작업 032) */
export const CLOSE_LABEL = '닫기';
/** 심의 건 접힘 칸 (작업 034, 예전 "더 적기") — 이름·접혔을 때 안내·펼쳤을 때 안내 */
export const MORE_TITLE = '검토·작업 내용';
export const MORE_HINT = '필요 시 메모·변경 줄 추가';
export const MORE_NOTE = '검토 메모·작업 내용·변경 줄이 필요할 때만 기록하세요.';
