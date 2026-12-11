// SkyNet 키워드 알림 상자 (작업 040) — 상단 바 아래 높이 0 받침 안에서 오른쪽 위에 뜬다(막 없음, 뒤 화면 클릭 가능).
// 수집 한 번 = 스트립 하나(최신 위). 문서 줄 → 그룹웨어 원문 창, 게시글 줄 → 게시글 상세, 목록에서 보기 → SkyNet 목록 ?alert=.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useEscLayer } from '../../hooks/useEscLayer';
import { useSkynetAlertPrefs } from '../../hooks/useSkynetAlertPrefs';
import { useSkynetAlertPost } from '../../hooks/skynet/useSkynetAlertPost';
import { useSkynetAlerts } from '../../hooks/skynet/useSkynetAlerts';
import type { SkynetAlert, SkynetAlertItem } from '../../types/skynet';
import { openDoc } from '../../utils/skynetOpen';
import { XIcon } from '../icons';
import { V2_GHOST_BTN, V2_PANEL, V2_PANEL_HEAD } from '../common/v2Styles';
import { SkynetAlertStrip } from './SkynetAlertStrip';
import { SkynetAlertWinHint } from './SkynetAlertWinHint';
import { SkynetBoardDetailModal } from './SkynetBoardDetailModal';

const HEAD_BTN = `inline-flex h-[30px] shrink-0 items-center gap-[4px] rounded-lg border border-slate-300 bg-white text-[12px] font-semibold hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 ${V2_GHOST_BTN}`;

function SpeakerIcon({ off }: { off: boolean }) {
  return (
    <svg width={15} height={15} className="shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      {off ? <path d="m16 9 6 6m0-6-6 6" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />}
    </svg>
  );
}

export function SkynetAlertDock() {
  const { strips, closeAll, dismiss } = useSkynetAlerts();
  const prefs = useSkynetAlertPrefs();
  const post = useSkynetAlertPost();
  const navigate = useNavigate();
  const boxRef = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<{ id: number; top: number } | null>(null);
  const [seen, setSeen] = useState<Set<string>>(() => new Set());
  const [shown, setShown] = useState(false);
  const has = strips.length > 0;

  useEscLayer(() => closeAll(), has && !post.open, boxRef);
  // 처음 나타날 때만 160ms 투명도·위로 4px (움직임 줄이기면 없음)
  useEffect(() => {
    if (!has) return;
    const r = requestAnimationFrame(() => setShown(true));
    return () => { cancelAnimationFrame(r); setShown(false); };
  }, [has]);

  const top = strips[0]?.id;
  const expandedId = picked && picked.top === top ? picked.id : top;

  const goList = (a: SkynetAlert) => {
    dismiss(a.id);
    navigate(`/skynet/${a.kind === 'docs' ? 'dashboard' : 'board'}?alert=${a.id}`);
  };
  const openRow = (a: SkynetAlert, it: SkynetAlertItem, key: string) => {
    setSeen(prev => new Set(prev).add(key));
    if (a.kind === 'board') {
      if (it.atcl_id) void post.show(a.id, it.atcl_id);
    } else if (it.detail_url) openDoc(it.detail_url);
    else goList(a);
  };

  return (
    <>
      {has && (
        <div ref={boxRef} role="region" aria-label="SkyNet 키워드 알림"
          className={`absolute right-[16px] top-[8px] flex max-h-[calc(100vh-140px)] w-[360px] max-w-[calc(100%-32px)] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900 ${V2_PANEL} v2:shadow-[0_8px_24px_rgba(15,23,42,0.14)] motion-safe:transition-[opacity,transform] motion-safe:duration-150 ${shown ? 'translate-y-0 opacity-100' : '-translate-y-1 opacity-0'}`}>
          <div className={`flex min-h-[44px] shrink-0 items-center gap-[8px] border-b border-slate-100 pl-[12px] pr-[8px] dark:border-slate-700 ${V2_PANEL_HEAD} v2:border-[var(--v2-line-soft)]`}>
            <h2 className="flex-1 text-[14px] font-bold text-slate-800 dark:text-slate-100 v2:text-[var(--v2-text)]">SkyNet 키워드 알림</h2>
            <button type="button" onClick={prefs.toggleSound} aria-pressed={!prefs.soundOff}
              title={prefs.soundOff ? '이 PC 에서 문서 알림 소리를 켭니다' : '이 PC 에서 문서 알림 소리를 끕니다'}
              className={`${HEAD_BTN} px-[10px] ${prefs.soundOff ? 'text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]' : 'text-slate-700 dark:text-slate-200'}`}>
              <SpeakerIcon off={prefs.soundOff} />
              {prefs.soundOff ? '소리 꺼짐' : '소리 켜짐'}
            </button>
            <button type="button" onClick={closeAll} aria-label="알림 상자 닫기 — 이 PC 의 다른 창도 닫힙니다"
              title="알림 상자 닫기 — 이 PC 의 다른 창도 닫힙니다"
              className={`${HEAD_BTN} w-[30px] justify-center text-slate-700 dark:text-slate-200`}>
              <XIcon size={16} className="shrink-0" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {strips.map(a => (
              <SkynetAlertStrip key={a.id} alert={a} expanded={a.id === expandedId} seen={seen}
                onExpand={() => setPicked({ id: a.id, top: top ?? a.id })}
                onRow={(it, key) => openRow(a, it, key)} onGoList={() => goList(a)} />
            ))}
          </div>
          <SkynetAlertWinHint />
        </div>
      )}
      {/* 받침(z-45) 밖 body 에 — 기존 게시글 상세 창 그대로(막 있음, 근무자가 눌러서 연 창) */}
      {post.open && createPortal(
        <SkynetBoardDetailModal post={post.open.post} directUrl={post.open.directUrl} onClose={post.close} />, document.body)}
    </>
  );
}
