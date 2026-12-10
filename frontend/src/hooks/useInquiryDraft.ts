// 근무일지 카드 작성: 문의 분류를 고르면 함께 저장할 문의사항 칸을 미리 채운다 (작업 038)
import { useEffect, useState } from 'react';
import { inquiryApi } from '../services/api/inquiryApi';
import type { ShiftInquiryDraft } from '../types/shiftLog';
import { useLatestSwVersion } from './useLatestSwVersion';

const BLANK: ShiftInquiryDraft = {
  enabled: true, occurred_time: '', controller_sector: '', sw_version: '', category: '', pr_no: '', note: '',
};

/** 문의사항 시각 칸 형식 — 지금 UTC 시각 "0500z" */
export function utcNowZ(now = new Date()): string {
  return `${String(now.getUTCHours()).padStart(2, '0')}${String(now.getUTCMinutes()).padStart(2, '0')}z`;
}

/** active(문의 분류 선택)가 켜질 때 시각·발생버전을 비어 있는 칸에만 채우고 카테고리 추천 목록을 받는다. */
export function useInquiryDraft(active: boolean) {
  const [draft, setDraft] = useState<ShiftInquiryDraft>(BLANK);
  const [categories, setCategories] = useState<string[]>([]);
  useLatestSwVersion(active, v => setDraft(d => (d.sw_version ? d : { ...d, sw_version: v })));

  useEffect(() => {
    if (!active) return;
    let alive = true;
    // 문의 분류로 바꾼 순간의 시각을 기본값으로 (이미 적었으면 그대로)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft(d => (d.occurred_time ? d : { ...d, occurred_time: utcNowZ() }));
    inquiryApi.categories()
      .then(res => { if (alive) setCategories(res.data.data ?? []); })
      .catch(() => { /* 추천 목록이 없어도 직접 적을 수 있다 */ });
    return () => { alive = false; };
  }, [active]);

  const set = (patch: Partial<ShiftInquiryDraft>) => setDraft(d => ({ ...d, ...patch }));
  const reset = () => setDraft(BLANK);
  return { draft, set, reset, categories };
}
