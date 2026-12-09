import { useId } from 'react';

interface SkywatchBrandIconProps {
  size?: number;
  className?: string;
}

/** SkyWatch 공통 레이더 브랜드 아이콘 */
export function SkywatchBrandIcon({ size = 32, className = '' }: SkywatchBrandIconProps) {
  const uid = useId();
  const bgId = `sw-bg-${uid}`;
  const glowId = `sw-glow-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 38 38"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 rounded-[26%] ${className}`}
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#09203a" />
          <stop offset="100%" stopColor="#051324" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="0.75" y="0.75" width="36.5" height="36.5" rx="9.5" fill={`url(#${bgId})`} stroke="#38bdf8" strokeOpacity="0.42" strokeWidth="1.5" />
      <circle cx="19" cy="19" r="13" fill={`url(#${glowId})`} />
      <circle cx="19" cy="19" r="8.2" stroke="#38bdf8" strokeOpacity="0.52" strokeWidth="1.35" />
      <circle cx="19" cy="19" r="4.6" stroke="#7dd3fc" strokeOpacity="0.72" strokeWidth="1.25" strokeDasharray="2.7 1.9" />
      <path d="M19 19L24.7 13.3" stroke="#bae6fd" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="19" cy="19" r="1.9" fill="#7dd3fc" />
    </svg>
  );
}
