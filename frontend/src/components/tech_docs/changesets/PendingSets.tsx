// 배포일 없음 (작업 024 2-1, 올해일 때만): 접힌 머리 "배포일 없음 N [펼치기]" → 출처 거르기 + 줄마다 체크 + 출처·번호·제목(전산개발위는 심의 근거 칩).
// 작업 033: 모든 출처 건이 나오고, 체크는 건 목록과 같은 고르기(ws.bundle). 묶기는 1년 보기 칸 맨 아래 공용 막대(BundleBar)가 한다.
import type { ChangeSetSource } from '../../../types/changeSet';
import type { CommitteeChip } from '../../../types/deploySet';
import type { BundlePick, PickedSet } from '../../../hooks/useBundlePick';
import { SOURCES } from '../../../constants/changeTargets';
import { noLabel } from '../../../utils/committeeNo';
import { liveSource, pendingVisible } from '../../../utils/deployPick';
import { SourceChip } from './ChangeSetChips';
import { SetChipLine, SetEvidence, type MissingTarget } from './DeployYearRow';
import { LINK, SEG_WRAP, STRONG, segBtn } from './csStyles';

interface Props {
  items: CommitteeChip[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bundle: BundlePick;
  selectedId?: number | null;
  onOpenSet?: (id: number) => void;
  onOpenDoc: (techDocId: number) => void;
  onMissing?: (t: MissingTarget) => void;
}

const HEAD = `sticky top-0 z-[2] flex items-center gap-2 border-b border-slate-200/90 bg-slate-50/90 px-4 py-2 text-[13px] font-bold dark:border-slate-700/85 dark:bg-slate-800/85 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] ${STRONG}`;

// label 이 비면 [고른 N건] 빼기 단추 이름이 " 빼기"뿐이라 번호 없는 건은 제목으로(037)
const pickedOfChip = (s: CommitteeChip): PickedSet => ({ id: s.id, label: s.doc_no ? noLabel(s.doc_no) : s.title, title: s.title, source: s.source, deployIds: [] });

export function PendingSets({ items, open, onOpenChange, bundle, selectedId, onOpenSet, onOpenDoc, onMissing }: Props) {
  if (!items.length) return null;
  const source = liveSource(items, bundle.source);
  const shown = pendingVisible(items, source);
  const picks = shown.map(pickedOfChip);
  const counts = SOURCES.map(x => ({ ...x, n: items.filter(s => s.source === x.key).length })).filter(x => x.n > 0);
  return (
    <section aria-label="배포일 없음">
      <div className={HEAD}>
        <span>배포일 없음</span>
        <span className="rounded-full bg-amber-100/90 px-2 py-px text-[11.5px] font-bold tabular-nums text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">{items.length}</span>
        <span className="flex-1" />
        <button type="button" onClick={() => onOpenChange(!open)} aria-expanded={open} className={LINK}>{open ? '접기' : '펼치기'}</button>
      </div>
      {open && <>
        {counts.length > 1 && (
          <div role="group" aria-label="출처 거르기" className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-white px-4 py-1.5 dark:border-slate-800 dark:bg-slate-900 v2:bg-[var(--v2-panel)]">
            <span className={SEG_WRAP}>
              <button type="button" aria-pressed={!source} onClick={() => bundle.setSource(null)} className={segBtn(!source)}>
                전체 <span className="ml-1 tabular-nums">{items.length}</span>
              </button>
              {counts.map(x => (
                <button key={x.key} type="button" aria-pressed={source === x.key} onClick={() => bundle.setSource(x.key)} className={segBtn(source === x.key)}>
                  {x.chip} <span className="ml-1 tabular-nums">{x.n}</span>
                </button>
              ))}
            </span>
          </div>
        )}
        {shown.map((s, i) => {
          const checked = bundle.has(s.id);
          const active = selectedId === s.id;
          return (
            <div key={s.id}
              className={`flex items-center gap-2.5 border-b border-slate-100 px-4 py-2.5 transition dark:border-slate-800 ${
                active
                  ? 'bg-blue-50/85 shadow-[inset_3px_0_0_#2563eb] dark:bg-sky-500/15 dark:shadow-[inset_3px_0_0_#38bdf8] v2:bg-[var(--v2-sel)] v2:shadow-[inset_3px_0_0_var(--v2-accent)]'
                  : checked
                    ? 'bg-amber-50/55 dark:bg-amber-500/10'
                    : 'bg-white hover:bg-slate-50/90 dark:bg-slate-900 dark:hover:bg-slate-800/60 v2:bg-[var(--v2-panel)] v2:hover:bg-[var(--v2-hover)]'
              }`}>
              <input type="checkbox" checked={checked} readOnly
                onClick={e => bundle.click(picks[i], e.shiftKey, picks)}
                aria-label={`${s.doc_no ? noLabel(s.doc_no) : s.title} 고르기`}
                className="h-4 w-4 shrink-0 cursor-pointer accent-blue-600" />
              {/* 줄 내용 = 자세히 열기 단추(키보드로도 열림, 037). 근거 칩은 단추 밖 — 단추 안에 단추를 넣지 않는다 */}
              <button type="button" onClick={() => onOpenSet?.(s.id)} disabled={!onOpenSet} aria-current={active || undefined}
                title={onOpenSet ? '오른쪽에 자세히 열기' : undefined}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-default dark:focus-visible:outline-sky-400">
                <SourceChip source={s.source as ChangeSetSource} />
                <span className="min-w-0 flex-1"><SetChipLine s={s} onOpenDoc={onOpenDoc} evidence={false} /></span>
              </button>
              {s.source === 'committee' && <SetEvidence s={s} onOpenDoc={onOpenDoc} onMissing={onMissing} />}
            </div>
          );
        })}
      </>}
    </section>
  );
}
