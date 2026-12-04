// 툴바용 색상 선택 팝업 (글자색 / 형광펜)
import React from 'react';
import { REF_D, parseColor, swFit } from '../../utils/swColor';

interface Props {
  mode: 'text' | 'highlight';
  pos: { top: number; right?: number; left?: number };
  onSelect: (color: string) => void;
  onClear: () => void;
}

// 저장값은 라이트 색 — 모두 흰 바탕 4.5:1 이상. 다크 표시값은 보여 줄 때 계산한다 (docs/color-contrast-guide.md B-8)
const TEXT_COLORS: [string, string][] = [
  ['회색', '#475569'], ['연한 회색', '#64748b'], ['갈색', '#92400e'], ['진빨강', '#991b1b'],
  ['빨강', '#dc2626'], ['주황', '#c2410c'], ['호박', '#b45309'], ['연두', '#4d7c0f'],
  ['초록', '#15803d'], ['청록', '#0f766e'], ['하늘', '#0369a1'], ['파랑', '#2563eb'],
  ['남색', '#4338ca'], ['보라', '#7c3aed'], ['자주', '#a21caf'], ['분홍', '#be185d'],
];

// 형광펜은 두 테마 같은 칠, 위 글자는 진하게(#0f172a) 보인다
const HIGHLIGHT_COLORS: [string, string][] = [
  ['노랑', '#fef08a'], ['진노랑', '#fde047'], ['살구', '#fde68a'], ['주황', '#fed7aa'],
  ['빨강', '#fecaca'], ['분홍', '#fbcfe8'], ['자주', '#f5d0fe'], ['보라', '#ddd6fe'],
  ['남색', '#c7d2fe'], ['파랑', '#bfdbfe'], ['하늘', '#bae6fd'], ['물빛', '#a5f3fc'],
  ['청록', '#99f6e4'], ['초록', '#bbf7d0'], ['연두', '#d9f99d'], ['회색', '#e2e8f0'],
];

/** 다크 테마에서는 글자색 견본을 다크에서 보이는 색으로 칠한다 */
function swatchColor(mode: Props['mode'], color: string): string {
  if (mode !== 'text' || !document.documentElement.classList.contains('dark')) return color;
  const c = parseColor(color);
  return c ? swFit(c, REF_D) : color;
}

export function ToolbarColorPicker({ mode, pos, onSelect, onClear }: Props) {
  const colors = mode === 'text' ? TEXT_COLORS : HIGHLIGHT_COLORS;
  const label = mode === 'text' ? '글자 색상' : '형광펜 색상';
  const clearLabel = mode === 'text' ? '색상 해제' : '형광펜 해제';
  const hint = mode === 'text' ? '고르지 않으면 화면에 맞는 기본 글자색으로 보입니다.' : '형광펜 위 글자는 진하게 보입니다.';
  const posStyle: React.CSSProperties = { top: pos.top + 8 };
  if (pos.right !== undefined) posStyle.right = pos.right;
  else if (pos.left !== undefined) posStyle.left = pos.left;

  return (
    <div
      className="fixed z-50 w-[192px] rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900"
      style={posStyle}
    >
      <div className="mb-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">{label}</div>
      <div className="grid grid-cols-4 gap-1.5 mb-3">
        {colors.map(([name, color]) => (
          <button
            key={color}
            type="button"
            className="h-8 w-8 rounded-lg border border-slate-200 transition hover:scale-110 hover:shadow-md dark:border-slate-700"
            style={{ backgroundColor: swatchColor(mode, color) }}
            title={name}
            aria-label={name}
            onMouseDown={e => { e.preventDefault(); onSelect(color); }}
          />
        ))}
      </div>
      <div className="mb-[8px] text-[11px] leading-[16px] text-slate-500 dark:text-slate-400">{hint}</div>
      <button
        type="button"
        className="w-full rounded-lg border border-slate-200 py-1.5 text-[11px] text-slate-500 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        onMouseDown={e => { e.preventDefault(); onClear(); }}
      >
        {clearLabel}
      </button>
    </div>
  );
}
