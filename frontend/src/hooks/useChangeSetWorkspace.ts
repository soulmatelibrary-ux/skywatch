import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useChangeSetList } from './useChangeSetList';
import { useChangeSetPanes } from './useChangeSetPanes';
import { useBundlePick } from './useBundlePick';
import { NO_YEAR_FILTERS, type YearFilters } from '../utils/deployStatus';

export type TechDocView = 'docs' | 'sets';
/** year = 배포 1년 보기(작업 024, 기본), set = 건 목록(014 목록+상세). 예전 'ver'(버전별)는 year 로 */
export type ChangeSetGroup = 'year' | 'set';
const VIEW_KEY = 'techDocView';
const GROUP_KEY = 'changeSetGroup';
const LEAVE_MSG = '작성 중인 내용이 있습니다. 이동하시겠습니까?';

function initialView(params: URLSearchParams): TechDocView {
  const v = params.get('view');
  if (v === 'sets' || v === 'docs') return v;
  if (params.get('target') || params.get('deploy')) return 'sets';
  if (params.get('id')) return 'docs';  // 문서 번호로 열면 문서 보기
  try { return localStorage.getItem(VIEW_KEY) === 'sets' ? 'sets' : 'docs'; } catch { return 'docs'; }
}

const initialGroup = (): ChangeSetGroup => { try { return localStorage.getItem(GROUP_KEY) === 'set' ? 'set' : 'year'; } catch { return 'year'; } };

/** 창 폭이 목록+상세 두 칸에 모자라면(960 반쪽 창) 한 칸씩 */
function useNarrow(maxWidth: number) {
  const query = `(max-width: ${maxWidth}px)`;
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on); return () => mq.removeEventListener('change', on);
  }, [query]);
  return narrow;
}

/** 관제문서 창의 "문서 | 변경 건" 보기 상태 + 목록 묶기(1년 보기·건 목록) + 오른쪽 칸(건·대상 이력·버전) + 작성·편집 중 이탈 확인 */
export function useChangeSetWorkspace(onDocsSaved?: (docIds: number[]) => void) {
  const [params, setParams] = useSearchParams();
  const [view, setViewState] = useState<TechDocView>(() => initialView(params));
  const [group, setGroupState] = useState<ChangeSetGroup>(initialGroup);
  const [dirty, setDirty] = useState(false);
  const list = useChangeSetList(view === 'sets');
  // 건 목록(목록 400 + 건 상세)은 1199 이하 한 칸, 1년 보기(목록 + 오른쪽 자세히 440~760)는 960 이하 한 칸(작업 032)
  const narrow = useNarrow(1199);
  const yearNarrow = useNarrow(960);
  // 1년 보기 상태(연도·필터·펼친 줄)를 상위에 유지해 문서 탭·건 목록에 다녀와도 초기화되지 않게 한다
  const [year, setYear] = useState<number | null>(() => Number(params.get('year')) || null);
  const [yearFilters, setYearFilters] = useState<YearFilters>(NO_YEAR_FILTERS);
  const [yearOpenKey, setYearOpenKey] = useState<string | null>(null);
  const bundle = useBundlePick();   // 작업 033: 묶을 고른 건(1년 보기 ↔ 건 목록 전환에도 유지). onDocsSaved = 고른 문서로 만든 건 저장 후

  useEffect(() => {
    if (!dirty) return undefined;
    const onUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', onUnload); return () => window.removeEventListener('beforeunload', onUnload);
  }, [dirty]);

  /** 작성·편집 중이면 묻고, 떠나면 그 상태를 푼다 */
  const leave = useCallback(() => {
    if (dirty && !confirm(LEAVE_MSG)) return false;
    setDirty(false);
    return true;
  }, [dirty]);

  const switchView = useCallback((v: TechDocView) => {
    setViewState(v);
    try { localStorage.setItem(VIEW_KEY, v); } catch { /* 저장 불가 무시 */ }
    setParams(prev => {
      const next = new URLSearchParams(prev);
      if (v === 'sets') next.set('view', 'sets'); else next.delete('view');
      return next;
    }, { replace: true });
  }, [setParams]);
  const ensureSets = useCallback(() => { if (view !== 'sets') switchView('sets'); }, [view, switchView]);
  const panes = useChangeSetPanes(leave, ensureSets, setDirty, onDocsSaved);
  const { closeCreate } = panes;

  const setView = useCallback((v: TechDocView) => {
    if (v === view) return true;  // 같은 보기를 다시 누르면 묻지도 풀지도 않는다
    if (!leave()) return false;
    closeCreate();
    switchView(v);
    return true;
  }, [view, leave, closeCreate, switchView]);

  const setGroup = useCallback((g: ChangeSetGroup) => {
    setGroupState(g);
    try { localStorage.setItem(GROUP_KEY, g); } catch { /* 저장 불가 무시 */ }
  }, []);

  /** 위 찾기칸 Enter — 가운데 칸이 찾은 결과로. 좁은 창이면 결과 칸을 보인다 */
  const { toList } = panes;
  const { setQ } = list;
  const search = useCallback((q: string) => {
    setQ(q);
    if (narrow && q) toList();
  }, [setQ, narrow, toList]);

  return {
    view, setView, list, narrow, yearNarrow, group, setGroup, dirty, setDirty, leave, search,
    year, setYear, yearFilters, setYearFilters, yearOpenKey, setYearOpenKey, bundle,
    ...panes,
  };
}

export type ChangeSetWorkspace = ReturnType<typeof useChangeSetWorkspace>;
