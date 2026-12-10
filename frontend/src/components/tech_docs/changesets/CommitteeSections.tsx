// 심의 건 자세히 (작업 024 2-5, 출처 전산개발위): 배포 절(묶음 줄·예전 기록) → 근거 문서 → "검토·작업 내용 적기" 하나(심의 결과·유형·검토·작업 내용·변경 줄).
// 네 칸 단계 표(StageStrip)는 없다. "더 적기"는 내용이 있으면 처음부터 펼친다.
import type { ChangeSetDetail } from '../../../types/changeSet';
import type { ChangeSetActions } from '../../../hooks/useChangeSetActions';
import type { UploadPreset } from '../../../hooks/useCommitteeUpload';
import { hasHtmlContent } from '../../../utils/changeSetFormat';
import { noLabel } from '../../../utils/committeeNo';
import { pickFiles } from '../../../utils/pickFiles';
import { ChangeSetDeployLinks } from './ChangeSetDeployLinks';
import { ChangeSetSections, type SectionDialog } from './ChangeSetSections';
import { Disclosure } from './Disclosure';
import { LinkedDocList } from './LinkedDocCard';
import { StageSection } from './StageSection';
import { BTN_SM, EMPTY_BOX, MORE_HINT, MORE_NOTE, MORE_TITLE } from './csStyles';

interface Props {
  d: ChangeSetDetail;
  actions: ChangeSetActions;
  onDialog: (dlg: SectionDialog) => void;
  onOpenDoc: (techDocId: number) => void;
  onOpenTarget?: (kind: string, name: string) => void;
  onOpenVersion?: (version: string) => void;
  onNoteEditing?: { review: (v: boolean) => void; work: (v: boolean) => void };
  q?: string;
  deploy: { onOpen: (id: number) => void; onChanged: () => void };
  /** [＋ 문서] → 올리기(이 건에 붙임). 없으면 관제문서에서 찾기만 */
  onUpload?: (files: File[], preset: UploadPreset) => void;
}

const EVIDENCE_ROLES = ['심의요청', '심의결과', '원본', '결과문서', '기타'] as const;

export function CommitteeSections(p: Props) {
  const { d } = p;
  const evidence = d.docs.filter(x => (EVIDENCE_ROLES as readonly string[]).includes(x.role));
  const hasWork = hasHtmlContent(d.work_note);
  const hasReview = hasHtmlContent(d.review_note) || d.docs.some(x => x.role === '검토자료');
  const hasEditDocs = d.docs.some(x => x.role === '수정내역');
  const summary = [hasReview && '검토', hasWork && '작업 내용', d.rows.length > 0 && `변경 줄 ${d.rows.length}`, hasEditDocs && '수정내역'].filter(Boolean).join(' · ');
  // 실제 검토·작업 내용·변경 줄·수정내역이 있을 때만 기본으로 펼친다 (심의 결과 '승인'만으로 빈 칸을 펼치지 않음)
  const hasMore = hasReview || hasWork || d.rows.length > 0 || hasEditDocs;
  const add = async () => {
    const files = await pickFiles();
    if (files.length && p.onUpload) p.onUpload(files, { changeSetId: d.id, label: `${noLabel(d.doc_no) || d.title}에 붙임` });
  };

  return (
    <>
      <StageSection first title="배포">
        <ChangeSetDeployLinks d={d} onOpenDeploy={p.deploy.onOpen} onChanged={p.deploy.onChanged} onOpenVersion={p.onOpenVersion} />
      </StageSection>
      <StageSection title="근거 문서" actions={<>
        {p.onUpload && <button type="button" onClick={() => void add()} className={BTN_SM}>＋ 문서</button>}
        <button type="button" onClick={() => p.onDialog({ k: 'link', role: '심의결과' })} className={BTN_SM}>관제문서에서 찾기</button>
      </>}>
        {evidence.length
          ? <LinkedDocList docs={d.docs} roles={[...EVIDENCE_ROLES]} q={p.q} onOpenDoc={p.onOpenDoc} onUnlink={doc => p.onDialog({ k: 'unlink', doc })} />
          : <div className={EMPTY_BOX}>근거 문서가 없습니다. 심의 요청·결과 파일을 올리거나 관제문서에서 찾아 연결하세요.</div>}
      </StageSection>
      <Disclosure title={MORE_TITLE} summary={summary || undefined} hint={MORE_HINT} note={MORE_NOTE} defaultOpen={hasMore}>
        <ChangeSetSections committee d={d} actions={p.actions} onDialog={p.onDialog} onOpenDoc={p.onOpenDoc} onOpenTarget={p.onOpenTarget}
          onOpenVersion={p.onOpenVersion} deploy={p.deploy} onNoteEditing={p.onNoteEditing} q={p.q} />
      </Disclosure>
    </>
  );
}
