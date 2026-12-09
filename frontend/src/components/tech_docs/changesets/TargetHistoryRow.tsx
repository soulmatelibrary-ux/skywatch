// 대상 이력 기록 한 줄 (2-4·2-13 D): 날짜 | 동작 칩 + 형식별 요약 | 적응자료 버전 칩 + 베이스 | 근거 건·원본 TD·결과문서 TD, 다음 줄 사유.
// 최근 줄은 옅은 강조 바탕. 칸 폭 640 미만이면 두 열(날짜 | 나머지 아래로). 그림은 72px 섬네일 전→후(누르면 크게 보기),
// 파일은 "이름 → 이름 (크기)".
import type { TargetHistoryRow as Row } from '../../../types/changeSet';
import { dshort, setLabel } from '../../../utils/changeSetFormat';
import { defTokens } from '../../../utils/lineDiff';
import { fileSize, rowFile } from '../../../utils/rowFiles';
import { ActionChip, VersionChip } from './ChangeSetChips';
import { ImageMini } from './ImagePair';
import { ValuePair } from './ValuePair';
import { LINK, MUTED, STRONG } from './csStyles';

interface Props {
  row: Row;
  latest: boolean;
  onOpenSet: (id: number) => void;
  onOpenDoc: (techDocId: number) => void;
}

const hasValue = (r: Row) => r.val_before != null || r.val_after != null || !!r.unit;
const COL2 = '@max-[640px]:col-start-2';

/** 파일 요약 "이름 → 이름 (크기)" — 크기는 후(없으면 전) */
function fileSummary(r: Row): string {
  const b = rowFile(r.files, 'file', 'before');
  const a = rowFile(r.files, 'file', 'after');
  if (!b && !a) return '';
  return `${b?.original_name ?? '없음'} → ${a?.original_name ?? '없음'} (${fileSize((a ?? b)?.size_bytes)})`;
}

export function TargetHistoryRow({ row: r, latest, onOpenSet, onOpenDoc }: Props) {
  const tokens = defTokens(r.action, r.def_before, r.def_after);
  const files = fileSummary(r);
  return (
    <div role="listitem"
      className={`grid grid-cols-[92px_minmax(170px,1.2fr)_110px_1fr] items-center gap-x-3.5 gap-y-1 border-b border-slate-100 px-2 py-2.5 dark:border-slate-800 @max-[640px]:grid-cols-[84px_1fr] v2:border-[var(--v2-line-soft)] ${latest
        ? 'rounded-xl bg-blue-50/75 dark:bg-sky-500/15 v2:rounded-md v2:bg-[var(--v2-accent-soft)]' : ''}`}>
      <span className={`text-[13px] font-semibold tabular-nums ${STRONG}`}>
        {dshort(r.date)}
        {latest && <span className="sr-only"> (마지막 기록)</span>}
      </span>
      <span className="flex min-w-0 flex-wrap items-center gap-2 text-[13px]">
        <ActionChip action={r.action} />
        {hasValue(r) && <ValuePair action={r.action} before={r.val_before} after={r.val_after} unit={r.unit} />}
        {tokens && <span className={`break-all [font-family:Consolas,D2Coding,'Malgun_Gothic',monospace] text-[12.5px] ${STRONG}`}>{tokens}</span>}
        <ImageMini files={r.files} name={r.target_name} />
        {files && <span className={`break-all text-[12.5px] ${STRONG}`}><span className="sr-only">파일 </span>{files}</span>}
      </span>
      <span className={`flex flex-col items-start gap-[2px] ${COL2}`}>
        {r.set.adapt_version ? <VersionChip version={r.set.adapt_version} /> : <span className={`text-[12px] ${MUTED}`}>버전 미기록</span>}
        {r.set.base_version && <span className={`whitespace-nowrap text-[11.5px] font-medium ${MUTED}`}>베이스 {r.set.base_version}</span>}
      </span>
      <span className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 ${COL2}`}>
        <button type="button" onClick={() => onOpenSet(r.set.id)} className={`${LINK} font-bold`}>근거 건 {setLabel(r.set)}</button>
        {r.origin_doc_ids.map(id => <button key={`o${id}`} type="button" onClick={() => onOpenDoc(id)} className={LINK}>원본 TD {id}</button>)}
        {r.result_doc_ids.map(id => <button key={`r${id}`} type="button" onClick={() => onOpenDoc(id)} className={LINK}>결과문서 TD {id}</button>)}
      </span>
      {r.reason && <span className={`col-start-2 col-end-[-1] text-[12.5px] leading-[1.5] ${MUTED}`}>{r.reason}</span>}
    </div>
  );
}
