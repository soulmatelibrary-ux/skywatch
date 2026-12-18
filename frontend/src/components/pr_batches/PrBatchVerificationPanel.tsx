import { useMemo, useState } from 'react';
import { usePrVerification } from '../../hooks/usePrVerification';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';
import { prBatchApi } from '../../services/api/prBatchApi';
import type { PrBatch, PrBatchItem, PrJudgment, PrVerification } from '../../types/prBatch';
import { PR_INPUT, PrSearchIcon } from '../issues/PrSectionBar';
import { PrCommonReportItem } from './PrCommonReportItem';
import { PrVerificationItem } from './PrVerificationItem';
import { PrVerificationSubmitDialog } from './PrVerificationSubmitDialog';
import { PrVerificationToolbar } from './PrVerificationToolbar';
import { PrVerifySummary } from './PrVerifySummary';

type Filter = 'all' | 'unverified' | 'mine_todo' | PrJudgment;
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: '전체 PR' }, { id: 'mine_todo', label: '내가 안 한 PR' }, { id: 'unverified', label: '검증 안 한 PR' },
  { id: 'PASS', label: 'PASS' }, { id: '운영검증', label: '운영검증' }, { id: 'REJECT', label: 'REJECT' },
  { id: '미판정', label: '미판정' }, { id: '보류', label: '보류' }, { id: '제외', label: '제외' },
];

const COMMON_KINDS = [{ kind: '기본기능', key: 'basic' }, { kind: '수정사항 연동', key: 'integration' }] as const;

interface Props { batch: PrBatch; onChanged: () => void; focusItemId?: number | null; }

export function PrBatchVerificationPanel({ batch, onChanged, focusItemId = null }: Props) {
  const me = useAuthStore(s => s.currentUser);
  const { working, save, saveCover, remove, uploadWorkbook, uploadCommon, loadDetail } = usePrVerification(batch.id, onChanged);
  // 개별 PR 화면에서 넘어온 PR은 패널이 처음 열릴 때 입력창을 바로 띄운다.
  const [editing, setEditing] = useState<PrBatchItem | null>(() => batch.items.find(row => row.id === focusItemId) ?? null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<number[]>([]);
  const [workerId, setWorkerId] = useState<number | null>(null);

  const rowsByItem = useMemo(() => {
    const latest = new Map<string, PrVerification>();
    for (const v of batch.verifications) {
      if (!v.report_original_name) continue;
      const key = `${v.item_id}:${v.user_id}`;
      const prev = latest.get(key);
      if (!prev || v.round_no >= prev.round_no) latest.set(key, v);
    }
    const map = new Map<number, PrVerification[]>();
    for (const v of latest.values()) map.set(v.item_id, [...(map.get(v.item_id) ?? []), v]);
    return map;
  }, [batch.verifications]);

  const all = [...rowsByItem.values()].flat();
  const lastMine = all.filter(v => v.user_id === me?.id).sort((a, b) => (b.submitted_at ?? '').localeCompare(a.submitted_at ?? ''))[0];
  const workers = [...new Map(all.map(v => [v.user_id, { id: v.user_id, name: v.user_name ?? '' }])).values()];
  // 고른 근무자의 마지막 보고서가 지워져 목록에서 사라졌으면 '전체 근무자'로 본다
  const activeWorker = workers.some(w => w.id === workerId) ? workerId : null;
  const prItems = batch.items.filter(item => item.item_kind === '개별 PR');
  const commonItems = batch.items.filter(item => item.item_kind !== '개별 PR');
  const activePrItems = prItems.filter(i => !i.exclude_from_rate);
  const excludedCount = prItems.filter(i => i.exclude_from_rate).length;
  const verified = activePrItems.filter(i => rowsByItem.has(i.id)).length;
  const mineDone = (id: number) => (rowsByItem.get(id) ?? []).some(v => v.user_id === me?.id);
  const mineCount = activePrItems.filter(i => mineDone(i.id)).length;

  const visible = prItems.filter(item => {
    const rows = rowsByItem.get(item.id) ?? [];
    const text = `${item.kac_pr_no ?? ''} ${item.lm_pr_no ?? ''} ${item.title}`.toLowerCase();
    if (!text.includes(query.trim().toLowerCase())) return false;
    if (filter === 'unverified') return rows.length === 0;
    if (filter === 'mine_todo') return !mineDone(item.id);
    return filter === 'all' || rows.some(v => v.result === filter);
  });
  const reportCount = all.filter(v => (!activeWorker || v.user_id === activeWorker) && (!selected.length || selected.includes(v.item_id))).length;

  const toggle = (id: number) => setSelected(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]));
  const allVisibleChecked = visible.length > 0 && visible.every(i => selected.includes(i.id));
  const addToast = useUIStore(s => s.addToast);

  const toggleExclude = async (item: PrBatchItem) => {
    const next = !item.exclude_from_rate;
    const reason = next ? prompt('제외 사유를 입력하세요 (선택)', '') : null;
    if (next && reason === null) return; // 취소
    try {
      await prBatchApi.updateItem(item.id, { exclude_from_rate: next, exclude_reason: next ? (reason || null) : null });
      addToast(next ? '검증 제외 처리했습니다' : '검증 제외를 해제했습니다', 'success');
      onChanged();
    } catch {
      addToast('처리에 실패했습니다', 'error');
    }
  };

  const renderItem = (item: PrBatchItem) => (
    <PrVerificationItem key={item.id} item={item} rows={rowsByItem.get(item.id) ?? []}
      meId={me?.id} isAdmin={me?.role === 'admin'} checked={selected.includes(item.id)}
      onCheck={() => toggle(item.id)} onEdit={() => setEditing(item)} onDelete={v => void remove(v.id)}
      onToggleExclude={toggleExclude}
      loadDetail={loadDetail} onSaveCover={saveCover} />
  );

  return (
    <div className="space-y-3">
      <PrVerifySummary total={activePrItems.length} verified={verified} reports={all.length} mine={me ? mineCount : null} myName={me?.name}
        excludedCount={excludedCount}
        todoActive={filter === 'mine_todo'} onToggleTodo={() => setFilter(f => (f === 'mine_todo' ? 'all' : 'mine_todo'))} />

      <PrVerificationToolbar
        batch={batch}
        working={working}
        onUpload={f => void uploadWorkbook(f)}
        workers={workers}
        workerId={activeWorker}
        onWorker={setWorkerId}
        selectedIds={selected}
        reportCount={reportCount}
      />

      <section className="space-y-2" aria-label="공통 검증보고서">
        <h3 className="text-[13px] font-bold text-slate-800 dark:text-slate-100">공통 검증보고서</h3>
        <p className="text-[12px] text-slate-600 dark:text-slate-400">기본기능·수정사항 연동은 각자 작성한 결과서 PDF를 올립니다. 올린 PDF는 아래 [PDF 받기]로 묶어 받을 때 함께 들어갑니다.</p>
        {COMMON_KINDS.map(({ kind, key }) => {
          const item = commonItems.find(row => row.item_kind === kind);
          return <PrCommonReportItem key={kind} label={kind} item={item} rows={item ? rowsByItem.get(item.id) ?? [] : []}
            meId={me?.id} isAdmin={me?.role === 'admin'} checked={!!item && selected.includes(item.id)}
            onCheck={() => item && toggle(item.id)} working={working} onUpload={f => void uploadCommon(key, f)}
            onDelete={v => void remove(v.id)} loadDetail={loadDetail} />;
        })}
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="checkbox"
          checked={allVisibleChecked}
          aria-label="보이는 PR 전체 선택"
          title="보이는 PR 전체 선택"
          className="h-3.5 w-3.5 cursor-pointer rounded border-slate-300 accent-blue-600 dark:border-slate-600"
          onChange={() => setSelected(allVisibleChecked ? selected.filter(id => !visible.some(i => i.id === id)) : [...new Set([...selected, ...visible.map(i => i.id)])])}
        />
        <select value={filter} onChange={e => setFilter(e.target.value as Filter)} aria-label="검증 상태" className={PR_INPUT}>
          {FILTERS.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
        </select>
        <div className="relative min-w-44 flex-1">
          <PrSearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="PR 번호 또는 제목 검색"
            className={`w-full pl-8 ${PR_INPUT}`}
          />
        </div>
        <span className="text-[12px] tabular-nums text-slate-500 dark:text-slate-400">{visible.length}/{prItems.length}건 표시</span>
      </div>

      <div className="space-y-2">
        {visible.map(renderItem)}
      </div>

      {!prItems.length && (
        <p className="py-8 text-center text-[12.5px] text-slate-500 dark:text-slate-400">"1. PR 목록" 탭에서 이번 버전에 포함된 PR을 먼저 등록해 주세요.</p>
      )}
      {prItems.length > 0 && !visible.length && (
        <p className="py-8 text-center text-[12.5px] text-slate-500 dark:text-slate-400">조건에 맞는 PR이 없습니다.</p>
      )}

      {editing && me && (
        <PrVerificationSubmitDialog
          item={editing}
          authorName={me.name}
          defaults={batch}
          mineId={(rowsByItem.get(editing.id) ?? []).find(v => v.user_id === me.id)?.id}
          lastMine={lastMine}
          saving={working}
          loadDetail={loadDetail}
          onSave={data => save(editing.id, data)}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
