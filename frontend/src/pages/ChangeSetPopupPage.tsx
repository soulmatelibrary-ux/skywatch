// 변경 건 반쪽 창: /tech-docs/change-sets/:id — 왼쪽 칸 없이 상세만. 창 제목 "번호 · 제목".
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { usePopupTheme } from '../hooks/usePopupLayout';
import { usePopupGeometrySave } from '../hooks/usePopupGeometrySave';
import type { UploadPreset } from '../hooks/useCommitteeUpload';
import { ChangeSetDetail } from '../components/tech_docs/changesets/ChangeSetDetail';
import { CommitteeUploadSheet } from '../components/tech_docs/changesets/CommitteeUploadSheet';
import { BTN } from '../components/tech_docs/changesets/csStyles';
import { ToastContainer } from '../components/common/Toast';
import { openTargetHistoryWindow, openTechDocWindow } from '../utils/openChangeSetPopup';

const LEAVE_MSG = '작성 중인 내용이 있습니다. 이동하시겠습니까?';

export function ChangeSetPopupPage() {
  usePopupTheme();
  usePopupGeometrySave('popup_change_set_view');
  const navigate = useNavigate();
  const id = Number(useParams().id) || 0;
  const [back, setBack] = useState<number[]>([]);
  const [deleted, setDeleted] = useState(false);
  const [dirty, setDirty] = useState(false);
  /** 근거 문서 [＋ 문서] → 이 창 안 올리기 표(이 건에 붙임), 끝나면 건으로 돌아옴 (작업 034) */
  const [upload, setUpload] = useState<{ files: File[]; preset: UploadPreset } | null>(null);

  useEffect(() => {
    if (!dirty) return undefined;
    const onUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', onUnload); return () => window.removeEventListener('beforeunload', onUnload);
  }, [dirty]);
  const leave = () => { if (dirty && !confirm(LEAVE_MSG)) return false; setDirty(false); return true; };

  const openSet = (next: number) => { if (next === id || !leave()) return; setBack(b => [...b, id]); navigate(`/tech-docs/change-sets/${next}`, { replace: true }); };
  const goBack = () => {
    if (!leave()) return;
    const prev = back[back.length - 1];
    setBack(b => b.slice(0, -1));
    if (prev) navigate(`/tech-docs/change-sets/${prev}`, { replace: true });
  };

  return (
    <div className="flex h-screen flex-col bg-white text-sm text-slate-800 dark:bg-slate-900 dark:text-slate-100 v2:bg-[var(--v2-panel)] v2:text-[var(--v2-text)]">
      {deleted ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-[14.5px] font-semibold text-slate-700 dark:text-slate-200">변경 건을 삭제했습니다. 연결된 문서와 첨부는 그대로 있습니다.</p>
          <button type="button" onClick={() => window.close()} className={BTN}>창 닫기</button>
        </div>
      ) : upload ? (
        <CommitteeUploadSheet files={upload.files} preset={upload.preset} onClose={() => setUpload(null)} onDone={() => setUpload(null)} />
      ) : (
        <ChangeSetDetail key={id} id={id} popup setTitle
          back={back.length ? { label: '이전 건으로', onClick: goBack } : null}
          onOpenDoc={openTechDocWindow} onOpenSet={openSet} onOpenTarget={openTargetHistoryWindow}
          onUpload={(files, preset) => { if (leave()) setUpload({ files, preset }); }}
          onDirtyChange={setDirty} onDeleted={() => setDeleted(true)} />
      )}
      <ToastContainer />
    </div>
  );
}
