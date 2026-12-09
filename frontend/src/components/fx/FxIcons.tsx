// 날씨·기념일 아이콘 (작업 018) — 외부 리소스 없는 SVG. 그래픽이라 대비는 3:1 기준(라이트 700단계 / 다크 밝은 색).
import { useId, type ReactNode } from 'react';
import { flagSvg } from '../../utils/fx/fxFlag';
import { pouchSvg } from '../../utils/fx/fxPouch';

const CL = 'M7 14h10a3.6 3.6 0 0 0 .5-7.2A5 5 0 0 0 7.9 6 3.5 3.5 0 0 0 7 14z';

const PATHS: Record<string, ReactNode> = {
  clear: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" /></>,
  clouds: <><path d="M8.5 4.5v1.4M3.6 9.4H5M5 5.9l1 1M12 6.9l1-1" /><path d="M5.4 11.4a3.5 3.5 0 0 1 6.3-3.2" /><path d="M9 19h8a3.5 3.5 0 0 0 .4-7 4.8 4.8 0 0 0-9.2 1.3A2.9 2.9 0 0 0 9 19z" /></>,
  overcast: <><path d="M6 18h9.5a3.6 3.6 0 0 0 .5-7.2 5 5 0 0 0-9.6 1.2A3 3 0 0 0 6 18z" /><path d="M17.8 14.6a3 3 0 0 0 1.7-5.4 4 4 0 0 0-5.6-2.6" /></>,
  rain: <><path d={CL} /><path d="M8.5 17l-1 3M12.5 17l-1 3M16.5 17l-1 3" /></>,
  snow: <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 6.5l2.5-2M9.5 19.5 12 17.5l2.5 2" />,
  fog: <><path d="M6.5 10.5a5.5 5.5 0 0 1 10.6-1.6" /><path d="M3 13.5h18M5 17h14M8 20.5h8" /></>,
  dust: <><circle cx="12" cy="12" r="7.5" strokeDasharray="2 2.6" /><circle cx="9.5" cy="10.5" r="1" fill="currentColor" /><circle cx="14.2" cy="13.5" r="1" fill="currentColor" /><circle cx="12.5" cy="8.6" r=".7" fill="currentColor" /></>,
  wind: <><path d="M3 9h11a2.8 2.8 0 1 0-2.8-2.8" /><path d="M3 13.5h15a3 3 0 1 1-3 3" /><path d="M3 18h6" /></>,
  storm: <><path d={CL} /><path d="M12.5 14.5 10 18.5h3.5L11 22" /></>,
  newyear: <><path d="M3 17h18M6.5 17a5.5 5.5 0 0 1 11 0" /><path d="M12 6.5V9M5.5 10l1.6 1.4M18.5 10l-1.6 1.4M8 20.5h8" /></>,
  children: <><path d="M12 3.5c-3.3 0-5.5 2.6-5.5 5.7 0 3.6 3 6.3 5.5 6.3s5.5-2.7 5.5-6.3c0-3.1-2.2-5.7-5.5-5.7z" /><path d="M11 15.5h2l-1 1.5zM12 17c0 1.8-1.5 2.2-1.5 4" /></>,
  buddha: <><path d="M12 2.5V5M8 5h8" /><path d="M6.5 11.5C6.5 8 9 5 12 5s5.5 3 5.5 6.5S15 18 12 18s-5.5-3-5.5-6.5z" /><path d="M12 5v13M9 18h6M12 18v3.5" /></>,
  memorial: <><path d="M6 21.5V2.5" /><path d="M6 11h10.5l-2 2.5 2 2.5H6" /><path d="M3.5 21.5h5" /></>,
  gaecheon: <><path d="M3 18h18" /><path d="M12 18V8M12 18 6.5 10M12 18l5.5-8M12 18 3.5 13.5M12 18l8.5-4.5" /></>,
  hangul: <text x="12" y="17.5" textAnchor="middle" fontSize="15" fontWeight="700" fill="currentColor" stroke="none" fontFamily="Malgun Gothic, sans-serif">가</text>,
  chuseok: <><circle cx="12" cy="12" r="7.5" fill="currentColor" fillOpacity=".28" /><circle cx="9.5" cy="10.5" r="1.3" /><circle cx="14" cy="14" r="1" /></>,
  christmas: <><path d="M12 3 7 9.5h3L6 15h4l-4 4.5h12L14 15h4l-4-5.5h3z" /><path d="M12 19.5V22" /></>,
};

/** 아이콘 색 — 라이트 진한 색 / 다크 밝은 색 (index.css 의 v2 색 바꿈과 무관하게 hex 로 고정) */
const COLOR: Record<string, string> = {
  clear: 'text-[#B45309] dark:text-[#F2B45A]', newyear: 'text-[#B45309] dark:text-[#F2B45A]',
  clouds: 'text-[#64748B] dark:text-[#A5B0BF]', overcast: 'text-[#64748B] dark:text-[#A5B0BF]', fog: 'text-[#64748B] dark:text-[#A5B0BF]',
  rain: 'text-[#2160D6] dark:text-[#5B9BF3]', hangul: 'text-[#2160D6] dark:text-[#5B9BF3]',
  snow: 'text-[#4F6B8A] dark:text-[#D6E2F0]',
  dust: 'text-[#92400E] dark:text-[#E0B872]',
  wind: 'text-[#0D6A62] dark:text-[#5FD3C4]',
  storm: 'text-[#5B21B6] dark:text-[#B2ADFF]',
  seollal: 'text-[#BE123C] dark:text-[#FDA4AF]', children: 'text-[#BE123C] dark:text-[#FDA4AF]', buddha: 'text-[#BE123C] dark:text-[#FDA4AF]',
  memorial: 'text-[#475569] dark:text-[#A5B0BF]',
  gaecheon: 'text-[#A16207] dark:text-[#F6DC8C]', chuseok: 'text-[#A16207] dark:text-[#F6DC8C]',
  christmas: 'text-[#15803D] dark:text-[#86EFAC]',
};

/** 날씨·기념일 아이콘 하나. 삼일절·광복절은 태극기, 설날은 색동 복주머니 */
export function FxIcon({ code, size = 18 }: { code: string; size?: number }) {
  const uid = useId();
  if (code === 'samil' || code === 'liberation') {
    // 고정된 SVG 문자열(사용자 입력 없음)
    return <span aria-hidden className="inline-block shrink-0" dangerouslySetInnerHTML={{ __html: flagSvg(size * 1.35) }} />;
  }
  if (code === 'seollal') {   // 색동 복주머니 — 외곽선은 currentColor
    return <span aria-hidden className={`inline-block shrink-0 ${COLOR.seollal}`} dangerouslySetInnerHTML={{ __html: pouchSvg(size, `sw-pouch${uid.replace(/[^\w-]/g, '')}`) }} />;
  }
  if (!PATHS[code]) return null;
  return (
    <svg className={`shrink-0 ${COLOR[code] ?? ''}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[code]}
    </svg>
  );
}
