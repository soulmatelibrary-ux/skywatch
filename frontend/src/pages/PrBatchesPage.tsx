import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PR_MODAL_BACKDROP, PR_MODAL_PANEL, PR_PRIMARY, PrSectionBar } from '../components/issues/PrSectionBar';
import { PrBatchCard } from '../components/pr_batches/PrBatchCard';
import { PrBatchDetailPanel } from '../components/pr_batches/PrBatchDetailPanel';
import { PrBatchForm } from '../components/pr_batches/PrBatchForm';
import { PrBatchListHeader } from '../components/pr_batches/PrBatchListHeader';
import { PrBatchPagination } from '../components/pr_batches/PrBatchPagination';
import { usePrBatchDetail } from '../hooks/usePrBatchDetail';
import { usePrBatchList } from '../hooks/usePrBatchList';
import { prBatchApi } from '../services/api/prBatchApi';

export function PrBatchesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const issueId = Number(searchParams.get('issueId')) || null;
  const kacPrNo = searchParams.get('kacPrNo') || '';
  const lmPrNo = searchParams.get('lmPrNo') || '';
  const autoOpened = useRef<number | null>(null);
  const batchId = Number(searchParams.get('batchId')) || null;
  const autoOpenedBatch = useRef<number | null>(null);
  const list = usePrBatchList();
  const detail = usePrBatchDetail();
  const { batch: selectedBatch, load: loadDetail, reload: reloadDetail, clear: clearDetail } = detail;
  const [showForm, setShowForm] = useState(false);
  const [focusItemId, setFocusItemId] = useState<number | null>(null);

  useEffect(() => {
    if (!issueId || autoOpened.current === issueId) return;
    autoOpened.current = issueId;
    void (async () => {
      try {
        const found = (await prBatchApi.lookup({
          issue_id: issueId, kac_pr_no: kacPrNo || undefined, lm_pr_no: lmPrNo || undefined,
        })).data.data;
        if (found) {
          setFocusItemId(found.item_id);
          loadDetail(found.batch_id);
          return;
        }
      } catch { /* 연결된 버전이 없으면 URL 조건을 정리한다. */ }
      setSearchParams({}, { replace: true });
    })();
  }, [issueId, kacPrNo, lmPrNo, loadDetail, setSearchParams]);

  useEffect(() => {
    if (!batchId || selectedBatch?.id === batchId || autoOpenedBatch.current === batchId) return;
    autoOpenedBatch.current = batchId;
    loadDetail(batchId);
  }, [batchId, selectedBatch?.id, loadDetail]);

  const handleSelect = (id: number) => {
    setFocusItemId(null); // 개별 PR에서 넘어온 포커스는 처음 연 배치에만 적용
    if (selectedBatch?.id === id) { clearDetail(); return; }
    loadDetail(id);
  };

  const handleChanged = () => {
    list.refresh();
    if (selectedBatch?.id) reloadDetail();
  };

  const handleDeleted = () => {
    setFocusItemId(null);
    clearDetail();
    list.refresh();
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#F3F6F9] dark:bg-[#0B1524] v2:bg-[var(--v2-bg)]">
      <PrSectionBar active="batches" />

      <div className="flex min-h-0 flex-1">
        {/* 좌측: 목록 */}
        <div className={`flex shrink-0 flex-col border-r border-slate-200/90 bg-white dark:border-slate-700/85 dark:bg-slate-900 v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] ${
          selectedBatch ? 'w-80 xl:w-96' : 'flex-1'
        }`}>
          <PrBatchListHeader
            total={list.total} query={list.query} year={list.year}
            onQueryChange={list.filterQuery} onYearChange={list.filterYear}
            onCreate={() => setShowForm(true)}
          />

          <div className="flex-1 overflow-y-auto p-3">
            {list.isLoading && (
              <div className="flex items-center justify-center gap-2 py-10 text-[13px] text-slate-500 dark:text-slate-400">
                <svg className="h-4 w-4 animate-spin text-blue-600 dark:text-sky-400" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                불러오는 중…
              </div>
            )}
            {!list.isLoading && list.items.length === 0 && !list.query && (
              <div className="py-12 text-center">
                <p className="text-[14px] font-semibold text-slate-800 dark:text-slate-100">아직 만든 버전이 없습니다</p>
                <p className="mt-1 text-[12.5px] text-slate-500 dark:text-slate-400">버전을 만들고 검증할 PR 목록을 올리면 시작할 수 있습니다.</p>
                <button type="button" onClick={() => setShowForm(true)} className={`mt-3.5 ${PR_PRIMARY}`}>
                  + 신규 버전 만들기
                </button>
              </div>
            )}
            {!list.isLoading && list.items.length === 0 && !!list.query && (
              <div className="py-10 text-center text-[13px] text-slate-500 dark:text-slate-400">검색어와 맞는 버전이 없습니다.</div>
            )}
            {list.items.length > 0 && (
              <div className={selectedBatch ? 'space-y-2' : 'mx-auto grid max-w-[1600px] gap-2.5 sm:grid-cols-2 xl:grid-cols-3'}>
                {list.items.map(batch => (
                  <PrBatchCard
                    key={batch.id}
                    batch={batch}
                    selected={selectedBatch?.id === batch.id}
                    onClick={() => handleSelect(batch.id)}
                  />
                ))}
              </div>
            )}
            <PrBatchPagination total={list.total} limit={list.limit} skip={list.skip} onChange={list.setSkip} />
          </div>
        </div>

        {/* 우측: 상세 패널 */}
        {selectedBatch && (
          <div className="@container min-w-0 flex-1 overflow-hidden">
            <PrBatchDetailPanel
              key={selectedBatch.id}
              batch={selectedBatch}
              focusItemId={focusItemId}
              onChanged={handleChanged}
              onDeleted={handleDeleted}
            />
          </div>
        )}
      </div>

      {/* 신규 버전 폼 모달 */}
      {showForm && (
        // 배경을 눌러도 닫지 않는다: 입력창에서 글을 끌어 선택하다 밖에서 놓았을 때 작성 중인 내용이 사라지지 않게
        <div className={PR_MODAL_BACKDROP}>
          <div className={`${PR_MODAL_PANEL} max-h-[92vh] w-full max-w-xl`}>
            <PrBatchForm
              onSaved={createdId => { setShowForm(false); list.refresh(); if (createdId) { setFocusItemId(null); loadDetail(createdId); } }}
              onCancel={() => setShowForm(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
