// ① 올리기 ② 빈 칸만 ③ 배포일 (작업 024 2-2): 1년 보기 자리를 바꾸는 한 장. 대화상자 없음, 필수 입력 없음.
// 같은 번호(서버에 있거나 앞 줄)는 "붙임 제N호". 배포 문서는 배포일이 있어야 붙는다. 올린 뒤 1년 보기로(들어간 줄 펼침).
import { useEffect, useMemo, useRef, useState } from 'react';
import { useCommitteeUpload, isDeployKind, type UploadPreset } from '../../../hooks/useCommitteeUpload';
import { useDeployOptions } from '../../../hooks/useDeployQueries';
import { useFileDrop } from '../../../hooks/useFileDrop';
import { useUIStore } from '../../../store/uiStore';
import { noKey, noLabel } from '../../../utils/committeeNo';
import { addDays, md } from '../../../utils/deployStatus';
import { newPick, NO_PICK, pickReady, targetOf, type DatePick } from '../../../utils/deployPick';
import { pickFiles } from '../../../utils/pickFiles';
import { ChangeSetPaneHeader } from './ChangeSetPaneHeader';
import { UploadDeployLine, type DateChip } from './UploadDeployLine';
import { UploadFileRow } from './UploadFileRow';
import { BTN_SM, MUTED } from './csStyles';

interface Props {
  files: File[];
  preset?: UploadPreset;
  onClose: () => void;
  onDone: (deployIds: number[]) => void;
}

export function CommitteeUploadSheet({ files, preset, onClose, onDone }: Props) {
  const up = useCommitteeUpload(preset);
  const { data: options } = useDeployOptions();
  const addToast = useUIStore(s => s.addToast);
  const drop = useFileDrop(up.addFiles, up.busy);   // 올리는 중에는 더 받지 않는다(리뷰 F5)
  const started = useRef(false);
  const [chosen, setChosen] = useState<Set<string>>(() => new Set());
  const [pick, setPick] = useState<DatePick>(NO_PICK);
  const { addFiles, rows } = up;
  useEffect(() => { if (!started.current) { started.current = true; addFiles(files); } }, [addFiles, files]);

  const attachTo = useMemo(() => rows.map((r, i) => {
    if (isDeployKind(r.kind) || preset?.changeSetId) return null;
    if (r.read?.match && noKey(r.read.match.doc_no) === noKey(r.doc_no)) return noLabel(r.read.match.doc_no);
    const k = noKey(r.doc_no);
    return k && rows.slice(0, i).some(o => !isDeployKind(o.kind) && noKey(o.doc_no) === k) ? noLabel(r.doc_no) : null;
  }), [rows, preset?.changeSetId]);

  const chips = useMemo(() => {
    const groups = new Map<string, DateChip[]>();
    for (const r of rows) for (const d of r.read?.decisions ?? []) {
      const list = groups.get(d.place) ?? [];
      const add = (date: string | null, label: string) => {
        const key = `${d.place}|${date ?? ''}`;
        if (!list.some(c => c.key === key)) list.push({ key, place: d.place, date, label });
      };
      if (!d.date) add(null, '미정');
      else { add(d.date, md(d.date)); if (d.next_day) add(addDays(d.date, 1), `${md(addDays(d.date, 1))} 0시`); }
      groups.set(d.place, list);
    }
    return [...groups].map(([place, items]) => ({ place, items }));
  }, [rows]);
  const decisionText = rows.find(r => r.read?.decision_text)?.read?.decision_text ?? null;

  const picks: DatePick[] = [...chips.flatMap(g => g.items).filter(c => chosen.has(c.key)).map<DatePick>(c => {
    const hit = options?.deploys.find(o => o.applied_date === c.date && c.date && (o.place ?? '') === c.place);
    return hit ? { mode: 'existing', id: hit.id } : newPick(c.date ?? '', c.place);
  }), ...(pick.mode === 'none' ? [] : [pick])];
  const live = rows.filter(r => r.state !== 'bad');
  const needDate = !preset?.deploySetId && !picks.length && live.some(r => isDeployKind(r.kind));
  const ready = live.length > 0 && live.every(r => r.state !== 'reading' && r.state !== 'saving') && picks.every(pickReady);

  const submit = async () => {
    const res = await up.commitAll(targetOf(picks));
    if (res.error) { addToast(res.error, 'error'); return; }
    res.warnings.forEach(w => addToast(w, 'warning'));
    if (res.ok === res.total) { addToast(`${res.ok}개를 올렸습니다.`, 'success'); onDone(res.deployIds); }
    else addToast(`${res.total}개 중 ${res.ok}개를 올렸습니다.`, 'warning');
  };
  const cancel = () => { if (!up.busy) onClose(); };   // 확인창 없이 닫음(결정 7: 확인창은 묶음 삭제만)
  const more = async () => { const f = await pickFiles(); if (f.length) addFiles(f); };

  return (
    <>
      <ChangeSetPaneHeader back={{ label: '그만두기', onClick: cancel }} title="파일 올리기">
        <span className={`text-[12.5px] tabular-nums ${MUTED}`}>{live.length}개</span>
        <button type="button" disabled={up.busy} onClick={() => void more()} className={BTN_SM}>파일 더 고르기</button>
      </ChangeSetPaneHeader>
      <div {...drop.props} className={`flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-4 pb-5 pt-3 ${drop.over ? 'outline-2 -outline-offset-4 outline-dashed outline-blue-600 dark:outline-sky-400' : ''}`}>
        {rows.map((r, i) => (
          <UploadFileRow key={r.key} row={r} index={i} attachTo={attachTo[i]} busy={up.busy} committeeOnly={!!preset?.changeSetId}
            onPatch={p => up.patch(r.key, p)} onRemove={() => up.removeRow(r.key)} />
        ))}
        {!rows.length && <p className={`py-8 text-center text-[13px] ${MUTED}`}>올릴 파일이 없습니다. 파일을 이 칸에 놓거나 [파일 더 고르기]를 누르세요.</p>}
      </div>
      <UploadDeployLine presetLabel={preset?.label} chips={chips} chosen={chosen} options={options}
        onChip={k => setChosen(c => { const n = new Set(c); if (n.has(k)) n.delete(k); else n.add(k); return n; })}
        pick={pick} onPick={setPick} decisionText={decisionText}
        warn={needDate ? '배포 문서는 배포일이 있어야 붙습니다' : null} count={live.length}
        canSubmit={ready && !needDate} busy={up.busy} onCancel={cancel} onSubmit={() => void submit()} />
    </>
  );
}
