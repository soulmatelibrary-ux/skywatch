// 배포 묶음 반쪽 창: /tech-docs/deploy-sets/:id (작업 024 2-4) — 왼쪽 칸 없이 묶음 자세히만. 창 제목 "YYYY-MM-DD 이름 배포".
// 파일을 놓거나 고르면 이 창 안에서 올리기 표(이 묶음에 붙임)로 바뀌고, 끝나면 묶음으로 돌아온다.
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { usePopupTheme } from '../hooks/usePopupLayout';
import { usePopupGeometrySave } from '../hooks/usePopupGeometrySave';
import type { UploadPreset } from '../hooks/useCommitteeUpload';
import { CommitteeUploadSheet } from '../components/tech_docs/changesets/CommitteeUploadSheet';
import { DeploySetDetail } from '../components/tech_docs/changesets/DeploySetDetail';
import { BTN } from '../components/tech_docs/changesets/csStyles';
import { ToastContainer } from '../components/common/Toast';
import { openChangeSetPopup, openTechDocWindow } from '../utils/openChangeSetPopup';

export function DeploySetPopupPage() {
  usePopupTheme();
  usePopupGeometrySave('popup_deploy_set_view');
  const id = Number(useParams().id) || 0;
  const [deleted, setDeleted] = useState(false);
  const [upload, setUpload] = useState<{ files: File[]; preset: UploadPreset } | null>(null);

  let body;
  if (deleted) {
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <p className="text-[14.5px] font-semibold text-slate-700 dark:text-slate-200 v2:text-[var(--v2-text)]">배포 묶음을 지웠습니다. 심의 건과 문서는 그대로 있습니다.</p>
        <button type="button" onClick={() => window.close()} className={BTN}>창 닫기</button>
      </div>
    );
  } else if (upload) {
    body = <CommitteeUploadSheet files={upload.files} preset={upload.preset} onClose={() => setUpload(null)} onDone={() => setUpload(null)} />;
  } else {
    body = <DeploySetDetail key={id} id={id} popup back={null} onOpenDoc={openTechDocWindow} onOpenSet={openChangeSetPopup}
      onUpload={(files, preset) => setUpload({ files, preset })} onDeleted={() => setDeleted(true)} />;
  }

  return (
    <div className="@container flex h-screen flex-col bg-white text-sm text-slate-800 dark:bg-slate-900 dark:text-slate-100 v2:bg-[var(--v2-panel)] v2:text-[var(--v2-text)]">
      {body}
      <ToastContainer />
    </div>
  );
}
