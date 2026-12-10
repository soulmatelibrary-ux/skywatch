import { useState } from 'react';
import type { ChangeSetPrefill, ChangeSetSource } from '../types/changeSet';
import type { TechDocDetail } from '../types/techDoc';
import { draftFromPrefill, emptySetDraft, type FoundLines, type SetDraft } from '../utils/changeSetDraft';

/** 대표 문서가 바뀌면 다시 채우는 칸(근무자가 고친 칸은 덮지 않는다) */
const REFILL = ['doc_no', 'title', 'meeting_date', 'change_type'] as const;

interface Source {
  /** 대표(원본) 문서 — 없으면 문서 없이 */
  rep: number | null;
  /** 대표 문서 미리 채움·문서 목록을 다 읽었는지 */
  ready: boolean;
  prefill: ChangeSetPrefill | null;
  doc: TechDocDetail | null;
}

/** 새 변경 건 작성 값 + 대표 문서 미리 채움(작업 033): 처음 한 번 대표 문서로 채우고, [대표로]로 바꾸면
 *  손대지 않은 칸만 새 대표 기준으로 다시 채운다. startSource = 처음 출처(채울 때 정함, 대표를 바꿔도 그대로) */
export function useCreateDraft(src: Source, startSource: ChangeSetSource, hasDocs: boolean) {
  const [draft, setDraft] = useState<SetDraft>(() => emptySetDraft(startSource));
  const [found, setFound] = useState<FoundLines>({});
  /** 마지막으로 채운 대표 문서(undefined = 아직 안 채움) */
  const [filled, setFilled] = useState<number | null | undefined>(hasDocs ? undefined : null);
  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const [baseline, setBaseline] = useState(() => JSON.stringify(draft));
  const inited = filled !== undefined;

  if (src.ready && (src.rep !== filled) && (src.rep != null || !inited)) {
    const next = src.prefill ? draftFromPrefill(src.prefill) : { draft: { ...draft, title: src.doc?.title ?? '' }, found: {} as FoundLines };
    if (!inited) {
      const d = { ...next.draft, source: startSource };
      setDraft(d);
      setFound(next.found);
      setBaseline(JSON.stringify(d));
    } else {
      const keep: string[] = REFILL.filter(k => touched.has(k) && !!draft[k]);   // 고쳐서 값이 있는 칸만 그대로
      const merged: SetDraft = { ...draft };
      for (const k of REFILL) if (!keep.includes(k)) Object.assign(merged, { [k]: next.draft[k] });
      setDraft(merged);
      setFound({ ...Object.fromEntries(Object.entries(found).filter(([k]) => keep.includes(k))),
        ...Object.fromEntries(Object.entries(next.found).filter(([k]) => !keep.includes(k))) });
    }
    setFilled(src.rep);
  }

  const change = (patch: Partial<SetDraft>) => {
    setDraft(d => ({ ...d, ...patch }));
    setFound(f => Object.fromEntries(Object.entries(f).filter(([k]) => !(k in patch))));
    setTouched(t => new Set([...t, ...Object.keys(patch)]));
  };

  return { draft, found, change, inited, baseline };
}
