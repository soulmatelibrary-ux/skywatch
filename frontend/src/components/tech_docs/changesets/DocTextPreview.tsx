// 연결 문서 본문 미리보기 (2-3 LinkedDocCard [본문 미리보기]·2-7 새 건 "원본 본문 보기"): 문서 본문 + 첨부마다 꺼낸 글.
// max-h 190 스크롤, 찾은 말(q) 또는 미리 채운 값(phrases)을 형광펜으로. 본문을 아직 꺼내지 못한 hwp 는 안내만.
import { useDocText } from '../../../hooks/useChangeSetQueries';
import { HighlightText } from './HighlightText';
import { MUTED } from './csStyles';

interface Props {
  techDocId: number;
  q?: string;
  phrases?: string[];
}

const BOX = 'max-h-[190px] overflow-auto whitespace-pre-wrap break-words rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-[12.5px] leading-[1.6] text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 v2:border-[var(--v2-line)] v2:bg-[var(--v2-sub)] v2:text-[var(--v2-text)]';
const CAP = `mb-1 mt-2 block text-[12px] font-semibold ${MUTED}`;
const NEEDS_TEXT = /\.(hwp|hwpx)$/i;

export function DocTextPreview({ techDocId, q, phrases }: Props) {
  const { data, status } = useDocText(techDocId);
  if (status === 'error' || status === 'missing') {
    return <p role="alert" className="text-[12.5px] text-red-700 dark:text-red-300">본문을 불러오지 못했습니다. [문서 열기]로 직접 확인하세요.</p>;
  }
  if (!data) return <p className={`text-[12.5px] ${MUTED}`}>본문을 불러오는 중…</p>;
  const texts = data.attachments.filter(a => a.has_text);
  const waiting = data.attachments.filter(a => !a.has_text && NEEDS_TEXT.test(a.original_name));
  const cut = <small className={`mt-1 block ${MUTED}`}>(앞부분만 보입니다. 전체는 파일을 열어 확인하세요)</small>;

  return (
    <div>
      {data.content_text && (
        <>
          <span className={CAP}>문서 본문</span>
          <div className={BOX}><HighlightText text={data.content_text} q={q} phrases={phrases} />{data.content_truncated && cut}</div>
        </>
      )}
      {texts.map(a => (
        <div key={a.id}>
          <span className={CAP}>{a.original_name}</span>
          <div className={BOX}><HighlightText text={a.text ?? ''} q={q} phrases={phrases} />{a.truncated && cut}</div>
        </div>
      ))}
      {waiting.map(a => (
        <p key={a.id} className={`mt-1.5 text-[12.5px] ${MUTED}`}>
          <b>{a.original_name}</b> — 본문 꺼내기 전. 이 hwp 는 아직 본문을 꺼내지 못했습니다. 파일을 열어 확인하세요. (꺼내기가 끝나면 여기와 찾기에 나옵니다)
        </p>
      ))}
      {!data.content_text && !texts.length && !waiting.length && <p className={`text-[12.5px] ${MUTED}`}>보여 줄 본문 글이 없습니다.</p>}
    </div>
  );
}
