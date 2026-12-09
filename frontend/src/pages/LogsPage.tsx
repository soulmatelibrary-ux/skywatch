import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogsRefreshContext } from '../context/LogsRefreshContext';

const TABS = [
  { label: '업무일지 조회', path: '/logs' },
] as const;

export function LogsPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [refreshKey, setRefreshKey] = useState(0);

  function handleTabClick(tabPath: string, isActive: boolean) {
    if (isActive) {
      setRefreshKey(k => k + 1);
    } else {
      navigate(tabPath);
    }
  }

  return (
    <LogsRefreshContext.Provider value={refreshKey}>
      <div className="h-full overflow-hidden flex flex-col">
        {/* 새 화면은 상단 바에 제목과 같은 버튼들이 있어 이 줄을 숨긴다 (TopBarV2) */}
        <div className="shrink-0 flex gap-0 px-6 pt-2 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f172a] v2:hidden">
          {TABS.map(tab => {
            const isActive = tab.path === '/logs'
              ? pathname === '/logs' || pathname === '/logs/'
              : pathname.startsWith(tab.path);
            return (
              <button
                key={tab.path}
                onClick={() => handleTabClick(tab.path, isActive)}
                className={`px-5 py-2 text-[13px] font-semibold border-b-2 transition whitespace-nowrap ${
                  isActive
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          <span className="flex-1" />
          <div className="flex items-center gap-2 py-1.5">
            <button
              onClick={() => navigate('/shift/explore')}
              className="inline-flex h-[30px] min-w-[82px] items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-[12px] font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-sky-400/40 dark:hover:text-sky-300"
            >
              카드 검색
            </button>
            <button
              onClick={() => navigate('/shift/board')}
              className="inline-flex h-[30px] min-w-[94px] items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-[12px] font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-sky-400/40 dark:hover:text-sky-300"
            >
              이어지는 업무
            </button>
            <button
              onClick={() => navigate('/shift/write')}
              className="inline-flex h-[30px] min-w-[106px] items-center justify-center rounded-lg border border-blue-200 bg-blue-50/75 px-3 text-[12px] font-semibold text-blue-700 transition hover:bg-blue-100/80 dark:border-sky-400/35 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
            >
              근무일지 작성 ›
            </button>
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden">
          <Outlet />
        </div>
      </div>
    </LogsRefreshContext.Provider>
  );
}
