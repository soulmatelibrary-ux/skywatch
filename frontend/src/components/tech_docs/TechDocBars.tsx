// 관제시스템 문서 팝업 — 상단 막대(제목·검색·새 문서)와 문서 칸 머리(인쇄·수정·삭제·저장)
import type { ReactNode } from 'react';
import { SkywatchBrandIcon } from '../common/SkywatchBrandIcon';
import { V2_OUTLINE, V2_PANEL_HEAD, V2_PRIMARY } from '../common/v2Styles';

export const TD_BTN = `inline-flex h-[32px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200/90 bg-white px-3 text-[12.5px] font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 disabled:pointer-events-none disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:shadow-none dark:hover:border-sky-400/50 dark:hover:bg-sky-500/10 dark:hover:text-sky-300 ${V2_OUTLINE} v2:shadow-none`;
export const TD_PRIMARY = `inline-flex h-[32px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-3.5 text-[12.5px] font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:pointer-events-none disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 ${V2_PRIMARY} v2:shadow-none`;
export const TD_INPUT = 'h-[32px] rounded-lg border border-slate-200/90 bg-white px-2.5 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder:text-slate-400 v2:rounded-md v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]';
// 크기·켜짐 변형 — 상수 뒤에 h-·px-·text-·색을 덧붙이면 CSS 출력 순서 때문에 무시되므로 원문 클래스를 바꿔 만든다(다른 파일용 작은 크기는 tdStyles.ts).
const TD_BTN_MD = TD_BTN.replace('h-[32px]', 'h-[30px]');
const TD_PRIMARY_MD = TD_PRIMARY.replace('h-[32px]', 'h-[30px]');
/** 켜진 상태(분류 편집 열림) — 기본 버튼과 섞지 않고 이것만 붙인다 */
const TD_BTN_ON = TD_BTN
  .replace('border-slate-200/90 bg-white', 'border-blue-300 bg-blue-50')
  .replace('text-slate-700', 'text-blue-700')
  .replace('dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200', 'dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-300')
  .replace(V2_OUTLINE, 'v2:rounded-md v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]');

interface TopProps {
  search: ReactNode;
  selectedCount: number;
  managerOpen: boolean;
  onCreate: () => void;
  onBulkMove: () => void;
  onToggleManager: () => void;
  extra?: ReactNode;
  onCreateSet?: () => void;   // 고른 문서로 변경 건 하나 만들기(작업 033)
  /** 변경 건 보기일 때는 문서 탭 전용 버튼(분류 편집·새 문서)을 숨긴다 */
  setsMode?: boolean;
}

const MAX_SET_DOCS = 100;   // 서버 한도(한 건에 연결하는 문서 수)
const TD_EMPH = 'inline-flex h-[32px] items-center justify-center whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50/75 px-3 text-[12.5px] font-semibold text-blue-700 transition hover:bg-blue-100/80 disabled:pointer-events-none disabled:opacity-50 dark:border-sky-400/35 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25 v2:rounded-md v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]';

export function TechDocTopBar({ search, selectedCount, managerOpen, onCreate, onBulkMove, onToggleManager, extra, onCreateSet, setsMode }: TopProps) {
  return (
    <header className="sw-print-hide flex min-h-[52px] shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-200/90 bg-white px-4 py-2 dark:border-slate-700/85 dark:bg-[#1e293b] v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)]">
      <div className="mr-1 flex shrink-0 items-center gap-2">
        <SkywatchBrandIcon size={24} />
        <h1 className="text-[16px] font-bold text-slate-800 dark:text-slate-100 v2:text-[var(--v2-text)]">관제시스템 문서</h1>
      </div>
      {search}
      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        {selectedCount > 0 && (
          <button
            type="button"
            onClick={onBulkMove}
            className="inline-flex h-[32px] items-center justify-center rounded-lg border border-amber-300 bg-amber-50 px-3 text-[12.5px] font-semibold text-amber-800 transition hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
          >
            선택 {selectedCount}건 분류 이동
          </button>
        )}
        {selectedCount > MAX_SET_DOCS && onCreateSet && <span className="text-[12px] font-semibold text-amber-800 dark:text-amber-300">한 건에는 문서 {MAX_SET_DOCS}개까지</span>}
        {selectedCount > 0 && onCreateSet && <button type="button" onClick={onCreateSet} disabled={selectedCount > MAX_SET_DOCS} className={TD_EMPH}>선택 {selectedCount}건으로 변경 건 만들기</button>}
        {extra}
        {!setsMode && (
          <>
            <button
              type="button"
              onClick={onToggleManager}
              aria-pressed={managerOpen}
              className={`min-w-[78px] ${managerOpen ? TD_BTN_ON : TD_BTN}`}
            >
              분류 편집
            </button>
            <button type="button" onClick={onCreate} className={`min-w-[78px] ${TD_PRIMARY}`}>+ 새 문서</button>
          </>
        )}
        <button
          type="button"
          onClick={() => window.close()}
          aria-label="창 닫기"
          title="닫기"
          className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 v2:rounded-md v2:text-[var(--v2-muted)] v2:hover:bg-[var(--v2-hover)] v2:hover:text-[var(--v2-text)]"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
    </header>
  );
}

interface PaneProps {
  mode: 'view' | 'create' | 'edit' | string;
  hasDoc: boolean;
  canEdit: boolean;
  saving: boolean;
  pendingImages: number;
  canSave: boolean;
  onPrint?: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onCancel: () => void;
  onSave: () => void;
}

export function TechDocPaneHeader({ mode, hasDoc, canEdit, saving, pendingImages, canSave, onPrint, onEdit, onDelete, onCancel, onSave }: PaneProps) {
  const form = mode === 'create' || mode === 'edit';
  const lockTitle = !canEdit ? '작성자와 관리자만 바꿀 수 있습니다' : undefined;
  return (
    <div className={`sw-print-hide flex h-[44px] shrink-0 items-center gap-2 border-b border-slate-200/90 bg-slate-50/90 px-5 dark:border-slate-700/85 dark:bg-slate-800/85 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] ${V2_PANEL_HEAD}`}>
      <span className="flex flex-1 items-center gap-2 text-[13px] font-semibold text-slate-600 dark:text-slate-300 v2:text-[var(--v2-muted)]">
        <span className="h-[7px] w-[7px] shrink-0 rounded-xs bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]" />
        {mode === 'create' ? '새 문서 쓰기' : mode === 'edit' ? '문서 고치기' : '문서 상세'}
      </span>
      {!form && hasDoc && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onDelete}
            disabled={!canEdit}
            title={lockTitle}
            className="inline-flex h-[30px] min-w-[54px] items-center justify-center rounded-lg border border-red-200/85 bg-white px-2.5 text-[12.5px] font-semibold text-red-700 transition hover:bg-red-50 disabled:pointer-events-none disabled:opacity-40 dark:border-red-400/30 dark:bg-slate-900 dark:text-red-300 dark:hover:bg-red-500/15 v2:rounded-md v2:border-transparent v2:bg-transparent"
          >
            삭제
          </button>
          <span aria-hidden="true" className="mx-0.5 h-[16px] w-px bg-slate-200 dark:bg-slate-700 v2:bg-[var(--v2-line)]" />
          {onPrint && (
            <button
              type="button"
              onClick={onPrint}
              title="열린 문서 내용만 인쇄 (Ctrl+P)"
              className={`min-w-[68px] ${TD_BTN_MD.replace('px-3 ', 'px-2.5 ')}`}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="6 9 6 2 18 2 18 9" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="8" />
              </svg>
              인쇄
            </button>
          )}
          <button
            type="button"
            onClick={onEdit}
            disabled={!canEdit}
            title={lockTitle}
            className={`inline-flex h-[30px] min-w-[60px] items-center justify-center rounded-lg border border-blue-200 bg-blue-50/75 px-3 text-[12.5px] font-semibold text-blue-700 transition hover:bg-blue-100/80 disabled:pointer-events-none disabled:opacity-40 dark:border-sky-400/40 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25 ${V2_OUTLINE} v2:text-[var(--v2-text)]`}
          >
            수정
          </button>
        </div>
      )}
      {form && (
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={onCancel} className={`min-w-[64px] ${TD_BTN_MD}`}>취소</button>
          <button type="button" onClick={onSave} disabled={saving || pendingImages > 0 || !canSave} className={`min-w-[74px] ${TD_PRIMARY_MD}`}>
            {saving ? '저장 중…' : pendingImages > 0 ? '이미지 넣는 중…' : '저장'}
          </button>
        </div>
      )}
    </div>
  );
}
