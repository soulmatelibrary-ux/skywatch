/** 적응자료 변경 건(작업 014) 화면 공용 목록 — 대상 종류·출처·유형·심의·문서 역할·동작 */
import type { ChangeSetSource, ChangeType, DocRole, ReviewResult, RowAction } from '../types/changeSet';

/** 대상 종류 기본 목록(직접 입력도 됨). 묶음·요약 칩 순서도 이 순서 */
export const TARGET_KINDS = ['항로', '지점', 'SID', 'STAR', '접근', '공항', '활주로', '섹터·공역', '경보 파라미터', '코드테이블', '시스템 설정', '기타'];

/** 변경 줄 시스템(예전 값이 있는 줄에서만 보임, 작업 034). ADPS 는 없음(작업 036) */
export const SYSTEMS = ['FDP', 'RDP', 'FPCS'];

export const SOURCES: { key: ChangeSetSource; label: string; chip: string }[] = [
  { key: 'committee', label: '전산개발위', chip: '전산개발위' },
  { key: 'request', label: '요청부서 요청', chip: '요청' },
  { key: 'self', label: '자체 수정', chip: '자체' },
  { key: 'vendor', label: '제작사 수정본', chip: '제작사' },
];
export const sourceOf = (key: ChangeSetSource) => SOURCES.find(s => s.key === key) ?? SOURCES[0];

export const CHANGE_TYPES: ChangeType[] = ['개선요청', '긴급변경', '정기변경'];
export const REVIEW_RESULTS: ReviewResult[] = ['승인', '반려', '보류'];
export const DOC_ROLES: DocRole[] = ['원본', '검토자료', '수정내역', '결과문서', '기타', '심의요청', '심의결과'];

export const ACTIONS: Record<RowAction, { label: string; sign: string; cls: string }> = {
  add: { label: '추가', sign: '+', cls: 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300' },
  change: { label: '변경', sign: '~', cls: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300' },
  delete: { label: '삭제', sign: '−', cls: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300' },
};
export const ACTION_KEYS: RowAction[] = ['add', 'change', 'delete'];

export interface RowFormats { val: boolean; def: boolean; img: boolean; file: boolean }

/** 종류별 기본 내용 형식: 경보 파라미터·시스템 설정 = 값, 섹터·공역 = 정의+그림, 그 밖 = 정의 */
export function defaultFormats(kind: string): RowFormats {
  if (kind === '경보 파라미터' || kind === '시스템 설정') return { val: true, def: false, img: false, file: false };
  return { val: false, def: true, img: kind === '섹터·공역', file: false };
}

/** 종류 이름 정렬: 기본 목록 순 → 직접 쓴 종류(나온 순) */
export function sortKinds(kinds: string[]): string[] {
  const uniq = [...new Set(kinds)];
  return [...TARGET_KINDS.filter(k => uniq.includes(k)), ...uniq.filter(k => !TARGET_KINDS.includes(k))];
}
