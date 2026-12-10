// 건 상세 단계 절 네 개 + 기타 문서 (2-3·2-14 A). 근거 문서는 역할에 맞는 단계 칸 안에 둔다.
// 작업 024: 결과배포 절 몸통 = 배포 묶음 줄(ChangeSetDeployLinks, 예전 값은 읽기만). committee = 심의 건 "더 적기" 안(접수 문서·결과배포·기타 절 없음).
import type { ChangeSetDetail, ChangeRow, DocRole, LinkedDoc } from '../../../types/changeSet';
import type { ChangeSetActions } from '../../../hooks/useChangeSetActions';
import { sourceOf } from '../../../constants/changeTargets';
import { dshort } from '../../../utils/changeSetFormat';
import { ChangeSetDeployLinks } from './ChangeSetDeployLinks';
import { ChangeRowGroups } from './ChangeRowGroups';
import { IntakeBySource } from './IntakeBySource';
import { LinkedDocList } from './LinkedDocCard';
import { StageSection, SubHead } from './StageSection';
import { WorkNoteSection } from './WorkNoteSection';
import { BTN_SM, EMPH_SM, MUTED } from './csStyles';

export type SectionDialog =
  | { k: 'link'; role: DocRole } | { k: 'unlink'; doc: LinkedDoc } | { k: 'row'; row: ChangeRow }
  | { k: 'addRows' } | { k: 'paste' } | { k: 'fields'; mode: 'intake' | 'release' } | { k: 'delete' };

interface Props {
  d: ChangeSetDetail;
  actions: ChangeSetActions;
  onDialog: (dlg: SectionDialog) => void;
  onOpenDoc: (techDocId: number) => void;
  /** 대상 이름 → 대상 이력 */
  onOpenTarget?: (kind: string, name: string) => void;
  /** 적응자료 버전 → 버전 모아 보기(예전 기록 줄) */
  onOpenVersion?: (version: string) => void;
  /** 배포 묶음 열기·배포 쪽이 바뀌면 다시 읽기 (작업 024) */
  deploy: { onOpen: (id: number) => void; onChanged: () => void };
  /** 심의 건 "검토·작업 내용 적기" 안 — 접수 문서·결과배포·기타 절을 그리지 않는다 */
  committee?: boolean;
  /** 검토 메모·작업 내용을 고치는 중인지 (key: review / work) */
  onNoteEditing?: { review: (v: boolean) => void; work: (v: boolean) => void };
  /** 찾기 말 — 연결 문서 본문 미리보기에서 칠한다 */
  q?: string;
}

export function ChangeSetSections({ d, actions, onDialog, onOpenDoc, onOpenTarget, onOpenVersion, deploy, committee, onNoteEditing, q }: Props) {
  const docs = (roles: DocRole[], className?: string) => (
    <LinkedDocList docs={d.docs} roles={roles} q={q} onOpenDoc={onOpenDoc} onUnlink={doc => onDialog({ k: 'unlink', doc })} className={className} />
  );
  const linkBtn = (role: DocRole) => <button type="button" onClick={() => onDialog({ k: 'link', role })} className={BTN_SM}>문서 연결</button>;
  const st = d.stages;
  const workNote = [d.worker_name, dshort(d.work_date)].filter(Boolean).join(' ');

  return (
    <>
      {!committee && (
        <StageSection id="cs-stage-intake" title="접수" note={`출처 ${sourceOf(d.source).label}`}
          actions={<>{linkBtn('원본')}<button type="button" onClick={() => onDialog({ k: 'fields', mode: 'intake' })} className={BTN_SM}>고치기</button></>}>
          <IntakeBySource d={d} docs={docs(['원본'])} />
        </StageSection>
      )}

      <StageSection id="cs-stage-review" first={committee} title="검토" note={st.review ? undefined : '선택 사항'} actions={linkBtn('검토자료')}>
        <WorkNoteSection title="검토 메모" html={d.review_note}
          emptyText="등록된 검토 메모가 없습니다."
          labels={{ write: '검토 메모 쓰기', edit: '메모 고치기', save: '검토 메모 저장' }}
          onSave={html => actions.updateSet({ review_note: html }, '검토 메모를 저장했습니다.')} onEditingChange={onNoteEditing?.review} />
        {docs(['검토자료'])}
      </StageSection>

      <StageSection id="cs-stage-work" title="수정" note={st.work ? workNote || undefined : undefined} actions={linkBtn('수정내역')}>
        <WorkNoteSection title="작업 내용" note="절차·설정·확인 캡처" html={d.work_note}
          emptyText="등록된 작업 내용이 없습니다."
          labels={{ write: '작업 내용 쓰기', edit: '작업 내용 고치기', save: '작업 내용 저장' }}
          onSave={html => actions.updateSet({ work_note: html }, '작업 내용을 저장했습니다.')} onEditingChange={onNoteEditing?.work} />
        <SubHead title="변경 줄" note="항로·지점·파라미터 이력"
          actions={<>
            <button type="button" onClick={() => onDialog({ k: 'paste' })} className={EMPH_SM}>엑셀 붙여넣기</button>
            <button type="button" onClick={() => onDialog({ k: 'addRows' })} className={BTN_SM}>변경 줄 추가</button>
          </>} />
        {d.rows.length
          ? <ChangeRowGroups rows={d.rows} onEdit={row => onDialog({ k: 'row', row })} onOpenTarget={onOpenTarget} />
          : <p className={`text-[12.5px] ${MUTED}`}>등록된 변경 줄이 없습니다.</p>}
        {docs(['수정내역'], 'mt-2.5')}
      </StageSection>

      {!committee && <>
        <StageSection id="cs-stage-release" title="결과배포" note={d.deploys.length ? undefined : '배포 묶음 없음'} actions={linkBtn('결과문서')}>
          <ChangeSetDeployLinks d={d} onOpenDeploy={deploy.onOpen} onChanged={deploy.onChanged} onOpenVersion={onOpenVersion} />
          {docs(['결과문서'], 'mt-2.5')}
        </StageSection>
        {d.docs.some(x => x.role === '기타') && <StageSection title="기타 문서">{docs(['기타'])}</StageSection>}
      </>}
    </>
  );
}
