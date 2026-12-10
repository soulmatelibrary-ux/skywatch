import { Panel } from '../../components/shiftlog/Panel';
import { V2_PANEL } from '../../components/common/v2Styles';
import { SL_BTN_SM, SL_PRIMARY_SM } from '../../components/shiftlog/shiftStyles';
import { useThreadCandidates } from '../../hooks/useThreadCandidates';

const REC: Record<string, [string, string]> = {
  project: ['장기 과제', 'text-blue-600 dark:text-sky-400'],
  thread: ['이어지는 일', 'text-emerald-700 dark:text-emerald-400'],
};

/** 과제 묶기 — 기존 카드의 같은 제목을 과제로 묶는다. 기존 카드는 바뀌지 않고 연결만 추가된다. */
export function ThreadMergePage() {
  const { items, isLoading, apply, busyNorm } = useThreadCandidates();
  return (
    <div className="h-full overflow-auto px-5 pb-10 pt-3.5">
      <Panel title={<>기존 카드에서 찾은 과제 후보 <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">괄호 표기·공백을 걷어낸 같은 제목 · 아직 과제에 연결되지 않은 카드만</span></>}>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead className="bg-slate-50/90 text-left text-[12px] font-semibold text-slate-500 dark:bg-slate-800/85 dark:text-slate-400">
              <tr><th className="px-4 py-2.5">대표 제목</th><th className="px-4 py-2.5 text-right">카드 수</th><th className="px-4 py-2.5">기간</th><th className="px-4 py-2.5">원래 제목 예시</th><th className="px-4 py-2.5">추천</th><th className="px-4 py-2.5" /></tr>
            </thead>
            <tbody>
              {items.map(c => {
                const [label, tone] = REC[c.recommend] ?? REC.thread;
                const busy = busyNorm === c.norm;
                return (
                  <tr key={c.norm} className="border-t border-slate-100 align-top transition hover:bg-slate-50/80 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800/55">
                    <td className="px-4 py-2.5 font-semibold text-slate-800 dark:text-slate-100">{c.examples[0] ?? c.norm}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{c.count.toLocaleString()}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 tabular-nums text-[12px] text-slate-500 dark:text-slate-400">{c.first_date} ~ {c.last_date}</td>
                    <td className="px-4 py-2.5 text-[12px] text-slate-500 dark:text-slate-400">{c.examples.map(e => <div key={e}>{e}</div>)}</td>
                    <td className={`whitespace-nowrap px-4 py-2.5 text-[12px] font-bold ${tone}`}>{label}</td>
                    <td className="whitespace-nowrap px-4 py-2.5">
                      <div className="flex gap-1.5">
                        <button type="button" disabled={busy} onClick={() => apply(c.norm, 'project')} className={SL_PRIMARY_SM}>장기 과제</button>
                        <button type="button" disabled={busy} onClick={() => apply(c.norm, 'thread')} className={SL_BTN_SM} title="3일 넘게 비는 구간에서 끊어 각각 이어지는 일로">이어지는 일</button>
                        <button type="button" disabled={busy} onClick={() => apply(c.norm, 'skip')} className="inline-flex h-[28px] items-center rounded-lg px-2 text-[12px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200">제외</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!isLoading && items.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">묶을 후보가 없습니다.</td></tr>}
              {isLoading && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">불러오는 중...</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
      <div className={`mt-4 rounded-xl border border-dashed border-blue-300/90 bg-white px-4 py-3 text-[13px] text-slate-600 dark:border-sky-400/40 dark:bg-slate-900 dark:text-slate-300 ${V2_PANEL}`}>
        <b className="text-blue-600 dark:text-sky-400">안내</b> 장기 과제는 같은 제목 카드 전체를 하나로 묶습니다. 이어지는 일은 3일 넘게 비는 구간에서 끊어 2장 이상인 묶음마다 과제를 만듭니다.
        제외한 후보는 다시 나오지 않습니다. 기존 카드 내용과 상태는 바뀌지 않습니다.
      </div>
    </div>
  );
}
