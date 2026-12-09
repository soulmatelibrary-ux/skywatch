// 엑셀에서 붙여넣기 (2-13 C·2-14 D, 필수): 표를 붙여 넣으면 바로 미리보기 표(# / 종류 / 동작 / 맞춘 이름 / 전→후 / 확인)와
// 요약 "N줄을 넣습니다. 확인할 줄 n줄, 건너뛰는 줄 n줄." [N줄 넣기]. 확인 칸은 색 + 글자("인식/확인/건너뜀") + 이유 문구.
// 건 상세는 여러 줄 추가 API, 새 건은 입력 카드로 넣는다(onInsert). 그림·파일은 넣은 뒤 줄에서.
import { useMemo, useState } from 'react';
import type { ChangeRowInput } from '../../../types/changeSet';
import { parseChangeRowsTsv, pastedToInput, type PasteStatus, type PastedRow } from '../../../utils/parseChangeRowsTsv';
import { ActionChip } from './ChangeSetChips';
import { DialogShell } from './ChangeSetDialogs';
import { BTN, MUTED, PRIMARY, STRONG, TEXTAREA } from './csStyles';

interface Props {
  onClose: () => void;
  /** 넣기 성공이면 true (대화상자를 닫는다) */
  onInsert: (rows: ChangeRowInput[]) => Promise<boolean> | boolean;
}

const STATUS: Record<PasteStatus, { label: string; cls: string }> = {
  ok: { label: '인식', cls: 'text-green-700 dark:text-green-300' },
  warn: { label: '확인', cls: 'text-amber-700 dark:text-amber-300' },
  skip: { label: '건너뜀', cls: 'text-red-700 dark:text-red-300' },
};
const TH = `sticky top-0 border-b border-slate-200 bg-slate-50 px-1.5 py-1 text-left font-semibold dark:border-slate-700 dark:bg-slate-800 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] ${MUTED}`;
const TD = 'border-b border-slate-100 px-1.5 py-1 align-top dark:border-slate-700/60 v2:border-[var(--v2-line-soft)]';
const firstLine = (v: string) => v.split('\n')[0].slice(0, 40);

function Values({ r }: { r: PastedRow }) {
  return (
    <span className="tabular-nums [overflow-wrap:anywhere]">
      {firstLine(r.before) || <span className={MUTED}>없음</span>} → <b className={STRONG}>{firstLine(r.after) || '없음'}</b> {r.unit}
      {r.fmt === 'def' && (r.before || r.after) && <small className={`ml-1 ${MUTED}`}>(정의)</small>}
    </span>
  );
}

export function ExcelPasteDialog({ onClose, onInsert }: Props) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const rows = useMemo(() => parseChangeRowsTsv(text), [text]);
  const usable = rows.filter(r => r.status !== 'skip');
  const warns = rows.filter(r => r.status === 'warn').length;
  const skips = rows.length - usable.length;

  /** 붙여 넣은 글이 있으면 Esc·막 클릭·그만두기 전에 묻는다(변경 줄 추가와 같은 문구) */
  const close = () => { if (!text.trim() || confirm('작성 중인 내용이 있습니다. 닫으시겠습니까?')) onClose(); };
  const insert = async () => {
    setBusy(true);
    const ok = await onInsert(usable.map(pastedToInput));
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <DialogShell title="엑셀에서 붙여넣기" wide onClose={close}
      footer={<>
        <button type="button" onClick={close} className={BTN}>그만두기</button>
        <button type="button" disabled={!usable.length || busy} onClick={() => void insert()} className={PRIMARY}>
          {busy ? '넣는 중…' : `${usable.length || ''}줄 넣기`}
        </button>
      </>}>
      <p className="mb-2">
        엑셀에서 표를 복사(Ctrl+C)해 아래 칸에 붙여 넣으세요(Ctrl+V). 열 순서: <b className={STRONG}>대상 종류 · 동작 · 대상 이름 · 시스템 · 전 · 후 · 단위 · 사유</b>. 첫 줄이 머리글이면 건너뜁니다.
      </p>
      <textarea autoFocus value={text} onChange={e => setText(e.target.value)} placeholder="여기에 붙여 넣기" aria-label="엑셀 표 붙여넣기"
        className={`${TEXTAREA} min-h-[90px] whitespace-pre`} wrap="off" />
      {!rows.length ? (
        <p className={`mt-2 text-[12.5px] ${MUTED}`}>붙여 넣으면 여기에 미리보기가 나옵니다.</p>
      ) : (
        <>
          <p className="mb-1.5 mt-2 text-[13px]" aria-live="polite">
            <b className={STRONG}>{usable.length}줄</b>을 넣습니다. 확인할 줄 {warns}줄, 건너뛰는 줄 {skips}줄.
          </p>
          <div className="max-h-[260px] overflow-auto rounded-lg border border-slate-200 dark:border-slate-700 v2:rounded-md v2:border-[var(--v2-line)]">
            <table className="w-full border-collapse text-[12.5px]">
              <thead><tr><th className={TH}>#</th><th className={TH}>대상 종류</th><th className={TH}>동작</th><th className={TH}>대상 이름</th><th className={TH}>전 → 후</th><th className={TH}>확인</th></tr></thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.n}>
                    <td className={`${TD} tabular-nums ${MUTED}`}>{r.n}</td>
                    <td className={`${TD} whitespace-nowrap`}>{r.kind.length > 20 ? `${r.kind.slice(0, 20)}…` : r.kind}</td>
                    <td className={TD}>{r.status === 'skip' ? r.actionText : <ActionChip action={r.action} />}</td>
                    <td className={`${TD} max-w-[220px] font-semibold [overflow-wrap:anywhere]`}>{r.name || <span className={MUTED}>(없음)</span>}</td>
                    <td className={`${TD} max-w-[280px]`}><Values r={r} /></td>
                    <td className={`${TD} min-w-[200px]`}>
                      <b className={`whitespace-nowrap ${STATUS[r.status].cls}`}>{STATUS[r.status].label}</b>
                      {r.notes.map(n => <span key={n} className={`block text-[12px] ${MUTED}`}>{n}</span>)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </DialogShell>
  );
}
