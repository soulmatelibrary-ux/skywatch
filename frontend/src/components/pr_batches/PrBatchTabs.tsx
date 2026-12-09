import { V2_PANEL } from '../common/v2Styles';

export type PrBatchTab = 'items' | 'verifications' | 'docs';

interface Props {
  value: PrBatchTab;
  onChange: (tab: PrBatchTab) => void;
  itemCount: number;
  verifiedCount: number;
  documentCount: number;
}

type Tone = 'done' | 'doing' | 'todo';

const DOT: Record<Tone, string> = {
  done: 'bg-emerald-500 dark:bg-emerald-400',
  doing: 'bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]',
  todo: 'bg-slate-300 dark:bg-slate-600',
};

// 작업에는 순서가 있다: ① 검증할 PR 목록을 만들고 → ② 각자 검증하고 → ③ 원본 문서를 모아 둔다.
export function PrBatchTabs({ value, onChange, itemCount, verifiedCount, documentCount }: Props) {
  const steps: { id: PrBatchTab; label: string; note: string; tone: Tone }[] = [
    { id: 'items', label: '1. PR 목록', note: itemCount ? `${itemCount}건 등록됨` : '아직 없음 · 여기서 시작', tone: itemCount ? 'done' : 'todo' },
    {
      id: 'verifications',
      label: '2. 검증하기',
      note: itemCount ? `${verifiedCount}/${itemCount}건 검증됨` : '목록을 만든 뒤 시작',
      tone: itemCount && verifiedCount >= itemCount ? 'done' : verifiedCount ? 'doing' : 'todo',
    },
    { id: 'docs', label: '3. 원본 문서', note: documentCount ? `${documentCount}개 올라 있음` : '아직 없음', tone: documentCount ? 'done' : 'todo' },
  ];

  return (
    <div
      role="group"
      aria-label="검증 진행 단계"
      className="grid shrink-0 gap-2 border-b border-slate-200/90 bg-[#F3F6F9] px-4 py-2 @xl:grid-cols-3 dark:border-slate-700/85 dark:bg-[#0B1524] v2:border-[var(--v2-line)] v2:bg-[var(--v2-bg)]"
    >
      {steps.map(step => {
        const active = value === step.id;
        return (
          <button
            key={step.id}
            type="button"
            aria-current={active ? 'step' : undefined}
            onClick={() => onChange(step.id)}
            className={`flex min-w-0 items-center gap-2 rounded-xl border px-3 py-2 text-left transition focus-visible:outline-2 focus-visible:outline-blue-500 ${
              active
                ? 'border-blue-400 bg-white shadow-xs ring-1 ring-blue-500/15 dark:border-sky-400/60 dark:bg-slate-900 dark:ring-sky-400/15 v2:rounded-md v2:border-[var(--v2-accent)] v2:bg-[var(--v2-panel)] v2:shadow-none v2:ring-0'
                : `border-slate-200/90 bg-white/80 hover:border-slate-300 hover:bg-white dark:border-slate-700/85 dark:bg-slate-900/55 dark:hover:bg-slate-900 ${V2_PANEL} v2:hover:bg-[var(--v2-hover)]`
            }`}
          >
            <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[step.tone]}`} />
            <span className={`shrink-0 text-[13.5px] font-bold ${
              active ? 'text-blue-700 dark:text-sky-300 v2:text-[var(--v2-accent)]' : 'text-slate-700 dark:text-slate-200 v2:text-[var(--v2-text)]'
            }`}>
              {step.label}
            </span>
            <span className="min-w-0 truncate text-[12px] text-slate-500 dark:text-slate-400">{step.note}</span>
          </button>
        );
      })}
    </div>
  );
}
