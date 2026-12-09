// 단계 칸 안 연결 문서 (2-3): 역할 칩(글자로 구분)·제목·"TD n · 날짜"·[본문 미리보기][문서 열기][빼기]·첨부(기존 openAttachment).
// hwp 본문을 아직 꺼내지 못했으면 "본문 꺼내기 전" 표시. 본문 미리보기는 max-h 190, 찾은 말 형광펜.
import { useState } from 'react';
import type { DocRole, LinkedDoc } from '../../../types/changeSet';
import { techDocsApi } from '../../../services/api/techDocsApi';
import { openAttachment } from '../../../services/attachmentOpen';
import { dshort } from '../../../utils/changeSetFormat';
import { KindChip } from './ChangeSetChips';
import { DocTextPreview } from './DocTextPreview';
import { BOX, LINK, MUTED, STRONG } from './csStyles';

const NEEDS_TEXT = /\.(hwp|hwpx)$/i;

interface CardProps {
  doc: LinkedDoc;
  onOpenDoc: (techDocId: number) => void;
  onUnlink: (doc: LinkedDoc) => void;
  q?: string;
}

export function LinkedDocCard({ doc, onOpenDoc, onUnlink, q }: CardProps) {
  const [preview, setPreview] = useState(false);
  const noText = doc.attachments.filter(a => NEEDS_TEXT.test(a.original_name) && !a.has_text);
  return (
    <div className={BOX}>
      <div className="flex flex-wrap items-center gap-2 px-2.5 py-2">
        <KindChip text={doc.role} />
        <span className={`min-w-[160px] flex-1 text-[13.5px] font-semibold ${STRONG}`}>
          {doc.doc_deleted ? '(지워진 문서) ' : ''}{doc.title || '(제목 없음)'}
          <small className={`ml-1.5 text-[12px] font-medium tabular-nums ${MUTED}`}>TD {doc.tech_doc_id}{doc.record_date ? ` · ${dshort(doc.record_date)}` : ''}</small>
        </span>
        {!doc.doc_deleted && (
          <button type="button" aria-expanded={preview} onClick={() => setPreview(v => !v)} className={LINK}>{preview ? '본문 접기' : '본문 미리보기'}</button>
        )}
        {!doc.doc_deleted && <button type="button" onClick={() => onOpenDoc(doc.tech_doc_id)} className={LINK}>문서 열기</button>}
        <button type="button" onClick={() => onUnlink(doc)} className={`text-[12.5px] hover:underline ${MUTED}`}>빼기</button>
      </div>
      {(doc.attachments.length > 0 || noText.length > 0) && (
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 px-2.5 pb-2 text-[12.5px]">
          {doc.attachments.map(a => (
            <button key={a.id} type="button" className={LINK}
              onClick={() => void openAttachment({
                attachmentId: a.id,
                filename: a.original_name,
                viewUrl: techDocsApi.getAttachmentViewUrl(a.id),
                downloadUrl: techDocsApi.getAttachmentDownloadUrl(a.id, true),
              })}>
              {a.original_name}
            </button>
          ))}
          {noText.length > 0 && (
            <span className={`text-[12px] ${MUTED}`} title="이 파일은 아직 본문을 꺼내지 못했습니다. 파일을 열어 확인하세요. (꺼내기가 끝나면 찾기에 나옵니다)">
              본문 꺼내기 전
            </span>
          )}
        </div>
      )}
      {preview && <div className="px-2.5 pb-2.5"><DocTextPreview techDocId={doc.tech_doc_id} q={q} /></div>}
    </div>
  );
}

interface ListProps {
  docs: LinkedDoc[];
  roles: DocRole[];
  onOpenDoc: (techDocId: number) => void;
  onUnlink: (doc: LinkedDoc) => void;
  className?: string;
  q?: string;
}

/** 이 단계 역할의 문서만 */
export function LinkedDocList({ docs, roles, onOpenDoc, onUnlink, className = '', q }: ListProps) {
  const list = docs.filter(d => roles.includes(d.role));
  if (!list.length) return null;
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {list.map(d => <LinkedDocCard key={d.link_id} doc={d} q={q} onOpenDoc={onOpenDoc} onUnlink={onUnlink} />)}
    </div>
  );
}
