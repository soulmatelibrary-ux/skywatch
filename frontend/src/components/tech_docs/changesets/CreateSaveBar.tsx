// 새 건 저장 막대 — 메인화면 모달/패널 하단 푸터 스타일 통일
import { V2_PANEL_HEAD } from '../../common/v2Styles';
import { BTN, MUTED, PRIMARY, TEXT } from './csStyles';

interface Props {
  hasWork: boolean;
  rowsText: string;
  hasRows: boolean;
  /** "문서 3개 연결(원본 1, 검토자료 1, …)" — 연결할 문서가 없으면 null (작업 033) */
  docSummary: string | null;
  canSave: boolean;
  saving: boolean;
  error: string | null;
  pendingImages: boolean;
  onCancel: () => void;
  onSave: () => void;
}

export function CreateSaveBar({ hasWork, rowsText, hasRows, docSummary, canSave, saving, error, pendingImages, onCancel, onSave }: Props) {
  const parts = ['변경 건 1개', hasWork && '작업 내용', rowsText, docSummary].filter(Boolean);
  return (
    <div className={`sw-print-hide flex shrink-0 flex-wrap items-center gap-2.5 border-t border-slate-200/90 bg-slate-50/90 px-5 py-2.5 text-[12.5px] dark:border-slate-700/85 dark:bg-slate-800/85 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] ${V2_PANEL_HEAD}`}>
      <span className={`min-w-[200px] flex-1 ${TEXT}`}>
        저장하면: {parts.join(', ')}
        {hasRows && <span className={`block text-[11.5px] ${MUTED}`}>대상 이름은 앞뒤 공백을 지우고 영문을 대문자로 저장합니다.</span>}
        {error && <span role="alert" className="block text-[12px] font-semibold text-red-700 dark:text-red-300">{error}</span>}
      </span>
      <button type="button" onClick={onCancel} className={BTN}>그만두기</button>
      <button type="button" onClick={onSave} disabled={!canSave || saving || pendingImages} className={PRIMARY}
        title={canSave ? undefined : '제목을 적어야 저장할 수 있습니다'}>
        {saving ? '저장 중…' : pendingImages ? '그림 넣는 중…' : '변경 건 저장'}
      </button>
    </div>
  );
}
