// 적응자료 버전 모아 보기: 메인화면 상세 헤더·안내 상자 스타일 통일 (border-l-4 제거)
import { useEffect } from 'react';
import { useVersionSummary } from '../../../hooks/useChangeSetQueries';
import { useChangeSetExcel } from '../../../hooks/useChangeSetExcel';
import { dshort, setLabel } from '../../../utils/changeSetFormat';
import { openPrBatch } from '../../../utils/openChangeSetPopup';
import { setWindowTitle } from '../../../utils/popupGeometry';
import { ChangeRowGroups } from './ChangeRowGroups';
import { SourceChip, StageMeter } from './ChangeSetChips';
import { ChangeSetPaneHeader } from './ChangeSetPaneHeader';
import { PaneMessage } from './PaneMessage';
import { StageSection } from './StageSection';
import { BOX, BTN_SM, EMPTY_BOX, LINK, MUTED, STRONG, SUB_BOX, TEXT, CLOSE_LABEL } from './csStyles';

interface Props {
  version: string;
  back: { label: string; onClick: () => void } | null;
  onOpenSet: (id: number) => void;
  onOpenTarget: (kind: string, name: string) => void;
}

const ITEM = `flex flex-wrap items-center gap-x-2.5 gap-y-1.5 px-3 py-2 text-left text-[13px] transition hover:border-blue-300 hover:bg-blue-50/30 dark:hover:border-sky-400/50 dark:hover:bg-slate-800/70 v2:hover:bg-[var(--v2-hover)] ${BOX} ${TEXT}`;

export function VersionSummary({ version, back, onOpenSet, onOpenTarget }: Props) {
  const { data: v, status, reload } = useVersionSummary(version);
  const excel = useChangeSetExcel();
  useEffect(() => { setWindowTitle(`적응자료 버전 · ${version}`); }, [version]);

  let body;
  if (status === 'missing') {
    body = <PaneMessage title={`"${version}"에 들어간 변경 건이 없습니다.`} text="건의 결과배포에서 적응자료 버전을 바꾸었거나 건이 지워졌을 수 있습니다." />;
  } else if (status === 'error') {
    body = <PaneMessage error title="버전 모아 보기를 불러오지 못했습니다." text="서버 연결을 확인한 뒤 다시 불러오세요." action={{ label: '다시 불러오기', onClick: reload }} />;
  } else if (!v) {
    body = <PaneMessage title="불러오는 중…" />;
  } else {
    const byId = new Map(v.rows.map(r => [r.id, r]));
    const batchId = v.base_batch_id;
    body = (
      <div className="@container min-h-0 flex-1 overflow-y-auto px-5 pb-10 pt-4 text-[14px]">
        <div className="mb-1 flex items-center gap-1.5">
          <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11.5px] font-bold text-blue-700 dark:bg-sky-500/15 dark:text-sky-300">적응자료 버전</span>
        </div>
        <h2 className={`text-[18px] font-bold tabular-nums ${STRONG}`}>{v.adapt_version}</h2>
        <div className={`mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 px-3.5 py-2 text-[12.5px] ${SUB_BOX} ${MUTED}`}>
          <span>베이스 <b className={`font-medium ${TEXT}`}>{v.base_versions.join(', ') || '—'}</b>
            {batchId != null && <button type="button" onClick={() => openPrBatch(batchId)} className={`${LINK} ml-2`}>PR 버전 검증 열기</button>}</span>
          <span>적용일 <b className={`font-medium tabular-nums ${TEXT}`}>{v.applied_dates.length ? v.applied_dates.map(dshort).join(', ') : '—'}</b></span>
          <span>건 <b className={`font-semibold tabular-nums ${TEXT}`}>{v.sets.length}</b></span>
          <span>변경 <b className={`font-semibold tabular-nums ${TEXT}`}>{v.rows.length}</b>줄</span>
        </div>
        {v.base_changes.map(b => (
          <div key={b.id} className={`mt-2.5 rounded-xl border border-blue-200/90 bg-blue-50/60 px-3.5 py-2 text-[12.5px] dark:border-sky-400/35 dark:bg-sky-500/10 v2:rounded-md v2:border-[var(--v2-accent)] v2:bg-[var(--v2-accent-soft)] ${TEXT}`}>
            이 버전에서 베이스가 바뀌었습니다: <b>{b.previous_version ?? '이전 베이스'} → {b.base_version ?? '—'}</b>.{' '}
            <button type="button" onClick={() => onOpenSet(b.id)} className={LINK}>베이스 변경 건 보기</button>
          </div>
        ))}
        <StageSection title="이 버전에 들어간 변경 줄">
          {v.rows.length ? (
            <ChangeRowGroups rows={v.rows} onOpenTarget={onOpenTarget}
              evidence={row => { const r = byId.get(row.id); return r ? { label: setLabel(r.set), onClick: () => onOpenSet(r.set.id) } : null; }} />
          ) : <div className={EMPTY_BOX}>이 버전에 적힌 변경 줄이 없습니다.</div>}
        </StageSection>
        <StageSection title={`건 ${v.sets.length}`}>
          <div className="flex flex-col gap-1.5">
            {v.sets.map(s => (
              <button key={s.id} type="button" onClick={() => onOpenSet(s.id)} className={ITEM}>
                <SourceChip source={s.source} />
                <span className="font-bold tabular-nums text-blue-700 dark:text-sky-300 v2:text-[var(--v2-accent)]">{setLabel(s)}</span>
                <span className={`min-w-0 flex-1 font-semibold ${STRONG}`}>{s.title}</span>
                <StageMeter stages={s.stages} />
                <span className={`tabular-nums ${MUTED}`}>{s.row_count}줄</span>
              </button>
            ))}
          </div>
        </StageSection>
      </div>
    );
  }

  return (
    <>
      <ChangeSetPaneHeader back={back} title={back && back.label !== CLOSE_LABEL ? undefined : '적응자료 버전 모아 보기'}>
        {v && (
          <button type="button" disabled={excel.busy} onClick={() => void excel.versionExcel(version)} className={BTN_SM}>
            {excel.busy ? '만드는 중…' : '엑셀로 내려받기'}
          </button>
        )}
      </ChangeSetPaneHeader>
      {body}
    </>
  );
}
