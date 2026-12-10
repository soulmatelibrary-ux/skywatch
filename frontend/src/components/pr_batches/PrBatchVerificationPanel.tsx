import { useMemo, useState } from 'react';
import { usePrVerification } from '../../hooks/usePrVerification';
import { useAuthStore } from '../../store/authStore';
import type { PrBatch, PrBatchItem, PrJudgment, PrVerification } from '../../types/prBatch';
import { PR_INPUT, PrSearchIcon } from '../issues/PrSectionBar';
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

interface Props { batch: PrBatch; onChanged: () => void; focusItemId?: number | null; }

export function PrBatchVerificationPanel({ batch, onChanged, focusItemId = null }: Props) {
  const me = useAuthStore(s => s.currentUser);
  const { working, save, saveCover, remove, uploadWorkbook, loadDetail } = usePrVerification(batch.id, onChanged);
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
  const verified = batch.items.filter(i => rowsByItem.has(i.id)).length;
  const mineDone = (id: number) => (rowsByItem.get(id) ?? []).some(v => v.user_id === me?.id);
  const mineCount = batch.items.filter(i => mineDone(i.id)).length;

  const visible = batch.items.filter(item => {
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

  return (
    <div className="space-y-3">
      <PrVerifySummary total={batch.items.length} verified={verified} reports={all.length} mine={me ? mineCount : null} myName={me?.name}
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
        <span className="text-[12px] tabular-nums text-slate-500 dark:text-slate-400">{visible.length}/{batch.items.length}건 표시</span>
      </div>

      <div className="space-y-2">
        {visible.map(item => (
          <PrVerificationItem
            key={item.id}
            item={item}
            rows={rowsByItem.get(item.id) ?? []}
            meId={me?.id}
            isAdmin={me?.role === 'admin'}
            checked={selected.includes(item.id)}
            onCheck={() => toggle(item.id)}
            onEdit={() => setEditing(item)}
            onDelete={v => void remove(v.id)}
            loadDetail={loadDetail}
            onSaveCover={saveCover}
          />
        ))}
      </div>

      {!batch.items.length && (
        <p className="py-8 text-center text-[12.5px] text-slate-500 dark:text-slate-400">"1. PR 목록" 탭에서 이번 버전에 포함된 PR을 먼저 등록해 주세요.</p>
      )}
      {batch.items.length > 0 && !visible.length && (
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
