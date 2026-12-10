// 찾은 결과 (가운데 칸): 44px 머리글 + 탭 + 대상/변경 건/문서 본문 결과. 작업 033: 변경 건 줄 체크칸 + 칸 맨 아래 묶기 막대
import { useState } from 'react';
import { useChangeSetSearch } from '../../../hooks/useChangeSetQueries';
import { pickedOf, type BundlePick } from '../../../hooks/useBundlePick';
import { setLabel } from '../../../utils/changeSetFormat';
import { V2_PANEL_HEAD } from '../../common/v2Styles';
import { BundleBar } from './BundleBar';
import { ChangeSetListRow } from './ChangeSetListRow';
import { PaneMessage } from './PaneMessage';
import { DocResult, TargetResult } from './SearchResultItems';
import { BTN_SM, MUTED, STRONG } from './csStyles';

type Tab = 'all' | 'target' | 'set' | 'doc';

interface Props {
  q: string;
  selectedId: number | null;
  onClear: () => void;
  onOpenSet: (id: number) => void;
  onOpenTarget: (kind: string, name: string) => void;
  onOpenDoc: (techDocId: number) => void;
  bundle: BundlePick;
  onBundled: (deployId: number) => void;
}

const GROUP = `border-b border-slate-100 bg-slate-50/80 px-3.5 py-1.5 text-[11.5px] font-bold dark:border-slate-800 dark:bg-slate-800/50 v2:border-[var(--v2-line-soft)] v2:bg-[var(--v2-sub)] ${MUTED}`;
const tabCls = (on: boolean) => `rounded-md px-2.5 py-1 text-[12px] transition ${on
  ? 'bg-blue-50 font-bold text-blue-700 dark:bg-sky-500/15 dark:text-sky-300 v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]'
  : `font-medium hover:bg-slate-100 dark:hover:bg-slate-800 ${MUTED}`}`;

function More({ shown, total }: { shown: number; total: number }) {
  return total > shown ? <p className={`px-3.5 py-1.5 text-[12px] ${MUTED}`}>앞 {shown}개만 보입니다 (모두 {total}개). 검색어를 더 붙여 좁혀 보세요.</p> : null;
}

export function ChangeSetSearchResults({ q, selectedId, onClear, onOpenSet, onOpenTarget, onOpenDoc, bundle, onBundled }: Props) {
  const { data, status, reload } = useChangeSetSearch(q);
  const [tab, setTab] = useState<Tab>('all');
  const picks = (data?.sets.items ?? []).map(s => pickedOf(s, setLabel(s)));
  const shownIds = tab === 'all' || tab === 'set' ? picks.map(p => p.id) : [];
  const n = data
    ? { target: data.targets.total, set: data.sets.total, doc: data.docs.total }
    : { target: 0, set: 0, doc: 0 };
  const all = n.target + n.set + n.doc;
  const show = (t: Tab) => tab === 'all' || tab === t;
  const tabs: [Tab, string, number][] = [['all', '전체', all], ['target', '대상', n.target], ['set', '변경 건', n.set], ['doc', '문서 본문', n.doc]];

  let body;
  if (status === 'error') {
    body = <PaneMessage error title="찾지 못했습니다." text="서버 연결을 확인한 뒤 다시 찾아 보세요." action={{ label: '다시 찾기', onClick: reload }} />;
  } else if (!data) {
    body = <PaneMessage title="찾는 중…" />;
  } else if (!all) {
    body = <PaneMessage title={`"${q}"에 맞는 대상·건·문서가 없습니다.`} text="띄어쓰기를 바꾸거나 더 짧은 말로 찾아 보세요. 본문을 아직 꺼내지 못한 hwp 문서는 찾기에 걸리지 않습니다." />;
  } else {
    body = (
      <>
        {show('target') && n.target > 0 && (
          <section aria-label="대상">
            <h3 className={GROUP}>대상 (항로·지점·절차·파라미터 …)</h3>
            {data.targets.items.map(t => <TargetResult key={`${t.target_kind}|${t.target_name}`} item={t} q={q} onOpenTarget={onOpenTarget} onOpenSet={onOpenSet} />)}
            <More shown={data.targets.items.length} total={n.target} />
          </section>
        )}
        {show('set') && n.set > 0 && (
          <section aria-label="변경 건">
            <h3 className={GROUP}>변경 건 (작업 내용 포함)</h3>
            {data.sets.items.map((s, i) => <ChangeSetListRow key={s.id} item={s} selected={s.id === selectedId} q={q} onOpen={onOpenSet}
              checked={bundle.has(s.id)} onCheck={shift => bundle.click(picks[i], shift, picks)} />)}
            <More shown={data.sets.items.length} total={n.set} />
          </section>
        )}
        {show('doc') && n.doc > 0 && (
          <section aria-label="문서 본문">
            <h3 className={GROUP}>문서 본문 (hwp 추출 글 포함)</h3>
            {data.docs.items.map(d => <DocResult key={d.tech_doc_id} item={d} q={q} onOpenDoc={onOpenDoc} onOpenSet={onOpenSet} />)}
            <More shown={data.docs.items.length} total={n.doc} />
          </section>
        )}
      </>
    );
  }

  return (
    <>
      <div className={`flex h-[44px] shrink-0 items-center gap-2 border-b border-slate-200/90 bg-slate-50/90 px-3 text-[12px] dark:border-slate-700/85 dark:bg-slate-800/85 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] ${MUTED} ${V2_PANEL_HEAD}`}>
        <span>검색 결과</span>
        <b className={`min-w-0 truncate ${STRONG}`}>"{q}"</b>
        <span className="flex-1" />
        <button type="button" onClick={onClear} className={BTN_SM}>초기화</button>
      </div>
      <div role="group" aria-label="결과 종류" className="flex shrink-0 flex-wrap gap-1 border-b border-slate-200/90 px-2.5 py-1.5 dark:border-slate-700/85 v2:border-[var(--v2-line)]">
        {tabs.map(([k, label, count]) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={tabCls(tab === k)}>
            {label} <span className="tabular-nums">{data ? count : ''}</span>
          </button>
        ))}
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" aria-busy={status === 'loading'}>{body}</div>
      {bundle.size > 0 && <BundleBar bundle={bundle} visibleIds={shownIds} onDone={onBundled} />}
    </>
  );
}
