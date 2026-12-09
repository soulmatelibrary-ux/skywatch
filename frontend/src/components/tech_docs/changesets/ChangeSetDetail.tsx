// 건 상세 (2-3): 칸 머리 → 머리 → 단계 네 칸(StageStrip) → 단계 절 → 같은 대상을 바꾼 다른 건. 관제문서 창 오른쪽 칸·반쪽 창 공용.
// 작업 024: 전산개발위 건은 심의 건 자세히(CommitteeSections — 배포·근거 문서·"더 적기"), StageStrip 없음.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useChangeSetDetail } from '../../../hooks/useChangeSetDetail';
import { useChangeSetActions } from '../../../hooks/useChangeSetActions';
import { useChangeSetSuggestions } from '../../../hooks/useChangeSetLookups';
import { useAuthStore } from '../../../store/authStore';
import { setLabel } from '../../../utils/changeSetFormat';
import { stageSummaries, type StageKey } from '../../../utils/changeSetStages';
import { setWindowTitle } from '../../../utils/popupGeometry';
import { openDeploySetPopup } from '../../../utils/openChangeSetPopup';
import type { UploadPreset } from '../../../hooks/useCommitteeUpload';
import { CommitteeSections } from './CommitteeSections';
import { ChangeSetPaneHeader } from './ChangeSetPaneHeader';
import { ChangeSetHead } from './ChangeSetHead';
import { StageStrip } from './StageStrip';
import { ChangeSetSections, type SectionDialog } from './ChangeSetSections';
import { ChangeSetDetailDialogs } from './ChangeSetDetailDialogs';
import { SameTargetList } from './SameTargetList';
import { PaneMessage } from './PaneMessage';

interface Props {
  id: number;
  back: { label: string; onClick: () => void } | null;
  /** 반쪽 창 안이면 true (반쪽 창 버튼 숨김) */
  popup?: boolean;
  /** 창 제목을 "번호 · 제목"으로 */
  setTitle?: boolean;
  onOpenDoc: (techDocId: number) => void;
  onOpenSet: (id: number) => void;
  onDeleted: () => void;
  onMissing?: () => void;
  /** 대상 이름 → 대상 이력 */
  onOpenTarget?: (kind: string, name: string) => void;
  /** 적응자료 버전 → 버전 모아 보기 */
  onOpenVersion?: (version: string) => void;
  /** 검토 메모·작업 내용을 고치는 중이면 true (다른 건·보기로 갈 때 이탈 확인) */
  onDirtyChange?: (dirty: boolean) => void;
  /** 찾기 말 — 연결 문서 본문 미리보기에서 칠한다 */
  q?: string;
  /** 배포 묶음 열기(없으면 반쪽 창) — 작업 024 */
  onOpenDeploy?: (id: number) => void;
  /** 심의 건 [＋ 문서] → 올리기 */
  onUpload?: (files: File[], preset: UploadPreset) => void;
}

export function ChangeSetDetail({ id, back, popup, setTitle, onOpenDoc, onOpenSet, onDeleted, onMissing, onOpenTarget, onOpenVersion, onDirtyChange, q, onOpenDeploy, onUpload }: Props) {
  const { data: d, setData, status, reload } = useChangeSetDetail(id);
  const [dialog, setDialog] = useState<SectionDialog | null>(null);
  const closeDialog = useCallback(() => setDialog(null), []);
  const actions = useChangeSetActions(d, setData, reload, closeDialog);
  const suggestions = useChangeSetSuggestions();
  const myId = useAuthStore(s => s.currentUser?.id ?? null);
  const label = d ? setLabel(d, d.pr_summary?.previous_version) : '';
  const [editing, setEditing] = useState({ review: false, work: false });
  const onNoteEditing = useMemo(() => ({
    review: (v: boolean) => setEditing(m => (m.review === v ? m : { ...m, review: v })),
    work: (v: boolean) => setEditing(m => (m.work === v ? m : { ...m, work: v })),
  }), []);
  const dirty = editing.review || editing.work;
  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  useEffect(() => { if (setTitle && d) setWindowTitle(`${label} · ${d.title}`); }, [setTitle, d, label]);

  const deploy = useMemo(() => ({ onOpen: onOpenDeploy ?? openDeploySetPopup, onChanged: () => void reload() }), [onOpenDeploy, reload]);
  const jump = (key: StageKey) => document.getElementById(`cs-stage-${key}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });

  let body;
  if (status === 'missing') {
    body = <PaneMessage title="이 변경 건을 찾을 수 없습니다. 지워졌을 수 있습니다." action={onMissing ? { label: '목록으로', onClick: onMissing } : undefined} />;
  } else if (status === 'error') {
    body = <PaneMessage error title="변경 건을 불러오지 못했습니다." text="서버 연결을 확인한 뒤 다시 불러오세요." action={{ label: '다시 불러오기', onClick: () => void reload() }} />;
  } else if (!d) {
    body = <PaneMessage title="불러오는 중…" />;
  } else {
    body = (
      <div className="@container min-h-0 flex-1 overflow-y-auto px-5 pb-10 pt-4 text-[14px]">
        <ChangeSetHead d={d} onEdit={() => setDialog({ k: 'fields', mode: 'intake' })} />
        {d.source === 'committee' ? (
          <CommitteeSections d={d} actions={actions} onDialog={setDialog} onOpenDoc={onOpenDoc} onOpenTarget={onOpenTarget} onOpenVersion={onOpenVersion}
            onNoteEditing={onNoteEditing} q={q} deploy={deploy} onUpload={onUpload} />
        ) : <>
          <StageStrip summaries={stageSummaries(d)} onJump={jump} />
          <ChangeSetSections d={d} actions={actions} onDialog={setDialog} onOpenDoc={onOpenDoc} onOpenTarget={onOpenTarget} onOpenVersion={onOpenVersion}
            deploy={deploy} onNoteEditing={onNoteEditing} q={q} />
        </>}
        <SameTargetList items={d.same_target_sets} onOpenSet={onOpenSet} />
      </div>
    );
  }

  return (
    <>
      <ChangeSetPaneHeader back={back} setId={d ? d.id : null} showPopupButton={!popup} title={d ? undefined : '변경 건'}
        onDelete={d ? () => setDialog({ k: 'delete' }) : undefined} />
      {body}
      {d && dialog && (
        <ChangeSetDetailDialogs d={d} label={label} dialog={dialog} myId={myId} actions={actions} suggestions={suggestions}
          onClose={closeDialog} onDeleted={onDeleted} />
      )}
    </>
  );
}
