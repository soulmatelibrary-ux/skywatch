// 찾은 말 형광펜 (2-3·2-14 B) — 두 테마 같은 칠(bg-amber-200) + 진한 글자(#0f172a). 띄어 쓴 말은 각각, 띄어쓰기 무시.
import { loosePattern, phrasePattern, searchTerms } from '../../../utils/searchTerms';

interface Props {
  text: string;
  /** 찾기 말(띄어 쓴 말마다) */
  q?: string;
  /** 글자 그대로 칠할 구절(미리 채운 값 등). q 가 없을 때만 */
  phrases?: string[];
}

export function HighlightText({ text, q, phrases }: Props) {
  const re = q ? loosePattern(searchTerms(q)) : phrasePattern(phrases ?? []);
  if (!re) return <>{text}</>;
  const parts = text.split(re);
  return <>{parts.map((p, i) => (i % 2 ? <mark key={i} className="rounded-[2px] bg-amber-200 px-[1px] text-[#0f172a]">{p}</mark> : p))}</>;
}
