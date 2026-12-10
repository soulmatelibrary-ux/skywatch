// 공용 묶기 막대 (작업 033 2-2): 건 목록·찾기 결과·1년 보기 칸 맨 아래 고정. 고른 건 → 배포일(기존 묶음 또는 새 날짜 + 버전·한 줄 설명) → [묶기].
// 확인창 없이 "넣을 곳 문장"으로 결과를 미리 보여 준다. 실패하면 고른 것·입력은 그대로 두고 막대 안에 이유.
import { useEffect, useId, useRef, useState } from 'react';
import type { BundlePick } from '../../../hooks/useBundlePick';
import { useBundleSubmit } from '../../../hooks/useBundleSubmit';
import { useChangeSetSuggestions } from '../../../hooks/useChangeSetLookups';
import { useDeployOptions } from '../../../hooks/useDeployQueries';
import { bundleSentence, deployOptionText, samePick } from '../../../utils/deployPick';
import { BundlePicked } from './BundlePicked';
import { BundleTargetInfo } from './BundleTargetInfo';
import { DeployDatePicker } from './DeployDatePicker';
import { INPUT_SM, LABEL, LINK, MUTED, PRIMARY_SM, STRONG } from './csStyles';

const MAX = 200;   // 서버 한도(한 번에 담는 건 수)
const SMALL = `text-[12px] ${MUTED}`;
const FIELD_LABEL = `${LABEL} w-[84px] shrink-0 @min-[720px]:w-auto`;

interface Props {
  bundle: BundlePick;
  /** 지금 칸에 보이는 건(목록 밖 수 세기) */
  visibleIds: number[];
  onDone: (deployId: number) => void;
}

export function BundleBar({ bundle, visibleIds, onDone }: Props) {
  const id = useId();
  const options = useDeployOptions(true);
  const suggestions = useChangeSetSuggestions();
  const { busy, error, submit, clearError } = useBundleSubmit();
  const [openList, setOpenList] = useState(false);
  const goRef = useRef<HTMLButtonElement>(null);
  const { items, pick } = bundle;
  const visible = new Set(visibleIds);
  const outside = items.filter(s => !visible.has(s.id)).length;
  const skipped = pick.mode === 'existing' ? items.filter(s => s.deployIds.includes(pick.id)).length : 0;
  const sentence = bundleSentence(items.length, skipped, pick, options.data);
  const same = samePick(pick, options.data);
  const np = pick.mode === 'new' ? pick : null;
  const reason = pick.mode === 'none' ? '배포일을 고르세요.'
    : np && np.kind === 'base' && np.pr_batch_id == null ? '베이스는 PR 버전을 고르세요.'
      : items.length > MAX ? `한 번에 ${MAX}건까지 묶을 수 있습니다. ${MAX}건 넘게 골랐습니다.` : null;
  const canGo = !reason && !busy && !(pick.mode === 'existing' && skipped >= items.length);

  useEffect(() => { if (error) goRef.current?.focus(); }, [error]);

  const go = async () => {
    const deployId = await submit(items.map(s => s.id), pick);
    if (deployId == null) return;
    bundle.reset();
    onDone(deployId);
  };

  let picker;
  if (options.status === 'error' && !options.data) {
    picker = <span className="text-[12px] text-red-700 dark:text-red-300">배포일 목록을 읽지 못했습니다. <button type="button" onClick={options.reload} className={LINK}>다시 읽기</button></span>;
  } else if (!options.data) {
    picker = <select disabled aria-label="배포일" className={`${INPUT_SM} max-w-[260px]`}><option>배포일 목록 읽는 중…</option></select>;
  } else {
    picker = <DeployDatePicker options={options.data} value={pick} onChange={p => { clearError(); bundle.setPick(p); }} />;
  }

  return (
    <div role="region" aria-label="고른 건 묶기" aria-busy={busy}
      className="@container sw-print-hide max-h-[55%] shrink-0 overflow-y-auto border-t-2 border-amber-300 bg-slate-50 px-3 py-2 dark:border-amber-400/50 dark:bg-slate-800/85 v2:border-amber-400/70 v2:bg-[var(--v2-sub)]">
      <fieldset disabled={busy} className="m-0 flex min-w-0 flex-col gap-1.5 border-0 bg-inherit p-0">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-expanded={openList} onClick={() => setOpenList(v => !v)}
            className="inline-flex h-[24px] items-center gap-1 rounded-md bg-amber-100 px-2 text-[12px] font-bold tabular-nums text-amber-800 hover:bg-amber-200/70 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25">
            고른 {items.length}건 <span aria-hidden="true">{openList ? '▴' : '▾'}</span>
          </button>
          {outside > 0 && <span className={SMALL}>목록에 없는 {outside}건 포함</span>}
          <button type="button" onClick={bundle.reset} className={`ml-auto ${LINK}`}>고르기 해제</button>{/* 배포일 선택도 비운다(033 남은 불편, 037) */}
        </div>
        {openList && <BundlePicked items={items} visibleIds={visible} onRemove={bundle.remove} />}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">{picker}</div>
        {np && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <label htmlFor={`${id}-v`} className={FIELD_LABEL}>{np.kind === 'base' ? '적응자료 버전(선택)' : '적응자료 버전'}</label>
            <input id={`${id}-v`} list={`${id}-vl`} value={np.adapt_version} maxLength={100} placeholder="예: ADP 26.3"
              onChange={e => bundle.setPick({ ...np, adapt_version: e.target.value })} className={`${INPUT_SM} w-[140px] tabular-nums`} />
            <datalist id={`${id}-vl`}>{suggestions.adapt_versions.map(v => <option key={v} value={v} />)}</datalist>
            <label htmlFor={`${id}-m`} className={FIELD_LABEL}>한 줄 설명</label>
            <input id={`${id}-m`} value={np.memo} maxLength={200} placeholder="무엇을 넣었는지 한 줄 (예: 항로 2건 + 주파수 표기)"
              onChange={e => bundle.setPick({ ...np, memo: e.target.value })} className={`${INPUT_SM} min-w-[160px] flex-1`} />
          </div>
        )}
        {pick.mode === 'existing' && <BundleTargetInfo option={options.data?.deploys.find(d => d.id === pick.id)} />}
        {sentence && (
          <p className={`text-[13px] font-semibold leading-snug ${STRONG}`}>
            {sentence.main}{sentence.skip && <span className={`font-normal ${MUTED}`}> {sentence.skip}</span>}
          </p>
        )}
        <div className="sticky bottom-0 flex flex-wrap items-center gap-2 bg-inherit">
          <span className="min-w-0 flex-1">
            {error ? <span role="alert" className="text-[12px] font-semibold text-red-700 dark:text-red-300">{error}</span>
              : reason ? <span className={SMALL}>{reason}</span>
                : same && <span className={SMALL}>{deployOptionText(same)} 묶음이 이미 있습니다. <button type="button" onClick={() => bundle.setPick({ mode: 'existing', id: same.id })} className={LINK}>그 묶음에 넣기</button></span>}
          </span>
          <button ref={goRef} type="button" disabled={!canGo} onClick={() => void go()} className={`ml-auto min-w-[74px] ${PRIMARY_SM}`}>
            {busy ? '묶는 중…' : '묶기'}
          </button>
        </div>
      </fieldset>
    </div>
  );
}
