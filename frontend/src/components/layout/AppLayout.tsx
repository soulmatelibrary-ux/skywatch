import { useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { NoticeTickerBanner } from './NoticeTickerBanner';
import { RouteOutlet } from './RouteOutlet';
import { AppShellV2 } from './v2/AppShellV2';
import { NavGuardProvider } from './NavGuardProvider';
import { ReleaseNotesPopup } from './ReleaseNotesPopup';
import { ToastContainer } from '../common/Toast';
import { LogReferencePanelPopup } from '../logs/LogReferencePanelPopup';
import { IdleFxLayer } from '../fx/IdleFxLayer';
import { SkynetAlertDock } from '../skynet/SkynetAlertDock';
import { useNotifInit } from '../../hooks/useNotifications';
import { useUIStore } from '../../store/uiStore';

/** 기존 화면 틀 — 공지 띠 + 펼침 사이드바 + 상단 바 */
function ClassicShell() {
  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#FAFAF8] dark:bg-[#0f172a]">
      {/* 공지 티커 — data-notice-bar(contents, 배치 영향 없음): 자리 비움 효과가 이 줄 위에서는 옅게 그린다 (작업 031) */}
      <div data-notice-bar className="contents"><NoticeTickerBanner /></div>

      {/* 본체: 사이드바 + 콘텐츠 */}
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />

        {/* 메인 콘텐츠 */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <TopBar />
          {/* SkyNet 키워드 알림 상자 받침 — 높이 0, 상자만 오른쪽 위에 뜬다 (작업 040) */}
          <div className="relative z-[45] h-0"><SkynetAlertDock /></div>
          <main className="flex-1 min-h-0 overflow-y-auto">
            <RouteOutlet />
          </main>
        </div>
      </div>
    </div>
  );
}

/** 주소는 그대로 두고 바깥 틀만 기존/새 화면 중 사용자가 고른 것으로 그린다 */
export function AppLayout() {
  useNotifInit();
  const { theme, uiVersion, referencePanelOpen, referenceEditor, closeReferencePanel } = useUIStore();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  return (
    <NavGuardProvider>
      {uiVersion === 'v2' ? <AppShellV2 /> : <ClassicShell />}

      {/* 변경 내역(패치 공지) — 안 본 최신 공지가 있으면 로그인 후 한 번 */}
      <ReleaseNotesPopup />

      {/* 기념일 당일 자리 비움 화면 효과 — 메인 창만(보기·작성 팝업은 이 틀 밖), 나올 때만 붙음 (작업 031) */}
      <IdleFxLayer />

      {/* 전역 토스트 */}
      <ToastContainer />

      {/* 참고일지 팝업 — 업무일지와 독립적으로 동작 */}
      {referencePanelOpen && (
        <LogReferencePanelPopup editor={referenceEditor} onClose={closeReferencePanel} />
      )}
    </NavGuardProvider>
  );
}
