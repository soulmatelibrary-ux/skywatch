// 로그인 화면 레이더 아래 UTC·KST 시계 — 레이더(RadarShowcase)와 따로 1초마다 다시 그린다.
import { useEffect, useState } from 'react';

function formatClocks(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const k = new Date(d.getTime() + 9 * 3600_000);
  return {
    utc: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}Z`,
    kst: `${pad(k.getUTCHours())}:${pad(k.getUTCMinutes())}:${pad(k.getUTCSeconds())}`,
  };
}

/** 1초 시계는 이 작은 부분만 다시 그린다(레이더 SVG·라벨 전체를 매초 다시 그리지 않게) */
export function RadarClocks() {
  const [clock, setClock] = useState(() => formatClocks(new Date()));
  useEffect(() => {
    const id = window.setInterval(() => setClock(formatClocks(new Date())), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="flex items-center gap-[18px] font-mono tabular-nums">
      <div><div className="text-[9.5px] font-semibold tracking-[0.16em] text-slate-300">UTC (ZULU)</div><div className="text-[14px] font-bold tracking-[0.08em] text-sky-300">{clock.utc}</div></div>
      <div className="h-[24px] w-px bg-slate-800" />
      <div><div className="text-[9.5px] font-semibold tracking-[0.16em] text-slate-300">KST (LOCAL)</div><div className="text-[14px] font-bold tracking-[0.08em] text-slate-200">{clock.kst}</div></div>
    </div>
  );
}
