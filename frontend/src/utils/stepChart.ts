/** 대상 이력 값 계단선(작업 014, 2-4) 자료 — 오래된 순 점 */
export interface StepPoint { date: string; before: string | null; after: string | null; action: string }

export const stepNum = (v: string | null) => (v == null || v.trim() === '' ? NaN : Number(v));

/** 계단선은 모든 기록이 "값 + 변경"이고 전·후가 숫자일 때만 */
export function canStepChart(points: StepPoint[]): boolean {
  return points.length > 0 && points.every(p => p.action === 'change' && !Number.isNaN(stepNum(p.before)) && !Number.isNaN(stepNum(p.after)));
}
