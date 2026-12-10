/** 여러 문서로 변경 건 만들기(작업 033) — 문서 이름·분류로 역할 추정, 대표 문서 고르기. 추정은 기본값일 뿐 근무자가 줄마다 고친다. */
import type { DocRole } from '../types/changeSet';

const norm = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, '');

function byText(t: string): DocRole {
  if (t.includes('심의결과')) return '심의결과';
  if (t.includes('심의요청')) return '심의요청';
  if (t.includes('검토')) return '검토자료';
  if (t.includes('수정내역') || t.includes('변경내역')) return '수정내역';
  if (t.includes('결과')) return '결과문서';
  return '기타';
}

/** 이름 먼저, 이름으로 모르면 분류 이름으로. 띄어쓰기는 무시("심의 결과" = "심의결과") */
export function guessRole(title: string | null, categoryName: string): DocRole {
  const r = byText(norm(title));
  return r !== '기타' ? r : byText(norm(categoryName));
}

/** 대표 문서: 이름에 "심의결과"가 든 문서, 없으면 처음 고른 문서(찾지 못한 문서는 빼고) */
export function pickRep(docs: { id: number; title: string | null; missing: boolean }[]): number | null {
  const live = docs.filter(d => !d.missing);
  return (live.find(d => norm(d.title).includes('심의결과')) ?? live[0])?.id ?? null;
}

/** 심의 문서(심의결과·심의요청)가 끼어 있으면 출처 기본값 = 전산개발위 */
export const isCommitteeRole = (r: DocRole) => r === '심의결과' || r === '심의요청';
