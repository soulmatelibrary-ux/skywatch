// 건 상세에서 여는 대화상자 고르기 — 문서 연결·빼기, 변경 줄 고치기·추가·엑셀에서 붙여넣기, 접수·결과배포 고치기, 건 삭제
import type { ChangeSetDetail, ChangeSetSuggestions } from '../../../types/changeSet';
import type { ChangeSetActions } from '../../../hooks/useChangeSetActions';
import type { SectionDialog } from './ChangeSetSections';
import { ChangeRowAddDialog } from './ChangeRowAddDialog';
import { ChangeRowEditDialog } from './ChangeRowEditDialog';
import { ChangeSetFieldsDialog } from './ChangeSetFieldsDialog';
import { DeleteSetDialog, UnlinkDocDialog } from './ChangeSetDialogs';
import { DocLinkDialog } from './DocLinkDialog';
import { ExcelPasteDialog } from './ExcelPasteDialog';

interface Props {
  d: ChangeSetDetail;
  label: string;
  dialog: SectionDialog;
  myId: number | null;
  actions: ChangeSetActions;
  suggestions: ChangeSetSuggestions;
  onClose: () => void;
  onDeleted: () => void;
}

export function ChangeSetDetailDialogs({ d, label, dialog, myId, actions, suggestions, onClose, onDeleted }: Props) {
  switch (dialog.k) {
    case 'delete':
      return (
        <DeleteSetDialog d={d} label={label} onCancel={onClose}
          onConfirm={() => void actions.removeSet().then(ok => { onClose(); if (ok) onDeleted(); })} />
      );
    case 'unlink':
      return <UnlinkDocDialog doc={dialog.doc} onCancel={onClose} onConfirm={() => void actions.unlinkDoc(dialog.doc.tech_doc_id).then(onClose)} />;
    case 'link':
      return <DocLinkDialog defaultRole={dialog.role} excludeIds={d.docs.map(x => x.tech_doc_id)} onClose={onClose} onLink={actions.linkDoc} />;
    case 'row':
      return (
        <ChangeRowEditDialog row={dialog.row} myId={myId} onClose={onClose}
          onSave={(fields, files) => actions.updateRow(dialog.row.id, fields, files)} onDelete={() => actions.removeRow(dialog.row.id)} />
      );
    case 'addRows':
      return <ChangeRowAddDialog onClose={onClose} onSave={(rows, files) => actions.addRows(rows, undefined, files)} />;
    case 'paste':
      return <ExcelPasteDialog onClose={onClose} onInsert={rows => actions.addRows(rows, `${rows.length}줄을 넣었습니다.`)} />;
    case 'fields':
      return <ChangeSetFieldsDialog mode={dialog.mode} detail={d} suggestions={suggestions} onClose={onClose} onSave={fields => actions.updateSet(fields, '저장했습니다.')} />;
    default:
      return null;
  }
}
