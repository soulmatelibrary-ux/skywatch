// 기존 건에 변경 줄 추가 (2-3 [변경 줄 추가]): 입력 카드 여러 장 → 저장 전 요약 "변경 줄 N줄 (…), 새 대상 n개"
import { useState } from 'react';
import type { ChangeRowInput } from '../../../types/changeSet';
import { useDraftRows } from '../../../hooks/useDraftRows';
import { draftFileOps, draftSummary, draftToInput, hasDraftFiles, isFilled } from '../../../utils/changeRowDraft';
import type { FileOp } from '../../../utils/rowFiles';
import { ChangeRowEditorCard } from './ChangeRowEditorCard';
import { DialogShell } from './ChangeSetDialogs';
import { BTN, BTN_SM, MUTED, PRIMARY } from './csStyles';

interface Props {
  onClose: () => void;
  /** files[i] = i번째 줄을 저장한 뒤 올릴 그림·파일 */
  onSave: (rows: ChangeRowInput[], files: FileOp[][]) => Promise<boolean>;
}

export function ChangeRowAddDialog({ onClose, onSave }: Props) {
  const { drafts, add, remove, update } = useDraftRows(1);
  const [busy, setBusy] = useState(false);
  const filled = drafts.filter(isFilled);
  const dirty = drafts.some(d => isFilled(d) || d.val_after || d.def_after || d.reason || hasDraftFiles(d));

  const close = () => { if (!dirty || confirm('작성 중인 내용이 있습니다. 닫으시겠습니까?')) onClose(); };
  const save = async () => {
    setBusy(true);
    const ok = await onSave(filled.map(draftToInput), filled.map(draftFileOps));
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <DialogShell title="변경 줄 추가" wide onClose={close}
      footer={<>
        <span className={`mr-auto text-[12.5px] ${MUTED}`}>
          저장하면: {draftSummary(drafts)}
          {filled.length > 0 && <><br />대상 이름은 앞뒤 공백을 지우고 영문을 대문자로 저장합니다.</>}
        </span>
        <button type="button" onClick={close} className={BTN}>그만두기</button>
        <button type="button" onClick={() => void save()} disabled={!filled.length || busy} className={PRIMARY}>
          {busy ? '저장 중…' : `${filled.length || ''}줄 저장`}
        </button>
      </>}>
      <div className="@container pb-1">
        <p className={`mb-2 text-[12.5px] ${MUTED}`}>이력으로 남길 대상(항로·지점·절차·파라미터 등)만, 바꾼 것 하나에 한 줄. 대상 이름 칸에서 이전에 적은 대상을 고르면 전 내용이 채워집니다.</p>
        {drafts.map((d, i) => <ChangeRowEditorCard key={d.key} draft={d} index={i} onChange={update} onRemove={remove} />)}
        <button type="button" onClick={add} className={BTN_SM}>변경 줄 추가</button>
      </div>
    </DialogShell>
  );
}
