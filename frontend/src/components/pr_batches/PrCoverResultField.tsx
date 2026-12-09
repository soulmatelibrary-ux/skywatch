import { PrRichEditor } from './PrRichEditor';

export const COVER_LABEL = '첫 장 검증결과';
const PLACEHOLDER = '기존 버전과 변경 버전의 차이를 짧게 (표 붙여넣기 가능) — 비우면 시험결과 요약이 들어갑니다';

/** 글자·그림이 없으면 빈 칸(빈 표만 있어도) — PDF 의 is_filled 와 같은 기준. */
const isBlank = (html: string) => !/<img\b/i.test(html) && !html.replace(/<[^>]+>|&nbsp;|&#160;|\s/g, '');

interface Props {
  initialHtml: string;
  onChange: (html: string | null) => void;
  className?: string;
}

// 시험 확인서 첫 장 "시험항목 및 결과" 칸. 비우면 null 로 넘겨 PDF 가 시험결과 요약을 쓰게 한다.
export function PrCoverResultField({ initialHtml, onChange, className = '' }: Props) {
  return <div className={`text-[11.5px] font-semibold text-slate-700 dark:text-slate-300 ${className}`}>{COVER_LABEL}
    <PrRichEditor initialHtml={initialHtml} onChange={html => onChange(isBlank(html) ? null : html)}
      placeholder={PLACEHOLDER} minHeight={90} />
  </div>;
}
