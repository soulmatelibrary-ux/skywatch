// 건 상세 [고치기](접수) · [버전 고치기](결과배포) 대화상자. 저장은 updated_at 으로 충돌 검사(409 → 새 내용 불러옴).
import { useState } from 'react';
import type { ChangeSetDetail, ChangeSetSuggestions, UpdateChangeSetInput } from '../../../types/changeSet';
import { detailToDraft, intakeFields, releaseFields, type SetDraft } from '../../../utils/changeSetDraft';
import { DialogShell } from './ChangeSetDialogs';
import { IntakeFields } from './IntakeFields';
import { ReleaseFields } from './ReleaseFields';
import { BTN, PRIMARY } from './csStyles';

interface Props {
  mode: 'intake' | 'release';
  detail: ChangeSetDetail;
  suggestions: ChangeSetSuggestions;
  onClose: () => void;
  onSave: (fields: UpdateChangeSetInput) => Promise<boolean>;
}

export function ChangeSetFieldsDialog({ mode, detail, suggestions, onClose, onSave }: Props) {
  const [initial] = useState<SetDraft>(() => detailToDraft(detail));
  const [draft, setDraft] = useState<SetDraft>(initial);
  const [busy, setBusy] = useState(false);
  const change = (patch: Partial<SetDraft>) => setDraft(d => ({ ...d, ...patch }));
  const canSave = mode === 'release' || !!draft.title.trim();

  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  /** 바꾼 내용이 있으면 Esc·막 클릭·그만두기 전에 묻는다(변경 줄 추가와 같은 문구) */
  const close = () => { if (!dirty || confirm('작성 중인 내용이 있습니다. 닫으시겠습니까?')) onClose(); };
  const save = async () => {
    setBusy(true);
    const ok = await onSave(mode === 'intake' ? intakeFields(draft) : releaseFields(draft));
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <DialogShell title={mode === 'intake' ? '접수 고치기' : '결과배포 고치기'} wide={mode === 'intake'} onClose={close}
      footer={<>
        <button type="button" onClick={close} className={BTN}>그만두기</button>
        <button type="button" onClick={() => void save()} disabled={!canSave || busy} className={PRIMARY}>{busy ? '저장 중…' : '저장'}</button>
      </>}>
      <div className="pb-1">
        {mode === 'intake'
          ? <IntakeFields draft={draft} suggestions={suggestions} onChange={change} proposerName={detail.proposer_name} />
          : <ReleaseFields draft={draft} suggestions={suggestions} onChange={change} />}
      </div>
    </DialogShell>
  );
}
