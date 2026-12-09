import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { usePopupBounds, usePopupTheme, useResizableWidth } from '../hooks/usePopupLayout';
import { useTechDocList } from '../hooks/useTechDocList';
import { useTechDocDetail } from '../hooks/useTechDocDetail';
import { useTechDocSelection } from '../hooks/useTechDocSelection';
import { TechDocCategoryTree } from '../components/tech_docs/TechDocCategoryTree';
import { TechDocCategoryManager } from '../components/tech_docs/TechDocCategoryManager';
import { TechDocTable } from '../components/tech_docs/TechDocTable';
import { TechDocDetailPanel } from '../components/tech_docs/TechDocDetailPanel';
import { TechDocForm } from '../components/tech_docs/TechDocForm';
import { TechDocSearchBar } from '../components/tech_docs/TechDocSearchBar';
import { TechDocBulkMoveModal } from '../components/tech_docs/TechDocBulkMoveModal';
import { TD_BTN, TechDocPaneHeader, TechDocTopBar } from '../components/tech_docs/TechDocBars';
import { TechDocCsvImport } from '../components/tech_docs/TechDocCsvImport';
import { useUIStore } from '../store/uiStore';
import { useAuthStore } from '../store/authStore';
import { ToastContainer } from '../components/common/Toast';
import type { CreateTechDocInput } from '../types/techDoc';
import { HelpButton } from '../components/layout/HelpButton';
import { setWindowTitle } from '../utils/popupGeometry';
import { useChangeSetWorkspace } from '../hooks/useChangeSetWorkspace';
import { TechDocViewSwitch } from '../components/tech_docs/changesets/TechDocViewSwitch';
import { ChangeSetSearchBar } from '../components/tech_docs/changesets/ChangeSetSearchBar';
import { ChangeSetsView } from '../components/tech_docs/changesets/ChangeSetsView';

const LEAVE_MSG = '작성 중인 내용이 있습니다. 이동하시겠습니까?';

export function TechDocsPopupPage() {
  const [searchParams] = useSearchParams();
  usePopupTheme();
  usePopupBounds('techDocPopupBounds');
  const { width: listWidth, startDrag } = useResizableWidth('techDocListWidth2', 400, 280, 760);

  const [showManager, setShowManager] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [pendingImageCount, setPendingImageCount] = useState(0);
  const { addToast } = useUIStore();
  const currentUser = useAuthStore(s => s.currentUser);

  const list = useTechDocList();
  const detail = useTechDocDetail(list.refresh);
  const sel = useTechDocSelection(list.refresh);
  const { selectedIds, showBulkMove, setShowBulkMove } = sel;
  const ws = useChangeSetWorkspace();
  const sets = ws.view === 'sets';
  const switcher = <TechDocViewSwitch view={ws.view} onChange={ws.setView} />;
  const catName = (code: string | null) => list.categories.flatMap(t => t.categories).find(c => c.category_code === code)?.name ?? code ?? '분류 없음';

  const isFormMode = detail.mode === 'create' || detail.mode === 'edit';
  const confirmLeaveForm = () => !isFormMode || confirm(LEAVE_MSG);
  const openDoc = (id: number) => {
    if (!confirmLeaveForm()) return;
    if (ws.setView('docs')) detail.selectDoc(id);
  };

  useEffect(() => {
    const idStr = searchParams.get('id');
    if (idStr) detail.selectDoc(Number(idStr));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const docTitle = detail.docDetail ? `TD ${detail.docDetail.id} · ${detail.docDetail.title || '제목 없음'}` : '관제시스템 문서';
  useEffect(() => { if (!sets) setWindowTitle(docTitle); }, [docTitle, sets]);

  const [prevMode, setPrevMode] = useState(detail.mode);
  if (prevMode !== detail.mode) {
    setPrevMode(detail.mode);
    if (detail.mode === 'view') setPendingFiles([]);
  }

  const handleSelectDoc = (id: number) => { if (confirmLeaveForm()) detail.selectDoc(id); };
  const handleSelectCategory = (pc: string | null, cc: string | null) => {
    if (isFormMode) {
      if (!confirm(LEAVE_MSG)) return;
      detail.cancelEdit();
    }
    list.selectCategory(pc, cc);
    sel.clear();
  };
  const handleDelete = async () => {
    if (!detail.docDetail) return;
    if (!confirm(`"${detail.docDetail.title || '제목 없음'}" 문서를 삭제하시겠습니까?`)) return;
    await detail.deleteDoc();
  };
  const handleChangeField = (field: keyof CreateTechDocInput, value: string) => {
    detail.setFormData(prev => ({ ...prev, [field]: value }));
  };
  const handleSave = async () => {
    const ok = await detail.save(pendingFiles);
    addToast(ok ? '저장완료' : '저장에 실패했습니다.', ok ? 'success' : 'error');
  };
  const handleCancelEdit = () => { detail.cancelEdit(); addToast('취소되었습니다', 'info'); };

  const canPrintDoc = !sets && !isFormMode && !!detail.docDetail;
  const canEditDoc = !detail.docDetail || currentUser?.role === 'admin' || detail.docDetail.author_id === currentUser?.id;

  return (
    <div className={`${canPrintDoc ? 'sw-td-page ' : ''}flex h-screen flex-col bg-[#F3F6F9] text-sm text-slate-800 dark:bg-[#0B1524] dark:text-slate-100 v2:bg-[var(--v2-bg)] v2:text-[var(--v2-text)]`}>
      <TechDocTopBar
        search={<>
          <div className={sets ? 'hidden' : 'contents'}><TechDocSearchBar onSearch={p => { list.search(p); sel.clear(); }} /></div>
          {sets && <ChangeSetSearchBar value={ws.list.q} onSearch={ws.search} />}
        </>}
        selectedCount={selectedIds.size}
        managerOpen={showManager}
        onCreate={() => { if (ws.setView('docs')) detail.startCreate(list.selectedProjectCode, list.selectedCategoryCode); }}
        onBulkMove={() => setShowBulkMove(true)}
        onToggleManager={() => setShowManager(v => !v)}
        extra={<><TechDocCsvImport onImported={list.refresh} /><HelpButton section="techdocs" className={TD_BTN} /></>}
      />

      {showManager && (
        <div className="sw-print-hide shrink-0 border-b border-slate-200/90 bg-slate-50/90 px-4 py-3 dark:border-slate-700/85 dark:bg-slate-900/95 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
          <TechDocCategoryManager onClose={() => setShowManager(false)} onSaved={list.refresh} />
        </div>
      )}

      {sets ? <ChangeSetsView ws={ws} switcher={switcher} categoryName={catName} onOpenDoc={openDoc} /> : (
        <div className="sw-td-body flex min-h-0 flex-1">
          <aside className="sw-print-hide flex w-48 shrink-0 flex-col border-r border-slate-200/90 bg-slate-50/75 dark:border-slate-700/85 dark:bg-[#0f172a] v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)]">
            {switcher}
            <div className="min-h-0 flex-1">
              <TechDocCategoryTree
                categories={list.categories}
                selectedProjectCode={list.selectedProjectCode}
                selectedCategoryCode={list.selectedCategoryCode}
                onSelectCategory={handleSelectCategory}
              />
            </div>
          </aside>

          <section style={{ width: listWidth }} className="sw-print-hide flex shrink-0 flex-col bg-white dark:bg-slate-900 v2:bg-[var(--v2-panel)]" aria-label="문서 목록">
            <TechDocTable
              items={list.items}
              total={list.total}
              page={list.page}
              pageSize={list.pageSize}
              selectedId={detail.selectedDocId}
              selectedIds={selectedIds}
              isLoading={list.isLoading}
              categories={list.categories}
              onSelectDoc={handleSelectDoc}
              onToggleSelect={sel.toggle}
              onSelectAll={sel.toggleAll}
              onPageChange={p => { list.setPage(p); sel.clear(); }}
            />
          </section>

          <div role="separator" aria-orientation="vertical" aria-label="목록 너비 조절" onMouseDown={startDrag}
            className="sw-print-hide group relative z-10 -mx-[2px] w-[5px] shrink-0 cursor-col-resize select-none">
            <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-slate-200/90 transition-all group-hover:w-[3px] group-hover:bg-blue-500 dark:bg-slate-700/85 dark:group-hover:bg-sky-400 v2:bg-[var(--v2-line)] v2:group-hover:bg-[var(--v2-accent)]" />
          </div>

          <main className="sw-td-main flex min-w-0 flex-1 flex-col bg-white dark:bg-slate-900 v2:bg-[var(--v2-panel)]">
            <TechDocPaneHeader mode={detail.mode} hasDoc={!!detail.docDetail} canEdit={canEditDoc} saving={detail.isLoading}
              pendingImages={pendingImageCount} canSave={!!detail.formData.title.trim()} onPrint={() => window.print()}
              onEdit={detail.startEdit} onDelete={() => void handleDelete()} onCancel={handleCancelEdit} onSave={() => void handleSave()} />
            {isFormMode ? (
              <TechDocForm key={`form-${detail.selectedDocId ?? 'new'}`} formData={detail.formData} categories={list.categories}
                isLoading={detail.isLoading} docId={detail.docDetail?.id} attachments={detail.docDetail?.attachments}
                pendingFiles={pendingFiles} onUploadAttachment={detail.uploadAttachment} onDeleteAttachment={detail.deleteAttachment}
                onChangeField={handleChangeField} onPendingFilesChange={setPendingFiles} onPendingImageCountChange={setPendingImageCount} />
            ) : (
              <TechDocDetailPanel doc={detail.docDetail} isLoading={detail.isLoading} categories={list.categories}
                onUploadAttachment={detail.uploadAttachment} onDeleteAttachment={detail.deleteAttachment}
                onOpenSet={id => ws.openSet(id)} onCreateSet={docId => ws.startCreate(docId)} />
            )}
          </main>
        </div>
      )}

      <div className="sw-print-hide"><ToastContainer /></div>

      {showBulkMove && (
        <TechDocBulkMoveModal
          count={selectedIds.size}
          categories={list.categories}
          onConfirm={sel.moveSelected}
          onClose={() => setShowBulkMove(false)}
        />
      )}
    </div>
  );
}
