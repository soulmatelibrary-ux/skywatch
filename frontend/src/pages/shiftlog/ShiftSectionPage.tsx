import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { SL_PAGE_BG, SL_SOFT_BTN } from '../../components/shiftlog/shiftStyles';

const TABS = [
  { label: '일지 쓰기', path: '/shift/write' },
  { label: '일지 보기', path: '/shift/read' },
  { label: '카드 검색', path: '/shift/explore' },
  { label: '이어지는 업무', path: '/shift/board' },
];

/** 신규 근무일지 — 기존 업무일지와 같은 데이터를 쓰는 새 화면 묶음. */
export function ShiftSectionPage() {
  const navigate = useNavigate();
  const isAdmin = useAuthStore(s => s.currentUser?.role === 'admin');
  const tabs = isAdmin ? [...TABS, { label: '과제 묶기', path: '/shift/merge' }] : TABS;
  return (
    <div className={`flex h-full flex-col overflow-hidden ${SL_PAGE_BG}`}>
      <div className="flex shrink-0 items-end gap-0 border-b border-slate-200/90 bg-white px-5 pt-1.5 dark:border-slate-700/85 dark:bg-[#0f172a] v2:border-[var(--v2-line)] v2:bg-[var(--v2-panel)] v2:px-4 v2:pt-0">
        <h1 className="mr-4 self-center pb-1 text-[15px] font-bold tracking-[-0.01em] text-slate-800 dark:text-slate-100 v2:hidden">
          근무일지
        </h1>
        {tabs.map(t => (
          <NavLink key={t.path} to={t.path}
            className={({ isActive }) => `whitespace-nowrap border-b-2 px-4 py-2 text-[13px] font-semibold transition v2:px-3.5 v2:pb-2.5 v2:pt-3 ${isActive
              ? 'border-blue-600 text-blue-600 dark:border-sky-400 dark:text-sky-400 v2:border-[var(--v2-accent)] v2:text-[var(--v2-accent)]'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 v2:font-medium v2:text-[var(--v2-muted)]'}`}>
            {t.label}
          </NavLink>
        ))}
        <span className="flex-1" />
        <button type="button" onClick={() => navigate('/logs')}
          className={`mb-1.5 v2:mb-2 ${SL_SOFT_BTN}`}>
          과거 업무일지 보기 ›
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        <Outlet />
      </div>
    </div>
  );
}
