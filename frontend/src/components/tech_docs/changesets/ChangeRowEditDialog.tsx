// 변경 줄 [고치기] (2-3·2-13 H): 후 값·후 정의·그림·파일·사유. 남이 적은 줄이면 [바뀌는 내용 확인] → 바뀐 칸만 전 → 굵은 후.
// 그림·파일은 줄 안의 칸에 새로 붙여 넣거나 끌어 놓아 바꾸고, 저장할 때 올린다(같은 칸의 이전 것은 서버가 뺀다).
// [줄 삭제]는 지워지는 줄을 보여 주고 한 번 더 묻는다. 409 는 상위(useChangeSetActions)가 새 내용을 불러온다.
import { useState } from 'react';
import type { ChangeRow, UpdateChangeRowInput } from '../../../types/changeSet';
import { SIDE_LABEL, hasKind, pickSlot, rowFile, slotKey, slotOps, type FileKind, type FileOp, type PendingSlots } from '../../../utils/rowFiles';
import { RowFileSlots } from './RowFileSlots';
import { ActionChip, KindChip } from './ChangeSetChips';
import { DefinitionDiff } from './DefinitionDiff';
import { DialogShell, DiffBox } from './ChangeSetDialogs';
import { BTN, DANGER_SM, INPUT, LABEL, MUTED, PRIMARY, STRONG, TEXTAREA } from './csStyles';

interface Props {
  row: ChangeRow;
  myId: number | null;
  onClose: () => void;
  onSave: (fields: UpdateChangeRowInput, files: FileOp[]) => Promise<boolean>;
  onDelete: () => Promise<boolean>;
}

const blank = (v: string) => (v.trim() ? v : null);
const KIND_NAME: Record<FileKind, string> = { image: '그림', file: '파일' };
const PILL = (on: boolean) => `rounded-full border px-2.5 py-0.5 text-[12px] transition disabled:opacity-60 ${on
  ? 'border-blue-300 bg-blue-50 font-bold text-blue-700 dark:border-sky-400/50 dark:bg-sky-500/15 dark:text-sky-300 v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)] v2:text-[var(--v2-accent)]'
  : 'border-slate-200/90 bg-white text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'}`;

export function ChangeRowEditDialog({ row, myId, onClose, onSave, onDelete }: Props) {
  const [aft, setAft] = useState(row.val_after ?? '');
  const [def, setDef] = useState(row.def_after ?? '');
  const [why, setWhy] = useState(row.reason ?? '');
  const [step, setStep] = useState<'edit' | 'confirm' | 'delete'>('edit');
  const [busy, setBusy] = useState(false);
  const [slots, setSlots] = useState<PendingSlots>({});
  const [kinds, setKinds] = useState<Record<FileKind, boolean>>({ image: hasKind(row.files, 'image'), file: hasKind(row.files, 'file') });
  const fileOps = slotOps(slots, row.action, kinds, row.files);
  const other = row.created_by != null && row.created_by !== myId;
  const showVal = row.action !== 'delete' && (row.val_after != null || row.val_before != null || !!row.unit);
  const showDef = row.action !== 'delete' && (!!row.def_after || !!row.def_before);

  const changes: UpdateChangeRowInput = {};
  if (showVal && blank(aft) !== row.val_after) changes.val_after = blank(aft);
  if (showDef && blank(def) !== row.def_after) changes.def_after = blank(def);
  if (blank(why) !== row.reason) changes.reason = blank(why);
  const changed = Object.keys(changes).length > 0 || fileOps.length > 0;

  /** 바꾼 내용이 있으면 Esc·막 클릭·그만두기 전에 묻는다(변경 줄 추가와 같은 문구) */
  const close = () => { if (!changed || confirm('작성 중인 내용이 있습니다. 닫으시겠습니까?')) onClose(); };
  const act = async (fn: () => Promise<boolean>) => { setBusy(true); const ok = await fn(); setBusy(false); if (ok) onClose(); else setStep('edit'); };
  const save = () => act(() => onSave({ ...changes, expected_updated_at: row.updated_at }, fileOps));
  const fileLines = fileOps.map(op => {
    if ('removeId' in op) { const f = row.files.find(x => x.id === op.removeId); return f ? `${SIDE_LABEL[f.side]} ${KIND_NAME[f.file_kind]} 뺌: ${f.original_name}` : ''; }
    return `${SIDE_LABEL[op.side]} ${KIND_NAME[op.kind]} ${rowFile(row.files, op.kind, op.side) ? '바꿈' : '넣음'}: ${op.file.name}`;
  });
  const head = (
    <p className={`mb-2.5 flex flex-wrap items-center gap-1.5 text-[13px] ${MUTED}`}>
      <ActionChip action={row.action} /><KindChip text={row.target_kind} /><b className={STRONG}>{row.target_name}</b>
      {row.system && <span>· {row.system}</span>}<span>· 적은 사람 {row.created_by_name ?? '알 수 없음'}{other ? ' (다른 근무자)' : ''}</span>
    </p>
  );

  if (step === 'delete') {
    return (
      <DialogShell title="변경 줄을 지웁니다" onClose={close}
        footer={<><button type="button" onClick={() => setStep('edit')} className={BTN}>그만두기</button>
          <button type="button" disabled={busy} onClick={() => void act(onDelete)} className="inline-flex h-[32px] items-center rounded-lg bg-red-600 px-3.5 text-[12.5px] font-semibold text-white hover:bg-red-700 disabled:opacity-50">줄 삭제</button></>}>
        {head}
        <DiffBox>이 줄이 건과 항목 이력에서 빠집니다.{other && <> {row.created_by_name} 님이 적은 줄입니다.</>}</DiffBox>
      </DialogShell>
    );
  }
  if (step === 'confirm') {
    return (
      <DialogShell title={`${row.created_by_name ?? '다른 근무자'} 님이 적은 줄을 고칩니다`} onClose={close}
        footer={<><button type="button" onClick={() => setStep('edit')} className={BTN}>그만두기</button>
          <button type="button" disabled={busy} onClick={() => void save()} className={PRIMARY}>고친 내용 저장</button></>}>
        <p className="mb-2">아래처럼 바뀝니다. 항목 이력에도 바로 반영됩니다.</p>
        {head}
        <DiffBox>
          {'val_after' in changes && <div>후 값: {row.val_after ?? '(없음)'} → <b className={STRONG}>{changes.val_after ?? '(없음)'}</b> {row.unit ?? ''}</div>}
          {'def_after' in changes && <div className="mt-1.5">후 정의:<DefinitionDiff before={row.def_after} after={changes.def_after ?? null} /></div>}
          {fileLines.map(t => <div key={t}>{t}</div>)}
          {'reason' in changes && <div>사유: {row.reason ?? '(없음)'} → <b className={STRONG}>{changes.reason ?? '(없음)'}</b></div>}
        </DiffBox>
      </DialogShell>
    );
  }
  return (
    <DialogShell title="변경 줄 고치기" wide={kinds.image || kinds.file} onClose={close}
      footer={<>
        <button type="button" onClick={() => setStep('delete')} className={`${DANGER_SM} mr-auto`}>줄 삭제</button>
        <button type="button" onClick={close} className={BTN}>그만두기</button>
        <button type="button" disabled={!changed || busy} onClick={() => (other ? setStep('confirm') : void save())} className={PRIMARY}>
          {other ? '바뀌는 내용 확인' : '고친 내용 저장'}
        </button>
      </>}>
      {head}
      <div className="grid max-w-[680px] grid-cols-[80px_1fr] items-center gap-x-3 gap-y-2">
        {showVal && <><label htmlFor="cre-aft" className={LABEL}>후 값</label>
          <span className="flex items-center gap-2"><input id="cre-aft" value={aft} onChange={e => setAft(e.target.value)} className={`${INPUT} w-[140px] font-bold`} /><span className={MUTED}>{row.unit ?? ''}</span></span></>}
        {showDef && <><label htmlFor="cre-def" className={`${LABEL} self-start pt-1`}>후 정의</label>
          <textarea id="cre-def" value={def} onChange={e => setDef(e.target.value)} className={`${TEXTAREA} min-h-[90px]`} /></>}
        <div className="col-span-2">
          <span className={`flex flex-wrap items-center gap-1.5 text-[12.5px] ${MUTED}`}>
            <span className={`${LABEL} inline-block w-[86px]`}>그림·파일</span>
            {(['image', 'file'] as FileKind[]).map(k => (
              <button key={k} type="button" aria-pressed={kinds[k]} disabled={hasKind(row.files, k)} onClick={() => setKinds(v => ({ ...v, [k]: !v[k] }))} className={PILL(kinds[k])}>{KIND_NAME[k]}</button>
            ))}
            줄 안의 그림·파일 칸에 새로 붙여 넣거나 끌어 놓아 바꿉니다.
          </span>
          <RowFileSlots action={row.action} kinds={kinds} slots={slots} existing={row.files}
            onPick={(kind, side, file) => setSlots(v => pickSlot(v, slotKey(kind, side), file))} />
        </div>
        <label htmlFor="cre-why" className={LABEL}>사유</label>
        <input id="cre-why" value={why} onChange={e => setWhy(e.target.value)} className={`${INPUT} w-full`} />
      </div>
    </DialogShell>
  );
}
