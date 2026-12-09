// 건 자세히 "배포" 절 몸통 (작업 024 2-5): 담긴 묶음 줄 · 의결 문장에서 찾은 장소(묶음 없음) · 예전 기록(014, 읽기만 + 누를 때만 옮기기) · [배포 없음].
// 한 건이 여러 묶음(결정 1)이면 줄이 여럿. 배포 없음·빼기는 확인창 없이 되돌리기 알림(결정 7).
import { useEffect, useState } from 'react';
import type { ChangeSetDetail } from '../../../types/changeSet';
import { useDeployActions } from '../../../hooks/useDeployActions';
import { useDeployOptions } from '../../../hooks/useDeployQueries';
import { useUndoNotice } from '../../../hooks/useUndoNotice';
import { md } from '../../../utils/deployStatus';
import { newPick, NO_PICK, pickReady, targetOf, type DatePick } from '../../../utils/deployPick';
import { DeployDatePicker } from './DeployDatePicker';
import { DeployStatusBadge } from './DeployChips';
import { UndoToast } from './UndoToast';
import { BOX, LINK, MUTED, PRIMARY_SM, STRONG, TEXT } from './csStyles';

interface Props {
  d: ChangeSetDetail;
  onOpenDeploy: (id: number) => void;
  /** 배포 쪽이 바뀌면(이 창·다른 창) 건 자세히를 다시 읽는다 */
  onChanged: () => void;
  /** 예전 기록의 적응자료 버전 → 버전 모아 보기 */
  onOpenVersion?: (version: string) => void;
}

const ROW = 'flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-b border-slate-100 px-2.5 py-2 text-[13px] last:border-b-0 dark:border-slate-800 v2:border-[var(--v2-line-soft)]';

export function ChangeSetDeployLinks({ d, onOpenDeploy, onChanged, onOpenVersion }: Props) {
  const undo = useUndoNotice();
  const act = useDeployActions(undo);
  const [adding, setAdding] = useState<string | null>(null);
  const [pick, setPick] = useState<DatePick>(NO_PICK);
  const [busy, setBusy] = useState(false);
  const { data: options } = useDeployOptions(adding != null);
  const open = (key: string, place = '') => { setAdding(adding === key ? null : key); setPick(place ? newPick('', place) : NO_PICK); };
  const add = async () => {
    setBusy(true);
    const t = targetOf([pick]);
    const ok = t.ids.length ? !!(await act.addItems(t.ids[0], [d.id])) : !!(await act.create({ ...t.creates[0], change_set_ids: [d.id] }));
    setBusy(false);
    if (ok) setAdding(null);
  };
  const picker = (key: string) => adding === key && (
    <span className="flex basis-full flex-wrap items-center gap-2 pt-1">
      <DeployDatePicker options={options} value={pick} onChange={setPick} />
      <button type="button" disabled={!pickReady(pick) || busy} onClick={() => void add()} className={PRIMARY_SM}>{busy ? '넣는 중…' : '배포일 넣기'}</button>
    </span>
  );
  const lg = d.legacy;
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return undefined;
    const ch = new BroadcastChannel('skywatch-change-set');
    ch.onmessage = () => onChanged();
    return () => ch.close();
  }, [onChanged]);

  return (
    <>
      <div className={BOX}>
        {d.deploys.map(x => (
          <div key={x.id} className={ROW}>
            <span className={`min-w-[90px] font-semibold ${STRONG}`}>{x.item_place || x.place || x.name || '—'}</span>
            <span className={`tabular-nums ${TEXT}`}>{x.applied_date ?? '배포일 미정'}</span>
            <DeployStatusBadge s={x} />
            <span className="flex-1" />
            <button type="button" onClick={() => onOpenDeploy(x.id ?? 0)} className={LINK}>열기</button>
          </div>
        ))}
        {d.decision_places.map(p => (
          <div key={p.place} className={ROW} title={p.text}>
            <span className={`min-w-[90px] font-semibold ${STRONG}`}>{p.place}</span>
            <span className={MUTED}>배포일 없음{p.date ? ` · 문서 ${md(p.date)}${p.next_day ? ' 24:00 이후' : ''}` : ''}</span>
            <span className="flex-1" />
            <button type="button" aria-expanded={adding === p.place} onClick={() => open(p.place, p.place)} className={LINK}>＋ 배포일</button>
            {picker(p.place)}
          </div>
        ))}
        {lg && (
          <div className={ROW}>
            <DeployStatusBadge s={{ status: 'legacy', due_date: null, days_left: null }} />
            <span className={`tabular-nums ${TEXT}`}>{lg.applied_date ?? '적용일 없음'}</span>
            {lg.adapt_version && (onOpenVersion
              ? <button type="button" onClick={() => onOpenVersion(lg.adapt_version ?? '')} className={LINK}>{lg.adapt_version}</button>
              : <span className={TEXT}>{lg.adapt_version}</span>)}
            {lg.base_version && <span className={TEXT}>{lg.base_version}</span>}
            <span className="flex-1" />
            {lg.moved_at ? <span className={`text-[12px] ${MUTED}`}>배포 묶음으로 옮김</span>
              : lg.applied_date && <button type="button" disabled={busy} className={`${LINK} disabled:opacity-50`}
                onClick={async () => { setBusy(true); const to = await act.legacyMove(d.id); setBusy(false); if (to) onOpenDeploy(to); }}>
                {busy ? '옮기는 중…' : '묶음으로 옮기기'}</button>}
          </div>
        )}
        {!d.deploys.length && !d.decision_places.length && !lg && (
          <div className={ROW}><span className={MUTED}>{d.no_deploy_at ? `배포 없음 · ${md(d.no_deploy_at)} ${d.no_deploy_name ?? ''}` : '배포일 없음'}</span></div>
        )}
        <div className={ROW}>
          <button type="button" aria-expanded={adding === '*'} onClick={() => open('*')} className={LINK}>＋ 배포일</button>
          {d.no_deploy_at
            ? <button type="button" onClick={() => void act.noDeploy(d.id, false)} className={LINK}>배포 없음 표시 풀기</button>
            : !d.deploys.length && <button type="button" onClick={() => void act.noDeploy(d.id)} className={LINK}>배포 없음</button>}
          {picker('*')}
        </div>
      </div>
      <UndoToast api={undo} />
    </>
  );
}
