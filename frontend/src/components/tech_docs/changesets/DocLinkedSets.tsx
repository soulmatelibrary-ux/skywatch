// 문서 상세 "묶인 변경 건 N": 메인화면 상세 서브 카드 스타일 통일. 작업 024: 이 문서가 근거인 배포 묶음 줄("적용 결과 · 01-16 인천ACC 배포")도
import { useState } from 'react';
import { useDocLinkedSets } from '../../../hooks/useDocLinkedSets';
import { useDocDeploys } from '../../../hooks/useDeployQueries';
import { md } from '../../../utils/deployStatus';
import { openDeploySetPopup } from '../../../utils/openChangeSetPopup';
import { useUIStore } from '../../../store/uiStore';
import { setLabel } from '../../../utils/changeSetFormat';
import { KindChip, SourceChip, StageMeter, VersionChip } from './ChangeSetChips';
import { SetPickDialog } from './SetPickDialog';
import { BOX, BTN_SM, MUTED, PRIMARY_SM, STRONG, SUB_BOX, TEXT } from './csStyles';

const DEPLOY_ROLE: Record<string, string> = { plan: '적용 계획', result: '적용 결과', confirm: '2주 확인', other: '기타' };

interface Props {
  docId: number;
  docTitle: string;
  onOpenSet: (id: number) => void;
  onCreateSet: (docId: number) => void;
}

export function DocLinkedSets({ docId, docTitle, onOpenSet, onCreateSet }: Props) {
  const { items, linkTo } = useDocLinkedSets(docId);
  const deploys = useDocDeploys(docId).data ?? [];
  const [picking, setPicking] = useState(false);
  const addToast = useUIStore(s => s.addToast);

  const link = async (setId: number, role: Parameters<typeof linkTo>[1]) => {
    const ok = await linkTo(setId, role);
    addToast(ok ? '변경 건에 연결했습니다.' : '연결하지 못했습니다. 다시 눌러 주세요.', ok ? 'success' : 'error');
    return ok;
  };

  return (
    <section aria-label="이 문서가 묶인 변경 건" className={`sw-print-hide mt-3 px-3.5 py-2.5 ${SUB_BOX}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="h-[7px] w-[7px] shrink-0 rounded-xs bg-blue-600 dark:bg-sky-400 v2:bg-[var(--v2-accent)]" />
        <h3 className={`text-[12.5px] font-bold ${STRONG}`}>묶인 변경 건</h3>
        {items && items.length > 0 && (
          <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-bold tabular-nums text-slate-700 dark:bg-slate-700 dark:text-slate-200">
            {items.length}
          </span>
        )}
        <span className="flex-1" />
        <button type="button" onClick={() => setPicking(true)} className={BTN_SM}>기존 건에 연결</button>
        <button type="button" onClick={() => onCreateSet(docId)} className={PRIMARY_SM}>이 문서로 변경 건 만들기</button>
      </div>
      {items && items.length > 0 ? (
        <ul className="mt-2 flex flex-col gap-1.5">
          {items.map(s => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onOpenSet(s.id)}
                className={`flex w-full flex-wrap items-center gap-2 px-3 py-1.5 text-left text-[12.5px] transition hover:border-blue-300 hover:bg-blue-50/30 dark:hover:border-sky-400/50 dark:hover:bg-slate-800/70 ${BOX} ${TEXT}`}
              >
                <KindChip text={s.role} />
                <SourceChip source={s.source} />
                <b className={`tabular-nums ${STRONG}`}>{setLabel(s)}</b>
                <span className="min-w-0 flex-1 truncate">{s.title}</span>
                <StageMeter stages={s.stages} />
                <VersionChip version={s.adapt_version} />
              </button>
            </li>
          ))}
        </ul>
      ) : items && (
        <p className={`mt-1.5 text-[12px] ${MUTED}`}>아직 어느 변경 건에도 묶이지 않았습니다. 심의결과·수정내역 문서라면 변경 건을 만들거나 기존 건에 연결하세요.</p>
      )}
      {deploys.length > 0 && (
        <ul className="mt-1.5 flex flex-col gap-1.5" aria-label="이 문서가 근거인 배포 묶음">
          {deploys.map(x => (
            <li key={`${x.id}-${x.role}`}>
              <button type="button" onClick={() => openDeploySetPopup(x.id)}
                className={`flex w-full flex-wrap items-center gap-2 px-3 py-1.5 text-left text-[12.5px] transition hover:border-blue-300 hover:bg-blue-50/30 dark:hover:border-sky-400/50 dark:hover:bg-slate-800/70 ${BOX} ${TEXT}`}>
                <KindChip text={DEPLOY_ROLE[x.role] ?? x.role} />
                <span className="min-w-0 flex-1 truncate tabular-nums">{x.applied_date ? md(x.applied_date) : '배포일 미정'} {x.name} 배포</span>
                <span className={`text-[12px] ${MUTED}`}>{x.kind_label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {picking && (
        <SetPickDialog docId={docId} docTitle={docTitle} excludeIds={(items ?? []).map(s => s.id)} onClose={() => setPicking(false)} onLink={link} />
      )}
    </section>
  );
}
