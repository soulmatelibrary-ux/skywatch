// 변경 건 목록 칸 (2-2): 44px 머리글 + 목록(건 순). 작업 024: 묶기 버튼 [1년 보기|건 목록] — 1년 보기는 ChangeSetYearMode
// 작업 033: 줄마다 체크칸 + 1건 이상 고르면 칸 맨 아래 묶기 막대(BundleBar)
import { useEffect } from 'react';
import { hasFilters, type ChangeSetListState } from '../../../hooks/useChangeSetList';
import type { ChangeSetGroup } from '../../../hooks/useChangeSetWorkspace';
import { pickedOf, type BundlePick } from '../../../hooks/useBundlePick';
import { setLabel } from '../../../utils/changeSetFormat';
import { V2_PANEL_HEAD } from '../../common/v2Styles';
import { BundleBar } from './BundleBar';
import { ChangeSetListRow } from './ChangeSetListRow';
import { PaneMessage } from './PaneMessage';
import { MUTED, PRIMARY_SM, SEG_WRAP, STRONG, segBtn } from './csStyles';

interface Props {
  list: ChangeSetListState;
  group: ChangeSetGroup;
  onGroup: (g: ChangeSetGroup) => void;
  selectedId: number | null;
  onOpen: (id: number) => void;
  onCreate: () => void;
  onGoDocs: () => void;
  bundle: BundlePick;
  onBundled: (deployId: number) => void;
}

export function ChangeSetList({ list, group, onGroup, selectedId, onOpen, onCreate, onGoDocs, bundle, onBundled }: Props) {
  const { items, total, error, loading } = list;
  const filtered = hasFilters(list.filters);
  const picks = (items ?? []).map(s => pickedOf(s, setLabel(s)));
  const { refresh } = bundle;
  // 다시 읽은 줄(묶은 뒤·다른 창에서 고침)로 고른 건 정보(이미 든 묶음)를 맞춘다
  useEffect(() => { if (items) refresh(items.map(s => pickedOf(s, setLabel(s)))); }, [items, refresh]);

  let body;
  if (error) {
    body = <PaneMessage error title="변경 건을 불러오지 못했습니다." text="서버 연결을 확인한 뒤 다시 불러오세요. 문서 보기는 그대로 쓸 수 있습니다." action={{ label: '다시 불러오기', onClick: () => void list.reload() }} />;
  } else if (items === null || (loading && !items.length)) {
    body = <PaneMessage title="불러오는 중…" />;
  } else if (!items.length && filtered) {
    body = <PaneMessage title="조건에 맞는 변경 건이 없습니다." text="기간을 넓히거나 조건을 지워 보세요." action={{ label: '조건 지우기', onClick: () => list.setFilters({}) }} />;
  } else if (!items.length) {
    body = <PaneMessage title="아직 변경 건이 없습니다." text={'문서 보기에서 심의결과 문서를 고르고 "이 문서로 변경 건 만들기"를 누르세요. 문서는 원래 분류에 그대로 남습니다.'} action={{ label: '문서 보기로', onClick: onGoDocs }} />;
  } else {
    body = (
      <div className="divide-y divide-slate-100 dark:divide-slate-800/90">
        {items.map((s, i) => <ChangeSetListRow key={s.id} item={s} selected={s.id === selectedId} onOpen={onOpen}
          checked={bundle.has(s.id)} onCheck={shift => bundle.click(picks[i], shift, picks)} />)}
      </div>
    );
  }

  return (
    <>
      <div className={`flex h-[44px] shrink-0 items-center gap-2 border-b border-slate-200/90 bg-slate-50/90 px-3 text-[12px] dark:border-slate-700/85 dark:bg-slate-800/85 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] ${MUTED} ${V2_PANEL_HEAD}`}>
        <span>총 <b className={`font-bold tabular-nums ${STRONG}`}>{items ? total.toLocaleString() : '–'}</b>건</span>
        {filtered && <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-sky-500/15 dark:text-sky-300">필터</span>}
        <span className="flex-1" />
        <span role="group" aria-label="목록 묶기" className={SEG_WRAP}>
          <button type="button" aria-pressed={group === 'year'} onClick={() => onGroup('year')} className={segBtn(group === 'year')}>1년 보기</button>
          <button type="button" aria-pressed={group === 'set'} onClick={() => onGroup('set')} className={segBtn(group === 'set')}>건 목록</button>
        </span>
        <button type="button" onClick={onCreate} className={PRIMARY_SM}>+ 새 변경 건</button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" aria-busy={loading}>
        {body}
      </div>
      {bundle.size > 0 && <BundleBar bundle={bundle} visibleIds={picks.map(p => p.id)} onDone={onBundled} />}
    </>
  );
}
