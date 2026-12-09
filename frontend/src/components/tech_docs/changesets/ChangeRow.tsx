// 변경 줄 한 줄 (2-13 B): 동작|이름|시스템|값|사유|고치기, 열 머리줄 없음. 정의 덩어리는 다음 칸 전체 폭(88px 들임).
// 칸 폭 760 미만이면 세 줄(동작·이름·시스템 → 값 → 사유·고치기), 가로 스크롤 없음. 그림·파일 덩어리도 정의처럼 다음 칸.
// 대상 이름은 대상 이력 링크(onOpenTarget 이 있을 때). 버전 모아 보기는 사유 앞에 근거 건 번호(굵게).
import type { ChangeRow as Row } from '../../../types/changeSet';
import { ActionChip, KindChip } from './ChangeSetChips';
import { hasKind } from '../../../utils/rowFiles';
import { DefinitionDiff } from './DefinitionDiff';
import { FilePair } from './FilePair';
import { ImagePair } from './ImagePair';
import { ValuePair } from './ValuePair';
import { LINK, MUTED, STRONG, TEXT } from './csStyles';

interface Props {
  row: Row;
  showKind?: boolean;
  onEdit?: (row: Row) => void;
  /** 대상 이름을 누르면 대상 이력 */
  onOpenTarget?: (kind: string, name: string) => void;
  /** 사유 앞 근거 건 링크(버전 모아 보기) */
  evidence?: { label: string; onClick: () => void } | null;
}

const hasValue = (r: Row) => r.val_before != null || r.val_after != null || !!r.unit;
const hasDef = (r: Row) => !!(r.def_before || r.def_after);
const BLOCK = 'col-span-full mb-0.5 ml-[88px] mt-1 @max-[760px]:ml-0';

export function ChangeRow({ row: r, showKind, onEdit, onOpenTarget, evidence }: Props) {
  return (
    <div role="row"
      className="grid grid-cols-[78px_minmax(130px,1.2fr)_44px_minmax(190px,auto)_minmax(120px,1.3fr)_44px] items-center gap-x-2.5 gap-y-1 border-b border-slate-100 bg-white px-3 py-2 text-[13.5px] last:border-b-0 dark:border-slate-800 dark:bg-slate-900 @max-[760px]:grid-cols-[auto_minmax(0,1fr)_auto] @max-[760px]:gap-y-[5px] v2:border-[var(--v2-line-soft)] v2:bg-[var(--v2-panel)]">
      <span role="cell"><ActionChip action={r.action} /></span>
      <span role="cell" className="flex min-w-0 flex-wrap items-center gap-1.5">
        {showKind && <KindChip text={r.target_kind} />}
        {onOpenTarget ? (
          <button type="button" onClick={() => onOpenTarget(r.target_kind, r.target_name)} title={`${r.target_kind} ${r.target_name} 대상 이력 보기`}
            className="break-words text-left font-bold text-blue-700 hover:underline dark:text-sky-300 v2:text-[var(--v2-accent)]">{r.target_name}</button>
        ) : <span className={`break-words font-bold ${STRONG}`}>{r.target_name}</span>}
      </span>
      <span role="cell" className={`text-[12px] font-semibold ${MUTED}`}>{r.system ?? ''}</span>
      <span role="cell" className="min-w-0 @max-[760px]:col-span-3">
        {hasValue(r) && <ValuePair action={r.action} before={r.val_before} after={r.val_after} unit={r.unit} />}
      </span>
      <span role="cell" className={`text-[13px] leading-[1.45] @max-[760px]:col-span-2 ${TEXT}`}>
        {evidence && <button type="button" onClick={evidence.onClick} className={`${LINK} mr-1.5 font-bold`}>{evidence.label}</button>}
        {r.reason || <span className={MUTED}>사유 없음</span>}
        <small className={`block text-[11.5px] ${MUTED}`}>{r.created_by_name ?? ''}</small>
      </span>
      <span role="cell" className="justify-self-end">
        {onEdit && <button type="button" onClick={() => onEdit(r)} className={LINK} aria-label={`${r.target_name} 줄 고치기`}>고치기</button>}
      </span>
      {hasDef(r) && (
        <div className={BLOCK}>
          <div className={`mb-1 text-[12px] font-semibold ${MUTED}`}>정의</div>
          {r.action === 'add' ? <DefinitionDiff before={null} after={r.def_after} />
            : r.action === 'delete' ? <DefinitionDiff before={r.def_before} after={null} />
              : <DefinitionDiff before={r.def_before} after={r.def_after} />}
        </div>
      )}
      {hasKind(r.files, 'image') && (
        <div className={BLOCK}>
          <div className={`mb-1 text-[12px] font-semibold ${MUTED}`}>그림</div>
          <ImagePair files={r.files} name={r.target_name} />
        </div>
      )}
      {hasKind(r.files, 'file') && (
        <div className={BLOCK}>
          <div className={`mb-1 text-[12px] font-semibold ${MUTED}`}>파일</div>
          <FilePair files={r.files} />
        </div>
      )}
    </div>
  );
}
