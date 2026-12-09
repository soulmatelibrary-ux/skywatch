import { useEffect, useState } from 'react';
import { RadarShowcase } from '../components/auth/RadarShowcase';
import { SkywatchBrandIcon } from '../components/common/SkywatchBrandIcon';
import { AlertIcon, LockIcon, MoonIcon, SunIcon, UserIcon } from '../components/icons';
import { useLogin } from '../hooks/useLogin';
import { useUIStore } from '../store/uiStore';

export function LoginPage() {
  const { loginId, setLoginId, password, setPassword, error, isLoading, login } = useLogin();
  const { theme, toggleTheme } = useUIStore();
  const [showPw, setShowPw] = useState(false);
  const [capsOn, setCapsOn] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  const checkCaps = (e: React.KeyboardEvent<HTMLInputElement>) => {
    setCapsOn(e.getModifierState('CapsLock'));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login();
  };

  return (
    <div className="login-screen min-h-screen bg-[#f3f6fb] text-slate-900 dark:bg-[#050d19] dark:text-slate-100">
      <div className="grid min-h-screen lg:grid-cols-[1.16fr_0.84fr]">
        <RadarShowcase />

        {/* 우측 로그인 영역 — 라이트/다크 모두 자연스러운 배경과 대비 유지 */}
        <div className="relative flex flex-col justify-between overflow-hidden px-[20px] py-[24px] sm:px-[36px]">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(29,78,216,0.07),transparent_58%)] dark:bg-[radial-gradient(circle_at_50%_0%,rgba(56,189,248,0.09),transparent_58%)]" />

          {/* 상단 바: 모바일용 로고 + 테마 전환 */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-[10px] lg:invisible">
              <SkywatchBrandIcon size={32} />
              <span className="text-[14px] font-extrabold tracking-[0.18em] text-slate-900 dark:text-white">SKYWATCH</span>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
              className="inline-flex h-[34px] items-center gap-[7px] rounded-full border border-slate-300/90 bg-white/90 px-[13px] text-[12px] font-semibold text-slate-700 shadow-xs transition hover:border-slate-400 hover:bg-white dark:border-slate-700/90 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800/90"
            >
              {theme === 'dark' ? <SunIcon size={14} className="text-amber-300" /> : <MoonIcon size={14} className="text-slate-600" />}
              <span>{theme === 'dark' ? '라이트' : '다크'}</span>
            </button>
          </div>

          {/* 중앙 로그인 카드 */}
          <main className="relative z-10 mx-auto my-[20px] w-full max-w-[420px]">
            <div className="relative overflow-hidden rounded-[20px] border border-slate-200/95 bg-white px-[30px] py-[32px] shadow-[0_1px_2px_rgba(15,23,42,0.04),0_22px_54px_-18px_rgba(15,23,42,0.12)] dark:border-slate-800/95 dark:bg-[#0b1524]/92 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_28px_70px_-24px_rgba(0,0,0,0.78)] sm:px-[34px] sm:py-[36px]">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-sky-500 via-[#1d4ed8] to-indigo-500 dark:from-sky-400 dark:via-blue-500 dark:to-indigo-400" />

              <div className="mb-[26px]">
                <div className="inline-flex items-center gap-[7px] rounded-full border border-blue-200/90 bg-blue-50/90 px-[10px] py-[3px] text-[11px] font-bold tracking-[0.14em] text-blue-700 dark:border-sky-400/25 dark:bg-sky-500/10 dark:text-sky-300">
                  <span className="h-[5px] w-[5px] rounded-full bg-blue-600 dark:bg-sky-300" />
                  <span>SKYWATCH PORTAL</span>
                </div>
                <h1 className="mt-[14px] text-[26px] font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white leading-snug">
                  시스템 로그인
                </h1>
                <p className="mt-[6px] text-[13.5px] leading-[1.55] text-slate-600 dark:text-slate-300">
                  관제시스템 유지보수 일지, 버전 검증 및 알림 통합 관리
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-[16px]">
                <div>
                  <label htmlFor="sw-login-id" className="mb-[6px] block text-[13px] font-semibold text-slate-700 dark:text-slate-200">
                    사번
                  </label>
                  <div className="group relative flex items-center">
                    <span className="pointer-events-none absolute left-[14px] text-slate-500 transition-colors group-focus-within:text-blue-700 dark:text-slate-400 dark:group-focus-within:text-sky-300">
                      <UserIcon size={17} />
                    </span>
                    <input
                      id="sw-login-id"
                      type="text"
                      inputMode="numeric"
                      placeholder="사번 입력 (예: 24001)"
                      value={loginId}
                      onChange={e => setLoginId(e.target.value)}
                      autoComplete="username"
                      autoFocus
                      className="h-[46px] w-full rounded-[11px] border border-slate-300/95 bg-white pl-[41px] pr-[14px] font-mono text-[15px] tabular-nums text-slate-900 placeholder:font-sans placeholder:text-[13.5px] placeholder:text-slate-500 outline-none transition focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15 dark:border-slate-700/95 dark:bg-[#07101d] dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-[6px] flex items-center justify-between">
                    <label htmlFor="sw-login-pw" className="block text-[13px] font-semibold text-slate-700 dark:text-slate-200">
                      비밀번호
                    </label>
                    {capsOn && (
                      <span className="rounded-[5px] bg-amber-100 px-[7px] py-[1px] text-[11px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                        Caps Lock 켜짐
                      </span>
                    )}
                  </div>
                  <div className="group relative flex items-center">
                    <span className="pointer-events-none absolute left-[14px] text-slate-500 transition-colors group-focus-within:text-blue-700 dark:text-slate-400 dark:group-focus-within:text-sky-300">
                      <LockIcon size={17} />
                    </span>
                    <input
                      id="sw-login-pw"
                      type={showPw ? 'text' : 'password'}
                      placeholder="비밀번호 입력"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      onKeyDown={checkCaps}
                      onKeyUp={checkCaps}
                      onBlur={() => setCapsOn(false)}
                      autoComplete="current-password"
                      className="h-[46px] w-full rounded-[11px] border border-slate-300/95 bg-white pl-[41px] pr-[44px] text-[15px] text-slate-900 placeholder:text-[13.5px] placeholder:text-slate-500 outline-none transition focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15 dark:border-slate-700/95 dark:bg-[#07101d] dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw(v => !v)}
                      aria-label={showPw ? '비밀번호 숨기기' : '비밀번호 보기'}
                      title={showPw ? '비밀번호 숨기기' : '비밀번호 보기'}
                      className="absolute right-[10px] grid h-[30px] w-[30px] place-items-center rounded-[7px] text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      {showPw ? (
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <div role="alert" className="flex items-center gap-[9px] rounded-[11px] border border-rose-200 bg-rose-50 px-[13px] py-[10px] text-[13px] font-medium text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/10 dark:text-rose-300">
                    <AlertIcon size={16} className="shrink-0 text-rose-600 dark:text-rose-300" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="group mt-[4px] inline-flex h-[46px] w-full items-center justify-center gap-[8px] rounded-[11px] bg-[#1d4ed8] px-[18px] text-[14.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_10px_24px_-8px_rgba(29,78,216,0.55)] transition hover:bg-[#1e40af] active:scale-[0.995] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#2563eb] dark:hover:bg-[#3b82f6]"
                >
                  {isLoading ? (
                    <>
                      <span className="h-[15px] w-[15px] animate-spin rounded-full border-2 border-white/35 border-t-white" />
                      <span>인증 확인 중...</span>
                    </>
                  ) : (
                    <>
                      <span>시스템 로그인</span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="transition-transform group-hover:translate-x-[2px]">
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    </>
                  )}
                </button>
              </form>

              <div className="mt-[24px] flex items-center justify-between border-t border-slate-200/85 pt-[16px] dark:border-slate-800/90">
                <span className="text-[12.5px] font-semibold tracking-[0.08em] text-slate-700 dark:text-slate-200">한국공항공사</span>
                <span className="text-[12px] text-slate-500 dark:text-slate-400">관제시스템 내부망 전용</span>
              </div>
            </div>
          </main>

          {/* 하단 여백 균형용 푸터 */}
          <div className="relative z-10 text-center text-[11.5px] text-slate-600 dark:text-slate-400">
            계정 문의 및 비밀번호 초기화는 시스템 관리 근무자에게 요청하세요.
          </div>
        </div>
      </div>
    </div>
  );
}
