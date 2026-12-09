import { V2_PANEL } from '../common/v2Styles';
import { PR_BTN_SM, PR_PRIMARY_SM } from '../issues/PrSectionBar';

interface Props {
  onExcel: () => void;
  onPick: () => void;
  onAdd: () => void;
}

// 목록을 만드는 세 가지 방법. 가장 자주 쓰는 '엑셀로 한 번에 등록'을 주 버튼으로 둔다.
export function PrBatchItemActions({ onExcel, onPick, onAdd }: Props) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <button type="button" onClick={onExcel} className={PR_PRIMARY_SM}>엑셀로 한 번에 등록</button>
      <button type="button" onClick={onPick} className={PR_BTN_SM}>개별 PR에서 가져오기</button>
      <button type="button" onClick={onAdd} className={PR_BTN_SM}>직접 추가</button>
    </div>
  );
}

const WAYS = [
  { key: 'excel', title: '엑셀로 한 번에 등록', text: '제작사가 준 PR 목록 엑셀을 올리면 목록이 만들어집니다. 개별 PR에 없는 PR은 함께 등록됩니다.', main: true },
  { key: 'pick', title: '개별 PR에서 가져오기', text: '우리가 등록해 둔 개별 PR 중에서 이번 버전에 들어간 것을 골라 담습니다.', main: false },
  { key: 'add', title: '직접 추가', text: 'PR 번호와 제목을 하나씩 입력합니다. 한두 건만 더할 때 편합니다.', main: false },
] as const;

// 목록이 비어 있을 때: 무엇을 어떻게 시작할지 선택지를 카드로 보여 준다.
export function PrBatchItemEmpty(props: Props) {
  const run = { excel: props.onExcel, pick: props.onPick, add: props.onAdd };
  return (
    <div className="space-y-3 py-4">
      <p className="text-center text-[13px] font-medium text-slate-600 dark:text-slate-300">
        아직 검증할 PR이 없습니다. 아래 방법 중 하나로 목록을 만들어 주세요.
      </p>
      <div className="grid gap-2.5 @2xl:grid-cols-3">
        {WAYS.map(way => (
          <button
            key={way.key}
            type="button"
            onClick={run[way.key]}
            className={`rounded-xl border p-3.5 text-left transition ${
              way.main
                ? `border-blue-300 bg-blue-50/45 hover:border-blue-400 hover:bg-blue-50/80 dark:border-sky-400/45 dark:bg-sky-500/10 dark:hover:border-sky-400/70 dark:hover:bg-sky-500/15 ${V2_PANEL} v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)]`
                : `border-slate-200/90 bg-white hover:border-blue-300 hover:bg-slate-50/80 dark:border-slate-700/85 dark:bg-slate-900 dark:hover:border-sky-400/40 dark:hover:bg-slate-800 ${V2_PANEL} v2:hover:bg-[var(--v2-hover)]`
            }`}
          >
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 shrink-0 rounded-full ${way.main ? 'bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]' : 'bg-slate-400 dark:bg-slate-500'}`} />
              <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 v2:text-[var(--v2-text)]">{way.title}</span>
            </div>
            <span className="mt-1.5 block text-[12px] leading-relaxed text-slate-600 dark:text-slate-400">{way.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
