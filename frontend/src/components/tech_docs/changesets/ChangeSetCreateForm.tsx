// 새 변경 건 작성 화면: 메인화면 폼·안내 배너 스타일 통일 (border-l-4 제거)
// 작업 024: 펼침 = 출처·제목·번호·심의일, 나머지(심의 결과·유형·작업 내용·변경 줄)는 "검토·작업 내용 적기"(예전 "더 적기") 하나. 결과배포 칸 없음(배포 묶음이 대신),
// 출처 "제작사 수정본"은 새 입력에서 숨김(결정 4). 저장 버튼은 늘 켜짐(제목이 비면 안내).
// 작업 033: 문서 여러 개(docIds) → 맨 위 "연결할 문서 N"(역할·대표), 1개면 예전 파란 안내 그대로. 제목·찾은 값·원본 본문은 대표 문서 기준.
import { useEffect, useState } from 'react';
import type { Editor } from '@tiptap/core';
import type { ChangeSetSource } from '../../../types/changeSet';
import { useChangeSetCreate } from '../../../hooks/useChangeSetCreate';
import { useChangeSetSuggestions } from '../../../hooks/useChangeSetLookups';
import { useCreateDocs } from '../../../hooks/useCreateDocs';
import { useCreateDraft } from '../../../hooks/useCreateDraft';
import { useDraftRows } from '../../../hooks/useDraftRows';
import { useUIStore } from '../../../store/uiStore';
import { intakeFields } from '../../../utils/changeSetDraft';
import { draftFileOps, draftFromInput, draftSummary, draftToInput, isFilled } from '../../../utils/changeRowDraft';
import { hasHtmlContent } from '../../../utils/changeSetFormat';
import { DOC_ROLES, SOURCES } from '../../../constants/changeTargets';
import { CreateDocList } from './CreateDocList';
import { CardEditor } from '../../logs/CardEditor';
import { CardToolbar } from '../../logs/CardToolbar';
import { ChangeSetPaneHeader } from './ChangeSetPaneHeader';
import { ChangeRowEditorCard } from './ChangeRowEditorCard';
import { CreateSaveBar } from './CreateSaveBar';
import { DocTextPreview } from './DocTextPreview';
import { Disclosure } from './Disclosure';
import { ExcelPasteDialog } from './ExcelPasteDialog';
import { IntakeFields } from './IntakeFields';
import { StageSection, SubHead } from './StageSection';
import { BOX, BTN_SM, EMPH_SM, MORE_TITLE, MUTED, TEXT } from './csStyles';

const SOURCE_KEY = 'changeSetLastSource';
const lastSource = (): ChangeSetSource => {
  try { const v = localStorage.getItem(SOURCE_KEY); return v !== 'vendor' && SOURCES.some(x => x.key === v) ? (v as ChangeSetSource) : 'committee'; } catch { return 'committee'; }
};

interface Props {
  /** 연결할 문서(빈 배열 = 문서 없이) */
  docIds: number[];
  back: { label: string; onClick: () => void } | null;
  categoryName: (code: string | null) => string;
  onDirtyChange: (dirty: boolean) => void;
  onCancel: () => void;
  /** docIds = 처음 고른 문서(문서 보기 체크 풀기) */
  onCreated: (id: number, docIds: number[]) => void;
}

/** "문서 3개 연결(원본 1, 검토자료 1, …)" — 역할은 DOC_ROLES 순서, 0개는 뺀다 */
function docSummary(roles: string[]): string | null {
  if (roles.length === 1) return '문서 1개 연결(원본)';
  if (!roles.length) return null;
  return `문서 ${roles.length}개 연결(${DOC_ROLES.map(r => [r, roles.filter(x => x === r).length] as const).filter(([, n]) => n).map(([r, n]) => `${r} ${n}`).join(', ')})`;
}

export function ChangeSetCreateForm({ docIds, back, categoryName, onDirtyChange, onCancel, onCreated }: Props) {
  const docs = useCreateDocs(docIds, categoryName);
  const docId = docs.rep;
  const { prefill, doc, ready, saving, create } = useChangeSetCreate(docId);
  const suggestions = useChangeSetSuggestions();
  const rows = useDraftRows(0);
  const addToast = useUIStore(s => s.addToast);
  const many = docIds.length > 1;
  const startSource: ChangeSetSource = !docIds.length ? lastSource() : !many || docs.committee ? 'committee' : lastSource();
  const { draft, found, change, inited, baseline } = useCreateDraft({ rep: docId, ready: ready && docs.ready, prefill, doc }, startSource, docIds.length > 0);
  const linkRows = docs.rows ?? [];
  const asList = linkRows.length > 1 || linkRows.some(r => r.missing);
  const [work, setWork] = useState('');
  const [editor, setEditor] = useState<Editor | null>(null);
  const [pendingImages, setPendingImages] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [paste, setPaste] = useState(false);
  const [showText, setShowText] = useState(false);

  const hasWork = hasHtmlContent(work);
  const dirty = inited && (JSON.stringify(draft) !== baseline || hasWork || rows.drafts.some(isFilled));
  const cancel = () => { if (!dirty || confirm('작성 중인 내용이 있습니다. 그만두시겠습니까?')) onCancel(); };
  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);

  const save = async () => {
    setError(null);
    if (docs.missing) { setError('찾지 못한 문서를 빼고 저장하세요.'); return; }
    if (!draft.title.trim()) { setError('제목을 입력해 주세요.'); return; }
    const res = await create({
      ...intakeFields(draft),
      work_note: hasWork ? work : null,
      docs: linkRows.length === 1 ? [{ tech_doc_id: linkRows[0].id, role: '원본' }] : linkRows.map(r => ({ tech_doc_id: r.id, role: r.role })),
      rows: rows.drafts.filter(isFilled).map(draftToInput),
    }, rows.drafts.filter(isFilled).map(draftFileOps));
    if (!res.ok) { setError(res.error); return; }
    try { localStorage.setItem(SOURCE_KEY, draft.source); } catch { /* 저장 불가 무시 */ }
    addToast(linkRows.length > 1 ? `변경 건을 저장하고 문서 ${linkRows.length}개를 연결했습니다.` : '변경 건을 저장했습니다.', 'success');
    if (res.warning) addToast(res.warning, 'warning');
    onCreated(res.ok.id, linkRows.map(r => r.id));   // 실제로 연결한 문서만 체크를 푼다(빼낸 문서는 그대로, 033 리뷰)
  };

  return (
    <>
      <ChangeSetPaneHeader back={back} title="새 변경 건" />
      {!inited ? <p className={`flex-1 p-6 text-[13px] ${MUTED}`}>{many ? `고른 문서 ${docIds.length}개를 읽는 중…` : '원본 문서를 읽는 중…'}</p> : (
        <div className="@container min-h-0 flex-1 overflow-y-auto px-5 pb-8 pt-4 text-[14px]">
          {asList && <CreateDocList docs={docs} categoryName={categoryName} />}
          {!asList && doc && linkRows.length === 1 && (
            <div className={`mb-2 rounded-xl border border-blue-200/90 bg-blue-50/60 px-3.5 py-2.5 text-[12.5px] dark:border-sky-400/35 dark:bg-sky-500/10 v2:rounded-md v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)] ${TEXT}`}>
              <b>TD {doc.id}</b> "{doc.title || '제목 없음'}" 를 원본으로 연결합니다. 문서는 원래 분류({categoryName(doc.category_code)})에 그대로 남습니다.
            </div>
          )}
          <StageSection first title="접수" note={Object.keys(found).length ? '노란 표시는 원본 본문에서 찾은 값입니다. 맞는지 확인하세요.' : undefined}
            actions={docId ? <button type="button" aria-expanded={showText} onClick={() => setShowText(v => !v)} className={BTN_SM}>{`${linkRows.length > 1 ? '대표 문서' : '원본'} 본문 ${showText ? '접기' : '보기'}`}</button> : undefined}>
            {docId && showText && <div className="mb-3"><DocTextPreview techDocId={docId} phrases={Object.values(found)} /></div>}
            <IntakeFields part="main" hideVendor draft={draft} found={found} suggestions={suggestions} onChange={change} />
          </StageSection>
          <Disclosure title={MORE_TITLE} summary="심의 결과 · 유형 · 작업 내용 · 변경 줄">
            <div className="mt-3"><IntakeFields part="more" draft={draft} found={found} suggestions={suggestions} onChange={change} /></div>
            <div className="mt-3">
            <SubHead title="작업 내용" note="자유 작성 — 환경설정 절차·설정 파일·명령·확인 캡처. 비워도 됩니다." />
            <div className={`mb-4 p-2.5 ${BOX}`}>
              <CardToolbar activeCardIdx={0} editor={editor} />
              <div className="mt-1.5 min-h-[150px]">
                <CardEditor initialContent="" onUpdate={setWork} onFocus={() => {}} onEditor={setEditor} onPendingImageCountChange={setPendingImages} />
              </div>
            </div>
            <SubHead title="변경 줄" note="이력으로 남길 대상(항로·지점·절차·파라미터 등)이 있을 때만. 바꾼 것 하나에 한 줄."
              actions={<button type="button" onClick={() => setPaste(true)} className={EMPH_SM}>엑셀에서 붙여넣기</button>} />
            {rows.drafts.map((d, i) => <ChangeRowEditorCard key={d.key} draft={d} index={i} onChange={rows.update} onRemove={rows.remove} />)}
            <button type="button" onClick={rows.add} className={BTN_SM}>+ 변경 줄 추가</button>
            </div>
          </Disclosure>
        </div>
      )}
      <CreateSaveBar hasWork={hasWork} rowsText={draftSummary(rows.drafts)} hasRows={rows.drafts.some(isFilled)}
        docSummary={docSummary(linkRows.length === 1 ? ['원본'] : linkRows.map(r => r.role))}
        canSave={inited && !docs.missing} saving={saving} error={error ?? (docs.missing ? '찾지 못한 문서를 빼고 저장하세요.' : null)} pendingImages={pendingImages > 0}
        onCancel={cancel} onSave={() => void save()} />
      {paste && (
        <ExcelPasteDialog onClose={() => setPaste(false)} onInsert={list => {
          rows.addMany(list.map(draftFromInput));
          addToast(`${list.length}줄을 넣었습니다.`, 'success');
          return true;
        }} />
      )}
    </>
  );
}
