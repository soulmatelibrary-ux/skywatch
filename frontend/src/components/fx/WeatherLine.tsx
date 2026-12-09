// 일지 보기의 날씨 줄 (작업 018) — "☀ 맑음 18:40 박지영 → ❄ 눈 03:12 김민수". 근무일지 보기·기존 업무일지 보기 공용.
// 야간에 자기 날씨가 없으면 주간 마지막 날씨를 흐린 글씨 + "주간에서 이어짐"으로 (작업 023, 저장되지 않는 값).
import { Fragment } from 'react';
import type { WeatherEntry, WeatherInherited } from '../../types/shiftLog';
import { inheritedTip, weatherHhmm, weatherLabel, weatherTip } from '../../utils/weatherCodes';
import { FxIcon } from './FxIcons';

const MUTED = 'text-[12px] text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]';

/** 이어받은 날씨 한 칸 — 흐린 글씨(13장 안내문 대비 이상), 아이콘 색은 그대로 (023 디자인 2-9) */
export function InheritedWeather({ w }: { w: WeatherInherited }) {
  return (
    <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 v2:text-[var(--v2-muted)]" title={inheritedTip(w)}>
      <FxIcon code={w.code} size={16} />{weatherLabel(w.code)}
      <small className="text-[12px]">{w.from_shift}에서 이어짐</small>
    </span>
  );
}

export function WeatherLine({ items, inherited }: { items: WeatherEntry[]; inherited?: WeatherInherited | null }) {
  if (!items.length && inherited) return <InheritedWeather w={inherited} />;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1">
      {items.map((w, i) => (
        <Fragment key={`${w.code}-${w.at}-${i}`}>
          {i > 0 && <span aria-hidden className={MUTED}>→</span>}
          <span className="inline-flex items-center gap-1" title={weatherTip(w)}>
            <FxIcon code={w.code} size={16} />{weatherLabel(w.code)}
            <small className={MUTED}>{weatherHhmm(w.at)} {w.by_name ?? ''}</small>
          </span>
        </Fragment>
      ))}
    </span>
  );
}
