// 상단 바 효과 엔진 (작업 018) — canvas 하나에 기념일·날씨 효과를 함께 그린다. 창 전체에 rAF 하나,
// 숨은 창(document.hidden)에서는 멈추고(남은 시간도 멈춤), 9초 뒤 지운다. 입자는 층을 합쳐 60개 이하.
import { HOLIDAY_LABEL, holidayAt, type HolidayState } from '../holidays';
import { palette, type FxBase, type FxKind, type Pal } from './fxCore';
import { fitCanvas } from './fxFit';
import { HOLIDAY_FX } from './fxHoliday';
import { WEATHER_FX } from './fxWeather';

export const FX_DUR = 9000;
const PRE_DUR = 5000;
const XMAS_PRE_DUR = 7000;
const KINDS: Record<string, FxKind> = { ...WEATHER_FX, ...HOLIDAY_FX };

/** dur 은 층이 보는 시간(ms). timeScale 이 있으면 그 층만 배속 — 실제 길이 = dur / timeScale (작업 023) */
export interface FxLayer { kind: string; scale: number; alpha: number; dur: number; timeScale?: number }

/** play 옵션 (작업 023, 일지 창) — 기본 1·1 = 상단 바 그대로. zoom(확대)·dprMax(화면 배율 상한)·noWash(면 칠 없음)는 자리 비움 화면(작업 031) */
export interface PlayOpts { timeScale?: number; alphaMul?: number; zoom?: number; dprMax?: number; noWash?: boolean }
export type FxTag = 'bar' | 'log' | 'idle' | 'preview';

/** 오늘 기념일 + 지금 근무 날씨 → 그릴 층. 현충일 당일은 아무것도 움직이지 않는다(날씨도) */
export function buildScene(holiday: HolidayState | null, weather: string | null): FxLayer[] {
  if (holiday?.code === 'memorial' && holiday.phase === 'day') return [];
  const out: FxLayer[] = [];
  const wx = weather && WEATHER_FX[weather] ? weather : null;
  if (holiday && holiday.code !== 'memorial') {
    if (holiday.phase === 'day') out.push({ kind: holiday.code, scale: wx ? 0.6 : 1, alpha: 1, dur: FX_DUR });
    else if (holiday.code === 'christmas') out.push({ kind: 'christmasPre', scale: 1, alpha: 1, dur: XMAS_PRE_DUR });   // 썰매가 다 건너도록 조금 길게
    else out.push({ kind: holiday.code, scale: 0.5, alpha: 0.5, dur: PRE_DUR });   // 예고: 짧고 약하게
  }
  if (wx) out.push({ kind: wx, scale: out.length ? 0.5 : 1, alpha: 1, dur: FX_DUR });
  return out;
}

/** 일지 창 효과 (작업 023): 실제 4초, 9초 흐름을 2.25배속. 태극기 물결은 2.25배면 0.7초마다 펄럭여 바빠 보여 1.6배로 */
export const LOG_FX_MS = 4000;
const LOG_TS = 2.25;
const LOG_SLOW: Record<string, number> = { samil: 1.6, liberation: 1.6 };

/** 그 일지 날짜 당일 기념일(예고 없음) + 그 근무 날씨 → 일지 창 머리 막대 층. 혼자 0.6, 함께면 기념일 0.45·날씨 0.35 */
export function buildLogScene(day: string, weather: string | null): FxLayer[] {
  const code = holidayAt(day);
  const holiday: HolidayState | null = code
    ? { code, label: HOLIDAY_LABEL[code], phase: 'day', daysLeft: 0, text: HOLIDAY_LABEL[code] } : null;
  const scene = buildScene(holiday, weather);
  return scene.map((l, i) => {
    const ts = LOG_SLOW[l.kind] ?? LOG_TS;
    const scale = scene.length === 1 ? 0.6 : i === 0 ? 0.45 : 0.35;
    return { ...l, scale, dur: LOG_FX_MS * ts, timeScale: ts };
  });
}

interface Running { base: FxBase; draw: (p: Pal, a: number) => void; alpha: number; ts: number; end: number }

const active = new Set<BarFx>();
let raf = 0;
let last = 0;

function tick(now: number) {
  raf = 0;
  if (document.hidden) return;
  const dt = last ? Math.min(50, now - last) : 16;
  last = now;
  for (const fx of [...active]) fx.frame(dt);
  if (active.size) raf = requestAnimationFrame(tick); else last = 0;
}

function kick() {
  if (!raf && !document.hidden && active.size) { last = 0; raf = requestAnimationFrame(tick); }
}

if (typeof document !== 'undefined') document.addEventListener('visibilitychange', kick);

/** 이 창(문서)에서 그 종류(상단 바 'bar' · 일지 창 'log' · 자리 비움 'idle' · 관리 화면 미리 보기 'preview') 효과가 재생 중인지 — 한 창에 두 효과를 함께 자동 재생하지 않는다 */
export const anyFxPlaying = (tag: FxTag) => [...active].some(f => f.tag === tag);

export class BarFx {
  private layers: Running[] = [];
  private t = 0;
  private dur = 0;
  /** 캔버스를 맞춘 host 크기 cw·ch(CSS px)와 그리는 논리 크기 w·h(= cw / zoom) — host 가 바뀌면 frame 에서 다시 맞춘다 */
  private cw = 0; private ch = 0; private w = 0; private h = 0;
  private opts: PlayOpts = {};
  private readonly canvas: HTMLCanvasElement;
  private readonly onChange: (playing: boolean) => void;
  /** 재생 중 남은 시간 막대 (아이콘 아래) */
  progressEl: HTMLElement | null = null;

  readonly tag: FxTag;

  constructor(canvas: HTMLCanvasElement, onChange: (playing: boolean) => void, tag: FxTag = 'bar') {
    this.canvas = canvas;
    this.onChange = onChange;
    this.tag = tag;
  }

  get playing() { return active.has(this); }

  /** 실제로 재생을 시작했으면 true (그릴 층이 없거나 상단 바가 숨어 있으면 false) */
  play(scene: FxLayer[], opts: PlayOpts = {}): boolean {
    const host = this.canvas.parentElement, ctx = this.canvas.getContext('2d');
    if (!host || !ctx || !scene.length || host.offsetParent === null) return false;
    this.opts = opts; this.fit(ctx, host);
    const { w, h } = this;
    const mul = opts.alphaMul ?? 1;
    this.t = 0;
    this.layers = scene.filter(l => KINDS[l.kind]).map(l => {
      const ts = l.timeScale ?? opts.timeScale ?? 1;   // 층이 보는 시간만 배속, 나타남·사라짐·끝은 실제 ms
      const base: FxBase = { ctx, w, h, t: 0, dt: 0, dur: l.dur };
      return { base, draw: KINDS[l.kind].make(base, l.scale), alpha: l.alpha * mul, ts, end: l.dur / ts };
    });
    this.dur = Math.max(0, ...this.layers.map(l => l.end));
    if (!this.layers.length) return false;
    active.add(this); kick(); this.onChange(true);
    return true;
  }

  private fit(ctx: CanvasRenderingContext2D, host: HTMLElement) {
    Object.assign(this, fitCanvas(this.canvas, ctx, host, this.opts.zoom, this.opts.dprMax));
    for (const l of this.layers) { l.base.w = this.w; l.base.h = this.h; }
  }

  stop() {
    if (!active.delete(this)) return;
    this.canvas.getContext('2d')?.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (this.progressEl) this.progressEl.style.transform = 'scaleX(0)';
    this.onChange(false);
  }

  frame(dt: number) {
    this.t += dt;
    if (this.t >= this.dur) { this.stop(); return; }
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    const host = this.canvas.parentElement;   // 창 크기·상단 바 폭이 바뀌면 캔버스를 다시 맞춘다
    if (host && host.clientWidth && (host.clientWidth !== this.cw || host.clientHeight !== this.ch)) this.fit(ctx, host);
    const p = palette(); if (this.opts.noWash) p.wash = 0;   // 자리 비움: 바탕 칠 없음
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (const l of this.layers) {
      const b = l.base;
      if (this.t >= l.end) continue;
      b.t = this.t * l.ts; b.dt = (dt * l.ts) / 1000;
      const a = Math.min(1, this.t / 600, (l.end - this.t) / 1500) * l.alpha;
      ctx.save(); l.draw(p, a); ctx.restore();
    }
    if (this.progressEl) this.progressEl.style.transform = `scaleX(${1 - this.t / this.dur})`;
  }
}
