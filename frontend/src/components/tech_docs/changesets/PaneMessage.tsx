// 칸 가운데 상태 문구(불러오는 중·없음·오류) — 건 상세·대상 이력·버전 모아 보기·찾은 결과 공용
import { BTN, MUTED, TEXT } from './csStyles';

interface Props {
  title: string;
  text?: string;
  error?: boolean;
  action?: { label: string; onClick: () => void };
}

export function PaneMessage({ title, text, error, action }: Props) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-5 py-10 text-center" role={error ? 'alert' : undefined}>
      <p className={`text-[14.5px] font-semibold ${error ? 'text-red-700 dark:text-red-300' : TEXT}`}>{title}</p>
      {text && <p className={`max-w-[44ch] text-[12.5px] leading-[1.55] ${MUTED}`}>{text}</p>}
      {action && <button type="button" onClick={action.onClick} className={`${BTN} mt-2`}>{action.label}</button>}
    </div>
  );
}
