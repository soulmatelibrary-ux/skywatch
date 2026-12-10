// 변경 줄 입력 카드 (2-13 H): [대상 종류][+ 추가|~ 변경|− 삭제][대상 이름][시스템] ×, 형식 알약(값/정의/그림/파일),
// 동작에 따라 전/후 칸을 끈다("없음(추가)"/"없음(삭제)"). 그림·파일은 고르기만 하고 줄을 저장한 뒤 올린다.
import { useCallback } from 'react';
import type { RowAction } from '../../../types/changeSet';
import { ACTION_KEYS, ACTIONS, SYSTEMS, TARGET_KINDS, defaultFormats } from '../../../constants/changeTargets';
import { applySuggestion, type DraftRow } from '../../../utils/changeRowDraft';
import { pickSlot, slotKey } from '../../../utils/rowFiles';
import { RowFileSlots } from './RowFileSlots';
import { TargetAutocomplete } from './TargetAutocomplete';
import { BOX, INPUT, MUTED, SEG_WRAP, TEXTAREA, segBtn } from './csStyles';

interface Props {
  draft: DraftRow;
  index: number;
  onChange: (key: string, patch: Partial<DraftRow> | ((d: DraftRow) => DraftRow)) => void;
  onRemove: (key: string) => void;
}

const PILL = (on: boolean) => `rounded-full border px-2.5 py-0.5 text-[12px] transition ${on
  ? 'border-blue-300 bg-blue-50 font-bold text-blue-700 dark:border-sky-400/50 dark:bg-sky-500/15 dark:text-sky-300 v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]'
  : 'border-slate-200/90 bg-white text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'}`;

export function ChangeRowEditorCard({ draft: d, index, onChange, onRemove }: Props) {
  const set = (patch: Partial<DraftRow>) => onChange(d.key, patch);
  const onNewChange = useCallback((isNew: boolean) => onChange(d.key, x => (x.isNew === isNew ? x : { ...x, isNew })), [onChange, d.key]);
  const showBef = d.action !== 'add';
  const showAft = d.action !== 'delete';
  const listId = `tk-${d.key}`;

  return (
    <div className={`mb-2 px-3 py-2.5 ${BOX}`} role="group" aria-label={`${index + 1}번째 변경 줄`}>
      <div className="flex flex-wrap items-center gap-2">
        <input list={listId} value={d.target_kind} placeholder="대상 종류" aria-label="대상 종류" className={`${INPUT} w-[130px]`}
          onChange={e => set({ target_kind: e.target.value, ...(d.target_name || d.val_after || d.def_after ? {} : { fmt: defaultFormats(e.target.value) }) })} />
        <datalist id={listId}>{TARGET_KINDS.map(k => <option key={k} value={k} />)}</datalist>
        <span role="group" aria-label="동작" className={SEG_WRAP}>
          {ACTION_KEYS.map((a: RowAction) => (
            <button key={a} type="button" aria-pressed={d.action === a} onClick={() => set({ action: a, hint: '' })} className={segBtn(d.action === a)}>
              {ACTIONS[a].sign} {ACTIONS[a].label}
            </button>
          ))}
        </span>
        <TargetAutocomplete kind={d.target_kind} value={d.target_name} onNewChange={onNewChange}
          onChange={name => set({ target_name: name, hint: '' })} onPick={s => onChange(d.key, x => applySuggestion(x, s))} />
        {d.system && <select value={d.system} onChange={e => set({ system: e.target.value })} aria-label="대상 시스템" className={`${INPUT.replace('px-2.5 ', 'px-1.5 ')} w-[84px]`}>
          <option value="">시스템</option>
          {(SYSTEMS.includes(d.system) ? SYSTEMS : [...SYSTEMS, d.system]).map(s => <option key={s}>{s}</option>)}
        </select>}
        <button type="button" onClick={() => onRemove(d.key)} aria-label={`${index + 1}번째 줄 빼기`}
          className={`px-1 text-[18px] leading-none hover:text-red-700 dark:hover:text-red-300 ${MUTED}`}>×</button>
      </div>
      {d.target_name.trim() && d.isNew && (
        <span className={`mt-1.5 block text-[11.5px] ${MUTED}`}>
          <span className="mr-1 inline-flex h-[18px] items-center rounded bg-emerald-100 px-1.5 text-[11.5px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">새 대상</span>
          적던 대상에 없습니다. 이대로 쓰면 새 대상으로 저장됩니다.
        </span>
      )}
      {d.hint && !d.isNew && <span className={`mt-1.5 block text-[11.5px] ${MUTED}`}>{d.hint}</span>}
      <div role="group" aria-label="내용 형식" className={`mt-2 flex flex-wrap items-center gap-1.5 text-[12.5px] ${MUTED}`}>
        내용
        <button type="button" aria-pressed={d.fmt.val} onClick={() => set({ fmt: { ...d.fmt, val: !d.fmt.val } })} className={PILL(d.fmt.val)}>값</button>
        <button type="button" aria-pressed={d.fmt.def} onClick={() => set({ fmt: { ...d.fmt, def: !d.fmt.def } })} className={PILL(d.fmt.def)}>정의</button>
        <button type="button" aria-pressed={d.fmt.img} onClick={() => set({ fmt: { ...d.fmt, img: !d.fmt.img } })} className={PILL(d.fmt.img)}>그림</button>
        <button type="button" aria-pressed={d.fmt.file} onClick={() => set({ fmt: { ...d.fmt, file: !d.fmt.file } })} className={PILL(d.fmt.file)}>파일</button>
        <span>여러 개 함께 써도 됩니다</span>
      </div>
      {d.fmt.val && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <input value={showBef ? d.val_before : ''} disabled={!showBef} onChange={e => set({ val_before: e.target.value })} placeholder={showBef ? '전 값' : '없음(추가)'} aria-label="전 값" className={`${INPUT} w-[110px]`} />
          <span className={MUTED}>→</span>
          <input value={showAft ? d.val_after : ''} disabled={!showAft} onChange={e => set({ val_after: e.target.value })} placeholder={showAft ? '후 값' : '없음(삭제)'} aria-label="후 값" className={`${INPUT} w-[110px] font-bold`} />
          <input value={d.unit} onChange={e => set({ unit: e.target.value })} placeholder="단위" aria-label="단위" className={`${INPUT} w-[70px]`} />
        </div>
      )}
      {d.fmt.def && (
        <div className={`mt-2.5 grid items-start gap-2 ${showBef && showAft ? 'grid-cols-[minmax(0,1fr)_18px_minmax(0,1fr)] @max-[600px]:grid-cols-1' : 'grid-cols-1'}`}>
          {showBef && <textarea value={d.def_before} onChange={e => set({ def_before: e.target.value })} placeholder="전 정의 (예: AMVEX – KOBIN – SURLA)" aria-label="전 정의" className={TEXTAREA} />}
          {showBef && showAft && <span className={`pt-5 text-center ${MUTED} @max-[600px]:hidden`}>→</span>}
          {showAft && <textarea value={d.def_after} onChange={e => set({ def_after: e.target.value })} placeholder="후 정의 (지점 순서·좌표·구간 등, 줄마다 하나)" aria-label="후 정의" className={TEXTAREA} />}
        </div>
      )}
      <RowFileSlots action={d.action} kinds={{ image: d.fmt.img, file: d.fmt.file }} slots={d.slots}
        onPick={(kind, side, file) => onChange(d.key, x => ({ ...x, slots: pickSlot(x.slots, slotKey(kind, side), file) }))} />
      <input value={d.reason} onChange={e => set({ reason: e.target.value })} placeholder="사유" aria-label="사유" className={`${INPUT} mt-2.5 w-full`} />
    </div>
  );
}
