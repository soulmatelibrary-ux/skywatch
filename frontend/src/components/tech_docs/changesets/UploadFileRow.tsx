// ② 올리기 표 한 줄 (작업 024 2-2): 번호 · 파일 이름 · 문서 종류 칩 + 찾은 값(글자) · 못 찾은 칸만 노란 "＋" · [×].
// 값을 누르면 그 자리에서 고친다. 찾은 곳은 값에 마우스를 올리면(title).
// 작업 035: 심의 결과 문서면 "심의 결과"(의결 결과 문장에서 짐작, 고를 수 있음) — 건의 심의 결과가 비어 있을 때만 채운다.
import { useRef, useState } from 'react';
import type { UploadKind } from '../../../types/deploySet';
import { isDeployKind, type UploadRow } from '../../../hooks/useCommitteeUpload';
import { REVIEW_RESULTS } from '../../../constants/changeTargets';
import { noLabel } from '../../../utils/committeeNo';
import { md } from '../../../utils/deployStatus';
import { INPUT_SM, MUTED, STRONG, TEXT } from './csStyles';

const KINDS: [UploadKind, string][] = [['request', '심의 요청'], ['result', '심의 결과'], ['plan', '적용 계획'], ['applied', '적용 결과'], ['confirm', '2주 확인']];
const SEL = 'h-[22px] rounded border border-slate-500 bg-transparent px-1 text-[12px] font-bold text-slate-700 dark:border-slate-400 dark:bg-slate-900 dark:text-slate-200 v2:border-[var(--v2-muted)] v2:text-[var(--v2-text)]';
const PLUS ='inline-flex h-[26px] items-center rounded-lg border border-dashed border-amber-600 bg-amber-100 px-2.5 text-[12.5px] font-bold text-amber-700 dark:border-amber-400 dark:bg-amber-500/15 dark:text-amber-300 v2:rounded-md';

interface ValueProps { label: string; value: string; shown?: string; hint?: string; type?: 'text' | 'date'; onChange: (v: string) => void }

function InlineValue({ label, value, shown, hint, type = 'text', onChange }: ValueProps) {
  const [edit, setEdit] = useState(false);
  const cancelled = useRef(false);   // Esc 로 닫으면 blur 저장을 건너뛴다(리뷰 F11)
  if (edit) {
    return (
      <span className="inline-flex items-center gap-1">
        <span className={`text-[12.5px] ${MUTED}`}>{label}</span>
        <input autoFocus type={type} aria-label={label} defaultValue={value} className={`${INPUT_SM} ${type === 'date' ? '' : 'w-[200px]'}`}
          onBlur={e => { if (!cancelled.current) onChange(e.target.value.trim()); cancelled.current = false; setEdit(false); }}
          onKeyDown={e => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            if (e.key === 'Escape') { e.preventDefault(); cancelled.current = true; (e.target as HTMLInputElement).blur(); }
          }} />
      </span>
    );
  }
  if (!value) return <button type="button" onClick={() => setEdit(true)} className={PLUS}>＋ {label}</button>;
  return (
    <button type="button" onClick={() => setEdit(true)} title={hint ? `${hint} · 누르면 고치기` : '누르면 고치기'} className="text-left text-[13px] hover:underline">
      <span className={MUTED}>{label}</span> <b className={`font-bold tabular-nums ${STRONG}`}>{shown ?? value}</b>
    </button>
  );
}

interface Props {
  row: UploadRow;
  index: number;
  /** 같은 번호 건이 이미 있거나 앞 줄과 번호가 같으면 "붙임 제N호" */
  attachTo: string | null;
  onPatch: (p: Partial<UploadRow>) => void;
  onRemove: () => void;
  /** 올리는 중 — 빼기·고치기 막음(리뷰 F5) */
  busy?: boolean;
  /** 심의 건에 붙이는 올리기 — 배포 문서 종류는 고를 수 없음(리뷰 F8) */
  committeeOnly?: boolean;
}

export function UploadFileRow({ row, index, attachTo, onPatch, onRemove, busy, committeeOnly }: Props) {
  const deploy = isDeployKind(row.kind);
  const needNo = !deploy && row.state === 'ready' && !row.doc_no;
  const found = row.read?.found ?? {};
  let vals;
  if (row.state === 'reading') vals = <span className={`text-[12.5px] ${MUTED}`}>읽는 중…</span>;
  else if (row.state === 'bad') vals = <span className="text-[12.5px] font-semibold text-red-700 dark:text-red-300">{row.error ?? '올릴 수 없는 형식'}</span>;
  else {
    vals = <>
      <select aria-label={`${index + 1}번 문서 종류`} value={row.kind} disabled={busy} onChange={e => onPatch({ kind: e.target.value as UploadKind })}
        className={SEL}>
        {KINDS.filter(([k]) => !committeeOnly || !isDeployKind(k)).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
      </select>
      {!deploy && (attachTo
        ? <InlineValue label="붙임" value={row.doc_no} shown={attachTo} hint={found.doc_no} onChange={v => onPatch({ doc_no: v })} />
        : <>
          <InlineValue label="번호" value={row.doc_no} shown={noLabel(row.doc_no)} hint={found.doc_no} onChange={v => onPatch({ doc_no: v })} />
          <InlineValue label="제목" value={row.title} hint={found.title} onChange={v => onPatch({ title: v })} />
          <InlineValue label="심의일" type="date" value={row.meeting_date} shown={md(row.meeting_date)} hint={found.meeting_date} onChange={v => onPatch({ meeting_date: v })} />
        </>)}
      {row.kind === 'result' && (
        <label className="inline-flex items-center gap-1 text-[13px]" title={found.review_result ? `${found.review_result}에서 읽음 · 바꿀 수 있음` : '문서에서 찾지 못함 · 골라 넣을 수 있음'}>
          <span className={MUTED}>심의 결과</span>
          <select aria-label={`${index + 1}번 심의 결과`} value={row.review_result} disabled={busy} onChange={e => onPatch({ review_result: e.target.value })} className={SEL}>
            <option value="">—</option>
            {REVIEW_RESULTS.map(v => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
      )}
      {row.read?.existing_doc && <span className={`text-[12px] ${MUTED}`} title={row.read.existing_doc.title ?? ''}>이미 있는 문서 연결</span>}
      {row.state === 'saving' && <span className={`text-[12.5px] ${MUTED}`}>올리는 중…</span>}
      {row.state === 'failed' && <span className="text-[12.5px] font-semibold text-red-700 dark:text-red-300">올리지 못했습니다{row.error ? ` — ${row.error}` : ''}</span>}
    </>;
  }
  return (
    <div className={`grid grid-cols-[24px_minmax(200px,1.2fr)_minmax(300px,2fr)_28px] items-center gap-2.5 rounded-xl border bg-white px-3 py-[9px] dark:bg-slate-900 v2:rounded-md v2:bg-[var(--v2-panel)] @max-[900px]:grid-cols-[24px_minmax(0,1fr)_28px] ${needNo
      ? 'border-amber-600 shadow-[inset_3px_0_0_var(--color-amber-600)] dark:border-amber-400 dark:shadow-[inset_3px_0_0_var(--color-amber-400)]'
      : 'border-slate-200/90 dark:border-slate-700/85 v2:border-[var(--v2-line)]'}`}>
      <span className={`text-center text-[12px] font-bold tabular-nums ${MUTED}`}>{index + 1}</span>
      <span title={row.file.name} className={`min-w-0 truncate text-[13px] font-semibold ${TEXT}`}>{row.file.name}</span>
      <span className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 @max-[900px]:col-start-2">{vals}</span>
      <button type="button" onClick={onRemove} aria-label={`${index + 1}번 파일 빼기`} disabled={busy}
        className={`text-[17px] leading-none hover:text-red-700 dark:hover:text-red-300 @max-[900px]:col-start-3 @max-[900px]:row-start-1 ${MUTED}`}>×</button>
    </div>
  );
}
