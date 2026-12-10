// 묶기 막대 ⑤ (작업 033 2-2): 기존 묶음을 고르면 그 묶음의 적응자료 버전·설명을 읽기 글자로(막대에서는 고치지 않음).
import type { DeployOption } from '../../../types/deploySet';
import { MUTED, SUB_BOX, TEXT } from './csStyles';

export function BundleTargetInfo({ option }: { option: DeployOption | undefined }) {
  const memo = option?.memo ?? null;
  return (
    <div className={`${SUB_BOX} grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 px-3 py-1.5 text-[12.5px]`}>
      <span className={MUTED}>적응자료 버전</span>
      <span className={`${TEXT} font-semibold tabular-nums`}>{option?.adapt_version || '없음'}</span>
      <span className={MUTED}>설명</span>
      <span className={`${TEXT} line-clamp-2 font-semibold`} title={memo ?? undefined}>{memo || '없음'}</span>
      <span className={`col-span-2 text-[11.5px] ${MUTED}`}>버전·설명 고치기는 묶음 자세히에서 합니다.</span>
    </div>
  );
}
