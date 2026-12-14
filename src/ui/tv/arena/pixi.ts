// 🎨 TV 전투 장면 = PixiJS 캔버스 (#157 · DECISIONS 「🎨 v1.0 PixiJS = 지금 TV 전투 장면부터」)
//   이 파일은 TV(?role=hall) 에서만 import() 로 불림 → 학생 폰 번들에 PixiJS 가 들어가지 않음(시험이 확인)
//   층 = 그림자 · 몬스터 · 체력 막대 · 용사단 · ✨ 이펙트 층(fx · 공격 · 데미지 · +EXP · 격파 · #152 · #161 몬스터 공격 이펙트가 여기에 붙음)
//   글자 판(위 막대 · 숫자 칸 · 조작 막대 · 문제 창 · 시연 폰)은 HTML 그대로 캔버스 위에
import { Application, Assets, ColorMatrixFilter, Container, Graphics, Rectangle, Sprite, Text, Texture, type TextureSource } from 'pixi.js';
import { GlowFilter, ShockwaveFilter } from 'pixi-filters';
import { feat } from '../../../school/features.svelte';
import { arenaBox, partyLayout, TV_FS, TV_FW } from './layout';
import { SlashLayer, type SlashO } from './slash';
import { animOf, layoutOf, type HPose, HERO, heroGeo, poseCol, runeAt, type MonPose, heroNudge, ICE, IDLE8, idle8Of, idle8HdOf, IDLE8_HD, glowOf, GLOW_MS, monBody, monNudge, monVis, spriteOf } from '../../manifest';
import { awkFx, heroOf } from '../../../model/hero';
import OBJ from '../../fx/obj.json';

export interface Hero { u: string; hero: number; name: string; ok: boolean; off: boolean; /** 📵 화면 꺼짐 · 📶✕ 연결 끊김 (❓ #10 C) */ offK?: 'scr' | 'net' }
export interface ArenaState { boss: boolean; split: boolean; sprite: string; hp: { left: number; max: number } | null; hpLabel: string; down: boolean; shadow: boolean; heroes: Hero[]; /** 🔥 #67 탐사대 uid (예습 처치 2+) */ ex?: string[] }
export interface Arena {
  readonly kind: 'pixi';
  update(st: ArenaState): void;
  hit(u: string, dmg: number, kind: 'hit' | 'miss' | 'practice'): void;
  /** ⚔ 정식 attack.js 를 DOM 층이 그릴 때: 그 용사 그림 숨김 · 몬스터만 반응(깜빡 · 흔들 · 숫자 · 베기 선 없음) */
  heroVisible(u: string, on: boolean): void;
  monHit(dmg: number, kind: 'hit' | 'miss' | 'practice', o?: HitO): void;
  /** ⚡ #83 A3 각성 연출 몬스터 색조 (얼음 · 금빛 · 초록 글리치 · 핏빛) · ms 뒤 원래 색 */
  monTint(color: number, ms: number): void;
  /** 🕳 #99-1 블랙홀: 몬스터가 0.4초 빨려 들었다 튕김 */
  monSuck(): void;
  /** 🪨 #54 금 단계 넘음 = 쿵 */
  crack(): void;
  /** 🎆 격파 예약: 다음 맞힘(1.5초 안 · 없으면 그때) = 마지막 일격 → 느리게 0.5초 · 충격파 · 조각 */
  armKill(): void;
  /** 🎆 화려한 연출 켬 · 끔 (🧩 스위치 · 동작 줄이기면 끔) */
  juice(on?: boolean): boolean;
  /** 시험: 마지막 격파 조각 수 · 가장 멀리 간 거리(px) · 충격파 붙었나 · 흔들림 최고 단계 */
  juiceStats(): { shards: number; far: number; wave: boolean; shake: number; stops: number };
  /** ⚔ 새 스킬 fx (시제품) · false = 못 받음 → 지금 띠 · 설정 · 상태(시험) */
  slash(o: SlashO, fall: () => void): boolean;
  slashCfg(c: { fancy?: boolean; level?: number | null }): void;
  slashStats(): { fps: number; level: number; live: number; queue: number };
  /** 🗿 석화 = 몬스터 회색 돌 · 둥실 멈춤 */
  stone(on: boolean): void;
  exp(u: string, text: string, color?: number): void;
  /** 💚 힐 반짝이 (📜 2026-11-20 · 받는 쪽 8 · 주는 쪽 4) */ sparkle(u: string, n: number): void;
  banner(text: string | null): void;
  /** 🧊 얼음 공격 (2026-11-13): 용사마다 얼음 덩어리가 덮음 → ms 뒤 녹음 */
  freeze(ms: number): void;
  /** 🎞 용사 모션 (📜 2026-11-14 머리 🔨): u = 한 명 · '*' = 모두 · ms 있으면 그 시간만 · 없으면 계속(바탕 모션 · '' = 지움) · 줄 = 정식 anims */
  pose(u: string, p: HPose | '', ms?: number): void;
  /** 🎲 몬스터 잠깐 자세 (공격 · 맞음) · 시험: 지금 몬스터 칸 */
  monPose(p: 'attack' | 'hit', ms: number): void;
  monNow(): string;
  /** 시험: 지난번 뒤 지나간 몬스터 칸 (매 프레임 기록 · 짧은 공격 · 맞음 칸도 놓치지 않게) */
  monSeen(): string[];
  /** 시험: 용사마다 지금 그리는 줄 (idle = 대기) */
  poses(): Record<string, string>;
  /** ✨ 이펙트 층 (#152 · #161 몬스터 공격 이펙트용) · 화면 크기 */
  fx: Container; size(): { W: number; H: number };
  destroy(): void;
}

/** 🎆 맞은 정도: perfect = 그 학생 다 맞힘(숫자 크고 노랗게) · ult = 필살기(흔들림 2단) */
export type HitO = { perfect?: boolean; ult?: boolean };
/** 🎆 화려한 연출 (🔨 TV 이펙트 첫 묶음 · 2026-11-13) — 숫자 표 하나 · 학생 폰 번들 0(이 파일은 TV 만)
 *  히트 스톱 · 흰 번쩍 · 흔들림 3단계(감쇠) · 데미지 숫자 튀어오름 · 격파 = 충격파 고리 + 조각 + 마지막 일격 느리게 */
export const JUICE = {
  STOP_MS: 55, STOP_PERFECT_MS: 75, // ⏸ 히트 스톱 0.05~0.08초 (닿는 순간 몬스터 · 용사 트윈 멈춤)
  FLASH_MS: 34, // ⚪ 흰 번쩍 = 1~2 프레임
  SHAKE: [0, 0.004, 0.008, 0.014] as const, SHAKE_MS: [0, 180, 280, 460] as const, // 📳 0 작은 공격 · 1 강타(퍼펙트 · 3↑) · 2 필살기 · 3 격파 (화면 높이 비율 · 감쇠)
  NUM_POP: 1.7, NUM_PERFECT: 1.45, // 🔢 튀어오름 처음 배율 · 퍼펙트 글자 배율(노랑)
  SLOW_MS: 500, SLOW: 0.35, // 🐢 마지막 일격 0.5초 느리게
  WAVE_MS: 300, // 💥 충격파 0.3초 안(번짐은 순간만) · 조각은 없앰(📜 2026-11-14 문제점 2)
};
const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** 🧩 ⚙ 우리 학교 기능 「✨ 화려한 연출」 + 동작 줄이기 + ?fancy=0 + 이 기기 설정 */
export const juiceDefault = () => { if (reduceMotion() || !feat('juice')) return false; try { if (typeof location !== 'undefined' && /[?&]fancy=0\b/.test(location.search)) return false; return localStorage.getItem('citadel-fancy') !== '0'; } catch { return true; } };
type Tween = { t0: number; ms: number; f: (p: number) => void; done?: () => void };
const ease = (p: number) => 1 - (1 - p) * (1 - p);

/** WebGL 이 없거나 실패하면 null → TV 는 DOM 장면으로 */
export async function createArena(host: HTMLElement, font: string): Promise<Arena | null> {
  const app = new Application();
  try { await app.init({ resizeTo: host, backgroundAlpha: 0, antialias: false, roundPixels: true, preference: 'webgl', autoDensity: true, resolution: Math.min(2, window.devicePixelRatio || 1) }); }
  catch (e) { console.warn('PixiJS 시작 실패 → DOM 장면', e); try { app.destroy(); } catch { /* 무시 */ } return null; }
  if ((app.renderer as { type?: number }).type == null) return null;
  const cv = app.canvas as HTMLCanvasElement; cv.style.position = 'absolute'; cv.style.inset = '0'; cv.setAttribute('aria-hidden', 'true'); cv.dataset.arena = 'pixi';
  host.appendChild(cv);
  const W = () => app.screen.width, H = () => app.screen.height;
  const root = new Container(), shadowG = new Graphics(), monC = new Container(), hpC = new Container(), partyC = new Container(), fx = new Container();
  // 🌑 #67 정찰 = 암막(배경 · 용사단 어둡게 + 가장자리 비네트) · 실루엣 속 붉은 눈 · 🔥 탐사대 횃불 · 빛 구멍(색 몬스터를 구멍 모양으로만)
  const darkC = new Container(), eyeC = new Container(), holeC = new Container(), torchC = new Container();
  root.addChild(darkC, shadowG, monC, eyeC, holeC, hpC, partyC, torchC, fx); app.stage.addChild(root);
  // ⚔ 새 스킬 fx 시제품 층 (slash.ts · 낮은 해상도 하나 · 장면 위) — 충격파 · 흔들림은 root 에
  const slashC = new Container(); app.stage.addChild(slashC);
  const SL = new SlashLayer(app, slashC, root, W(), H());
  app.renderer.on('resize', (w: number, h: number) => SL.resize(w, h));
  // 글자 = TV 한 글꼴 · 4 크기 · 2 굵기 (layout.TV_FS · TV_FW)
  const txt = (s: string, k: keyof typeof TV_FS, bold: boolean, fill: string | number, stroke = true) => new Text({ text: s, style: { fontFamily: font, fontSize: Math.round(H() * TV_FS[k]), fontWeight: String(bold ? TV_FW.bold : TV_FW.normal) as '700', fill, ...(stroke ? { stroke: { color: 0x000000, width: Math.max(2, H() * 0.004) } } : {}), align: 'center' } });

  const tex = new Map<string, Promise<TextureSource>>();
  const src = (url: string) => { let p = tex.get(url); if (!p) { p = Assets.load<Texture>(url).then((t) => { t.source.scaleMode = /x2\.webp/.test(url) ? 'linear' : 'nearest'; return t.source; }); tex.set(url, p); } return p; };
  const frame = (s: TextureSource, x: number, y: number, w: number, h: number) => new Texture({ source: s, frame: new Rectangle(x, y, w, h) });

  // ── 트윈 · 애니메이션 ──
  const tweens = new Set<Tween>();
  // 🐢 가상 시계: 히트 스톱(0) · 느리게(0.35) 동안 트윈이 그만큼 늦게 흐름 · 실제 시간은 그대로
  let vt = performance.now(), lastT = vt, scale = 1, stopUntil = 0, slowUntil = 0;
  const tween = (ms: number, f: (p: number) => void, done?: () => void) => { tweens.add({ t0: vt, ms, f, done }); };
  let bob = 0, stoned = false, baseF: (ColorMatrixFilter | GlowFilter)[] = [];
  const greyF = new ColorMatrixFilter(); greyF.greyscale(0.55, false);
  app.ticker.add(() => {
    const t = performance.now(); scale = t < stopUntil ? 0 : t < slowUntil ? JUICE.SLOW : 1; vt += (t - lastT) * scale; lastT = t;
    for (const w of [...tweens]) { const p = Math.min(1, (vt - w.t0) / w.ms); w.f(p); if (p >= 1) { tweens.delete(w); w.done?.(); } }
    bob = Math.round(Math.round(Math.sin(t / 520) * 2) / 2 * H() * 0.006); if (monSp && !st?.down && !stoned) monSp.y = Math.round(monY + bob); // 둥실 = #164 늘이기 없이 정수 px · 5단 계단
    if (monSp && monTex.idle && !st?.down) { const p: MonPose = mflash && t < mflashUntil ? mflash : !stoned && !st?.shadow && monTex.idleB !== monTex.idle && Math.floor(t / 700) % 2 ? 'idleB' : 'idle'; if (p !== monCur) { monCur = p; monSp.texture = monTex[p]!; monSeen.add(p); } placeRune(p); }
    const f8 = Math.floor(t / (IDLE8_HD.ms / 8)) % 8, tick = f8 !== heroF; if (tick) { heroT = t; heroF = f8; } // 🫁 #97 숨쉬기 칸 = 문서 시계(1.3초에 8칸) → 오라 층 후광(aura.ts bob)과 같은 칸
    if (darkC.visible) scoutTick(t);
    for (const h of heroes.values()) if (h.exDx || h.exDy || h.exS) { h.c.x = h.x + (h.exDx || 0); h.c.y = h.y + (h.exDy || 0); h.c.scale.set(1 - (h.exS || 0)); } else if (h.c.scale.x !== 1) { h.c.scale.set(1); h.c.y = h.y; }
    for (const h of heroes.values()) {
      if (h.busy) continue;
      const tp = h.tp && t < h.tu ? h.tp : '', p = tp || h.bp;
      if (p && p !== 'idle' && h.rows) { const [row, n, dur, once] = animOf(Number(h.key.split('|')[0]), p), e = (t - (tp ? h.t0 : h.b0)) / (dur * 1000 / n), f = once ? Math.min(n - 1, Math.floor(e)) : Math.floor(e) % n; h.sp.texture = h.rows[row]![Math.max(0, f)]!; h.cur = p; if (h.gl) h.gl.visible = false; continue; }
      if ((tick || h.cur) && h.tex) { h.cur = ''; h.sp.texture = h.tex[(h.tex.length === 8 ? heroF : Math.floor(heroF / 2)) % h.tex.length]!; }
      if (h.gl) { const on = !!h.gtex && h.tex?.length === 8 && !h.cur; h.gl.visible = on; if (on) { h.gl.texture = h.gtex![heroF % 8]!; h.gl.alpha = 0.5 - 0.5 * Math.cos((t / GLOW_MS) * Math.PI * 2); } } // ✨ 1.2초 주기
    }
  });

  // ── 🌑 #67 정찰 암막 · 붉은 눈 · 🔥 탐사대 ──
  const radTex = (stops: [number, string][], size = 256) => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d')!; const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); for (const [o, col] of stops) gr.addColorStop(o, col); g.fillStyle = gr; g.fillRect(0, 0, size, size); return Texture.from(c); };
  const vigTex = radTex([[0, 'rgba(0,0,0,0)'], [0.55, 'rgba(0,0,0,0.15)'], [1, 'rgba(0,0,0,0.92)']]);
  const warmTex = radTex([[0, 'rgba(255,200,110,0.8)'], [0.3, 'rgba(255,150,60,0.3)'], [1, 'rgba(255,120,40,0)']]);
  const darkG = new Graphics(), vig = new Sprite(vigTex); darkC.addChild(darkG, vig); darkC.alpha = 0; darkC.visible = false;
  const eyeL = new Graphics(), eyeR = new Graphics(); eyeC.addChild(eyeL, eyeR); eyeC.visible = false; eyeC.filters = [new GlowFilter({ color: 0xff2a2a, distance: 10, outerStrength: 2.4, innerStrength: 0.4, quality: 0.2 })];
  const holeSp = new Sprite(), holeMask = new Graphics(); holeC.addChild(holeSp, holeMask); holeSp.anchor.set(0.5, 1); holeSp.mask = holeMask; holeC.visible = false;
  const beamG = new Graphics(); torchC.addChild(beamG);
  const dimF = new ColorMatrixFilter(); dimF.brightness(0.42, false); const dimEx = new ColorMatrixFilter(); dimEx.brightness(0.85, false);
  let scoutOn = false, scoutT0 = 0, monBB = { x0: 0, y0: 0, x1: 0, y1: 0 }; // monBB = 몬스터 보이는 몸통(화면 px · 둥실 빼고)
  type Explo = { u: string; i: number; torch: Container; glow: Sprite; fire: Text; img: Sprite | null; hole: [number, number]; r: number; dir: number };
  // 🔥 #70 횃불 그림 (obj-torch 4칸 · 약 0.4초 한 바퀴) · 못 받으면 🔥 글자
  let torchTex: Texture[] = [];
  void src(`${import.meta.env.BASE_URL}art/${OBJ.torch.src}`).then((so) => { torchTex = Array.from({ length: OBJ.torch.n }, (_, k) => frame(so, k * OBJ.torch.w, 0, OBJ.torch.w, OBJ.torch.h)); }).catch(() => {});
  let explo: Explo[] = [];
  const HOLE_AT: [number, number][] = [[0.5, 0.24], [0.42, 0.62], [0.78, 0.5]]; // 머리 · 몸통 · 무기 쪽 (몸통 상자 비율)
  function scoutStart(s: ArenaState) {
    scoutOn = true; scoutT0 = performance.now(); darkC.visible = true; eyeC.visible = true;
    tween(700, (p) => { darkC.alpha = p; });
    const ex = (s.ex || []).filter((u) => heroes.has(u)).slice(0, 3), bw = monBB.x1 - monBB.x0, bh = monBB.y1 - monBB.y0, rMax = Math.sqrt((0.35 * bw * bh) / (Math.PI * Math.max(1, ex.length)));
    for (const [u, v] of heroes) v.sp.filters = ex.includes(u) ? [dimEx] : [dimF];
    explo = ex.map((u, i) => {
      const v = heroes.get(u)!, dir = v.x < monCx ? 1 : -1, torch = new Container(), glow = new Sprite(warmTex), fire = txt('🔥', 'title', false, 0xffffff, false);
      glow.anchor.set(0.5); glow.blendMode = 'add'; glow.alpha = 0; fire.anchor.set(0.5, 1); fire.alpha = 0; torch.addChild(glow, fire); torchC.addChild(torch);
      const img = torchTex.length ? new Sprite(torchTex[0]) : null; if (img) { img.anchor.set(0.5, 0.78); img.alpha = 0; fire.visible = false; torch.addChild(img); }
      setPose(v, 'portal'); v.exDir = dir;
      const vx = monCx - v.x, vy = (monBB.y1 || monTop + monSize) - v.y, vl = Math.hypot(vx, vy) || 1, step = Math.min(W() * 0.07, vl * 0.35);
      tween(1000, (p) => { v.exDx = (vx / vl) * step * ease(p); v.exDy = (vy / vl) * step * ease(p); v.exS = 0.08 * ease(p); }, () => { tween(500, (p) => { glow.alpha = p * 0.32; fire.alpha = p; if (img) img.alpha = p; }); });
      return { u, i, torch, glow, fire, img, hole: HOLE_AT[i]!, r: rMax, dir };
    });
    holeC.visible = explo.length > 0;
  }
  function scoutEnd() {
    if (!scoutOn) return; scoutOn = false;
    for (const e of explo) { const v = heroes.get(e.u); e.torch.destroy({ children: true }); if (v) { const d0 = v.exDx || 0, e0 = v.exDy || 0, s0 = v.exS || 0; setPose(v, 'walk', 800); tween(800, (p) => { v.exDx = d0 * (1 - p); v.exDy = e0 * (1 - p); v.exS = s0 * (1 - p); }, () => { setPose(v, ''); v.exDx = v.exDy = v.exS = 0; }); } }
    explo = []; beamG.clear(); holeMask.clear(); holeC.visible = false; eyeC.visible = false;
    for (const v of heroes.values()) v.sp.filters = [];
    tween(500, (p) => { darkC.alpha = 1 - p; }, () => { darkC.visible = false; });
  }
  /** 정찰 한 장면 (틱마다): 눈 깜박 · 횃불 일렁 · 빛 구멍 · 빛줄기 */
  function scoutTick(t: number) {
    darkG.clear().rect(0, 0, W(), H()).fill({ color: 0x05030a, alpha: 0.58 }); vig.width = W(); vig.height = H();
    if (!scoutOn || !monSp) return;
    const bw = monBB.x1 - monBB.x0, bh = monBB.y1 - monBB.y0, dy = monSp.y - monY;
    // 👁 붉은 눈 = 몸통 위쪽 28% · 가운데 ± 7.5% (간격 = 몸통 폭 15%) · 천천히 켜졌다 꺼짐 + 가끔 두 번 빠르게
    const cx = (monBB.x0 + monBB.x1) / 2, ey = monBB.y0 + bh * 0.28 + dy, er = Math.max(3, bw * 0.035), ph = (t - scoutT0) % 5200, blink = (ph > 4600 && ph < 4700) || (ph > 4820 && ph < 4920);
    const ea = blink ? 0 : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin((t - scoutT0) / 650));
    const rMax = Math.sqrt((0.28 * bw * bh) / (Math.PI * Math.max(1, explo.length))); // 합쳐서 실루엣의 약 35% 까지
    const holes = explo.map((e) => { const age = Math.min(1, (t - scoutT0 - 1400) / 7000), r = Math.max(0, rMax * age * (1 + 0.06 * Math.sin(t / 230 + e.i * 2))); return { x: monBB.x0 + bw * e.hole[0], y: monBB.y0 + bh * e.hole[1] + dy, r }; });
    const inHole = (x: number, y: number) => holes.some((h) => h.r > 0 && Math.hypot(x - h.x, y - h.y) < h.r);
    for (const [g, x] of [[eyeL, cx - bw * 0.075], [eyeR, cx + bw * 0.075]] as [Graphics, number][]) { g.clear(); if (!inHole(x, ey)) g.ellipse(x, ey, er, er * 0.8).fill({ color: 0xff3030, alpha: ea }); }
    // 🔥 빛 구멍 = 색 몬스터(같은 칸 · 같은 자리)를 구멍 모양으로만 보임
    holeSp.texture = monSp.texture; holeSp.x = monSp.x; holeSp.y = monSp.y; holeSp.scale.copyFrom(monSp.scale);
    holeMask.clear(); for (const h of holes) if (h.r > 0) holeMask.circle(h.x, h.y, h.r).fill({ color: 0xffffff });
    { const ex = new Set(explo.map((e) => e.u)); for (const [u, v] of heroes) { const f = ex.has(u) ? dimEx : dimF; const cur = v.sp.filters as unknown as unknown[] | null; if (!cur || cur[0] !== f) v.sp.filters = [f]; } } // 용사단 어둡게 (탐사대 = 덜)
    beamG.clear();
    for (const e of explo) {
      const v = heroes.get(e.u); if (!v) continue;
      const hw = Math.abs(v.sp.width) * (1 - (v.exS || 0)), hh = v.sp.height * (1 - (v.exS || 0)), hx = v.c.x + e.dir * hw * 0.22, hy = v.c.y - hh * 0.62, fl = 1 + 0.12 * Math.sin(t / 90 + e.i) + 0.08 * Math.sin(t / 37 + e.i * 3);
      e.torch.x = hx; e.torch.y = hy; e.fire.style.fontSize = Math.round(H() * 0.05); e.fire.scale.set(1, fl);
      if (e.img && torchTex.length) { e.img.texture = torchTex[Math.floor((t + e.i * 97) / 100) % torchTex.length]!; const hh2 = H() * 0.085; e.img.height = hh2; e.img.width = hh2 * (OBJ.torch.w / OBJ.torch.h); }
      e.glow.width = e.glow.height = H() * 0.24 * fl; e.glow.alpha = e.glow.alpha > 0 ? 0.32 + 0.08 * Math.sin(t / 70 + e.i) : 0;
      const h = holes[e.i]; if (h && h.r > 0) { beamG.moveTo(hx, hy).lineTo(h.x, h.y).stroke({ color: 0xffc070, width: H() * 0.018, alpha: 0.13 }); }
    }
  }
  const visOf = (s: ArenaState) => { try { const sp = spriteOf(s.sprite); return monVis(sp.sheet.src, sp.row, sp.sheet.poses.idle, sp.sheet.cell); } catch { return 1; } };
  // ── 몬스터 ──
  let st: ArenaState | null = null, monSp: Sprite | null = null, monY = 0, monKey = '', monCx = 0, monTop = 0, monSize = 0;
  // 🎲 5칸 시트: 자세별 칸 · 숨쉬기(A ↔ B 0.7초) · 잠깐 자세(공격 · 맞음) · 몸 룬 기호
  let monTex: Partial<Record<MonPose, Texture>> = {}, monCur: MonPose = 'idle', mflash: MonPose | '' = '', mflashUntil = 0, monRune: Text | null = null, monRuneAt: (p: MonPose) => [number, number, number] | null = () => null, monK = 1, monX = 0, monCell = 256; const monSeen = new Set<string>(); // 시험: 지나간 몬스터 칸
  const placeRune = (p: MonPose) => { if (!monRune || !monSp) return; const r = monRuneAt(p); monRune.visible = !!r && !st?.shadow; if (!r) return; const c = monCell; monRune.x = monX - (c / 2 - r[0] * c) * monK * (monSp.scale.x / Math.abs(monSp.scale.x)); monRune.y = monSp.y - c * monK + r[1] * c * monK; monRune.style.fontSize = Math.max(10, r[2] * c * monK * 1.35); };
  async function drawMon(s: ArenaState) {
    if (!s.sprite) return; // 🐞 2026-11-15 그림 없는 단계(전환 중 · 그림 안 단 몬스터) = 몬스터를 그리지 않음 (전엔 프레임마다 「배치표에 없는 그림」 오류)
    const sp = spriteOf(s.sprite), b = arenaBox(W(), H(), s.boss, s.split, visOf(s)), pose = s.down ? 'down' : 'idle', key = `${s.sprite}|${pose}|${W()}|${H()}|${s.split}|${s.shadow}`;
    monCx = b.mon.cx; monTop = b.mon.top; monSize = b.mon.size;
    shadowG.clear().ellipse(b.shadow.cx, b.shadow.y, b.shadow.w / 2, H() * 0.018).fill({ color: 0x000000, alpha: 0.45 });
    if (key === monKey) return; monKey = key;
    const so = await src(sp.url); if (key !== monKey) return;
    const col = sp.sheet.poses[pose], c = sp.sheet.cell, nd = monNudge(sp.sheet.src, sp.row, sp.sheet.poses.idle, c), k = (b.mon.size / c) * (sp.elite ? 1.3 : 1);
    if (!monSp) { monSp = new Sprite(); monSp.anchor.set(0.5, 1); monC.addChild(monSp); }
    monSp.texture = frame(so, col * c, sp.row * c, c, c);
    monTex = Object.fromEntries((['idle', 'idleB', 'attack', 'hit', 'down'] as MonPose[]).map((p) => [p, frame(so, poseCol(sp.sheet, p) * c, sp.row * c, c, c)])); monCur = pose;
    monSp.scale.set(k); monSp.x = b.mon.cx + nd.dx * b.mon.size; monY = b.mon.top + b.mon.size + nd.dy * b.mon.size; monSp.y = monY;
    { const bb = monBody(sp.sheet.src, sp.row, sp.sheet.poses.idle, c).split(',').map(Number), cs = c * k, l = monSp.x - cs / 2, tp = monY - cs; monBB = bb.length === 4 && bb.every((v) => !isNaN(v)) ? { x0: l + bb[0]! * cs, y0: tp + bb[1]! * cs, x1: l + bb[2]! * cs, y1: tp + bb[3]! * cs } : { x0: l + cs * 0.2, y0: tp + cs * 0.2, x1: l + cs * 0.8, y1: tp + cs * 0.95 }; } // 🌑 #67 눈 · 빛 구멍 자리
    monK = k; monX = monSp.x; monCell = c; monRuneAt = (p) => (sp.rune ? runeAt(sp.sheet, sp.row, poseCol(sp.sheet, p)) : null);
    if (sp.rune) { if (!monRune) { monRune = txt('', 'title', true, 0xffffff); monRune.anchor.set(0.5); monRune.style.stroke = { color: 0x0b3a52, width: 4 }; monC.addChild(monRune); } monRune.text = sp.rune; placeRune(pose); } else if (monRune) monRune.visible = false;
    const f: (ColorMatrixFilter | GlowFilter)[] = [];
    if (sp.hue) { const m = new ColorMatrixFilter(); m.hue(sp.hue, false); f.push(m); }
    if (sp.elite && !s.shadow) f.push(new GlowFilter({ color: 0xffc94a, distance: 10, outerStrength: 2, innerStrength: 0, quality: 0.2 })); // 🎲 대장 = 금빛 테두리 (왕관 그림 전)
    if (s.shadow) { const m = new ColorMatrixFilter(); m.brightness(0.08, false); f.push(m, new GlowFilter({ color: 0xe5484d, distance: 12, outerStrength: 2.2, innerStrength: 0, quality: 0.2 })); } // 🌫 정찰 = 붉은 테두리 실루엣 (📺 시안 2026-11-14)
    baseF = f; monSp.filters = stoned ? [...f, greyF] : f;
    holeSp.filters = sp.hue ? [(() => { const m = new ColorMatrixFilter(); m.hue(sp.hue!, false); return m; })()] : []; // 🔥 빛 구멍 = 원래 색
  }
  // ── 체력 막대 (몬스터 바로 위 · 굵게 · 숫자) ──
  // 🎯 #54 흰 잔상 (게시판 던전 공용 조각과 같은 꼴): 줄어든 만큼 흰 막대가 0.4초 머문 뒤 0.3초에 따라 줄어듦
  let lagP = 1, lagMax = 0, lagT: ReturnType<typeof setTimeout> | undefined, lagS: ArenaState | null = null;
  function drawHp(s: ArenaState) {
    hpC.removeChildren().forEach((c) => c.destroy());
    if (!s.hp || s.shadow) return;
    const b = arenaBox(W(), H(), s.boss, s.split, visOf(s)).hp, g = new Graphics(), r = b.h / 2, p = s.hp.max ? Math.max(0, s.hp.left) / s.hp.max : 0;
    lagS = s; if (s.hp.max !== lagMax || p >= lagP) { lagMax = s.hp.max; lagP = p; clearTimeout(lagT); lagT = undefined; }
    else if (!lagT) lagT = setTimeout(() => { const from = lagP, to = lagS?.hp?.max ? Math.max(0, lagS.hp.left) / lagS.hp.max : 0; tween(300, (q) => { lagP = from + (to - from) * q; if (lagS) drawHp(lagS); }, () => { lagT = undefined; }); }, 400);
    g.roundRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6, r + 3).fill({ color: 0x000000, alpha: 0.7 });
    g.roundRect(b.x, b.y, b.w, b.h, r).fill({ color: 0x2a0d10 });
    if (lagP > p) g.roundRect(b.x, b.y, Math.max(b.h, b.w * lagP), b.h, r).fill({ color: 0xffffff, alpha: 0.6 });
    if (p > 0) g.roundRect(b.x, b.y, Math.max(b.h, b.w * p), b.h, r).fill({ color: 0xe5484d });
    g.roundRect(b.x, b.y, b.w, b.h * 0.45, r).fill({ color: 0xffffff, alpha: 0.12 });
    const n = txt(`${s.hp.left} / ${s.hp.max}`, 'body', true, 0xffffff); n.anchor.set(0.5); n.x = b.x + b.w / 2; n.y = b.y + b.h / 2;
    const lab = txt(s.hpLabel, 'body', true, 0xffffff); lab.anchor.set(0.5, 1); lab.x = b.x + b.w / 2; lab.y = b.y - H() * 0.006;
    hpC.addChild(g, n, lab);
  }
  // ── 용사단 ──
  type HeroV = { c: Container; sp: Sprite; name: Text; tex: Texture[] | null; /** ✨ 숨쉬기 빛 칸 */ gl?: Sprite; gtex?: Texture[] | null; atk: Texture[] | null; rows: Texture[][] | null; tp: HPose | ''; tu: number; t0: number; bp: HPose | ''; b0: number; cur: HPose | ''; busy: boolean; key: string; x: number; y: number; s: number; /** 🔥 #67 탐사대 걸음 */ exDx?: number; exDy?: number; exS?: number; exDir?: number };
  const heroes = new Map<string, HeroV>(); let heroT = 0, heroF = 0, partyKey = '';
  async function drawParty(s: ArenaState) {
    const slots = partyLayout(s.heroes.length, W(), H(), s.split), key = s.heroes.map((h) => `${h.u}:${h.hero}`).join(',') + `|${W()}|${H()}|${s.split}`;
    const keep = new Set(s.heroes.map((h) => h.u));
    for (const [u, h] of heroes) if (!keep.has(u)) { h.c.destroy({ children: true }); heroes.delete(u); }
    for (let i = 0; i < s.heroes.length; i++) {
      const hh = s.heroes[i]!, sl = slots[i]!;
      let v = heroes.get(hh.u);
      if (!v) { const c = new Container(), sp = new Sprite(), name = txt('', 'small', true, 0xffffff); sp.anchor.set(0.5, 1); name.anchor.set(0.5, 0); c.addChild(sp, name); partyC.addChild(c); v = { c, sp, name, tex: null, atk: null, rows: null, tp: '', tu: 0, t0: 0, bp: '', b0: 0, cur: '', busy: false, key: '', x: 0, y: 0, s: 1 }; heroes.set(hh.u, v); }
      const hk = `${hh.hero}|${sl.s.toFixed(3)}`;
      v.x = sl.x; v.y = sl.y; v.s = sl.s; v.c.x = sl.x; v.c.y = sl.y; v.c.zIndex = Math.round(sl.y);
      if (v.key !== hk) {
        v.key = hk;
        const url = `${import.meta.env.BASE_URL}art/heroes/${heroOf(hh.hero).sprite || 'hero-sword-v3c.webp'}`, nd = heroNudge(hh.hero, 0), g = heroGeo(hh.hero);
        // 새 화풍 세밀 시트(칸 192 × 144 · k=2) · 옛 80 × 64 둘 다: 칸 자르기 = 그림 칸 · 배율 = s ÷ k · 발 = 칸 아래 base
        const i8 = idle8Of(hh.hero); // 🫁 #169 대기 8프레임
        if (i8) void src(i8).then((so) => { if (v!.key !== hk) return; v!.tex = Array.from({ length: IDLE8.frames }, (_, k) => frame(so, k * HERO.w, hh.hero * HERO.h, HERO.w, HERO.h)); });
        const hd8 = !i8 ? idle8HdOf(hh.hero) : null; // 🫁 #63 세밀화 숨쉬기 8장 띠 (칸 = v5 칸과 같은 크기 · 같은 발 자리) · 못 받으면 v5 시트 4칸
        if (hd8) void src(hd8).then((so) => { if (v!.key !== hk) return; v!.tex = Array.from({ length: IDLE8.frames }, (_, k) => frame(so, k * g.cw, 0, g.cw, g.ch)); }).catch(() => {});
        const gw = glowOf(hd8); if (v.gl) { v.gl.destroy(); v.gl = undefined; v.gtex = null; } // ✨ 숨쉬기 빛 칸 (같은 자리 · 같은 배율 · 몸 위)
        if (gw) { const gl = new Sprite(); v.gl = gl; gl.visible = false; v.c.addChildAt(gl, v.c.getChildIndex(v.sp) + 1); void src(gw).then((so) => { if (v!.key !== hk || v!.gl !== gl) return; v!.gtex = Array.from({ length: IDLE8.frames }, (_, k) => frame(so, k * g.cw, 0, g.cw, g.ch)); }).catch(() => {}); }
        void src(url).then((so) => { if (v!.key !== hk) return; if (!i8 && !(hd8 && v!.tex?.length === IDLE8.frames)) v!.tex = Array.from({ length: layoutOf(hh.hero).idle[0] }, (_, k) => frame(so, k * g.cw, HERO.idleRow * g.ch, g.cw, g.ch)); v!.rows = Array.from({ length: layoutOf(hh.hero).rows }, (_, r) => Array.from({ length: layoutOf(hh.hero).cols }, (_, k) => frame(so, k * g.cw, r * g.ch, g.cw, g.ch))); v!.atk = v!.rows[layoutOf(hh.hero).atkRow]!; /* 🧙 v12 = 시트마다 칸 배치 */ if (v!.tex) v!.sp.texture = v!.tex[0]!; });
        v.sp.anchor.set(0.5, (g.ch - g.base) / g.ch);
        const ix = i8 ? (IDLE8.nd[hh.hero]?.[0] ?? 0) : null, iy = i8 ? (IDLE8.nd[hh.hero]?.[1] ?? 0) : 0; // 대기 8프레임 = 그 칸의 정중앙 값
        v.sp.scale.set((sl.flip ? -sl.s : sl.s) / g.k, sl.s / g.k); v.sp.x = (sl.flip ? -(ix ?? nd.dx) : (ix ?? nd.dx)) * sl.s; v.sp.y = (ix != null ? iy : nd.dy) * sl.s;
        if (v.gl) { v.gl.anchor.copyFrom(v.sp.anchor); v.gl.scale.copyFrom(v.sp.scale); v.gl.x = v.sp.x; v.gl.y = v.sp.y; }
      }
      const awk = awkFx(Number(hh.hero)); v.name.text = `${hh.ok ? '✓ ' : hh.off ? (hh.offK === 'scr' ? '📵 ' : '📶✕ ') : ''}${(s.ex || []).includes(hh.u) ? '🔥 ' : ''}${awk ? '✦ ' : ''}${hh.name}`; v.name.style.fill = hh.ok ? 0x4cc38a : awk ? 0xffd25a : 0xffffff; // ⚡ #83 A2 각성 = ✦ + 금빛 이름 (맞힘 ✓ = 초록 먼저) // 🔥 #67 탐사대 표식 v.name.style.fill = hh.ok ? 0x4cc38a : hh.off ? 0xff8a80 : 0xffffff; v.name.y = H() * 0.004;
      v.c.alpha = 1; // 📶 끊긴 학생 = 투명하게 하지 않음 · 머리 위 📶✕ 만 (📜 2026-11-17)
    }
    partyC.sortableChildren = true;
    partyKey = key;
  }
  void partyKey;

  // ── ✨ 연출 ──
  function float(text: string, x: number, y: number, k: keyof typeof TV_FS, color: number, ms = 1100) {
    const t = txt(text, k, true, color); t.anchor.set(0.5, 1); t.x = x; t.y = y; fx.addChild(t);
    tween(ms, (p) => { t.y = y - H() * 0.08 * ease(p); t.alpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3; }, () => t.destroy());
  }
  function hit(u: string, dmg: number, kind: 'hit' | 'miss' | 'practice') {
    const v = heroes.get(u); if (!v || !monSp) return;
    const dir = v.x < monCx ? 1 : -1, x0 = v.x, dx = Math.min(Math.abs(monCx - v.x) * 0.35, W() * 0.08) * dir;
    setPose(v, 'attack', 480); // 🎞 공격 줄 4칸 (정식 0.48초 한 바퀴) · 틀림 = 끝에 맞음 줄
    tween(380, (p) => { const q = p < 0.5 ? ease(p * 2) : ease((1 - p) * 2); v.c.x = x0 + dx * q; }, () => { v.c.x = x0; if (kind === 'miss') setPose(v, 'hit', 500); });
    // 몬스터 깜빡 · 흔들
    const m = monSp, mx = m.x;
    setTimeout(() => {
      void mx; monHit(dmg, kind); if (kind === 'hit') slash();
    }, 170);
  }
  function stone(on: boolean) { if (on === stoned) return; stoned = on; if (monSp) monSp.filters = on ? [...baseF, greyF] : baseF; }
  function heroVisible(u: string, on: boolean) { const v = heroes.get(u); if (v) v.c.visible = on; }
  // 🎆 화려한 연출
  const JS = { shards: 0, far: 0, wave: false, shake: 0, stops: 0 };
  let fancy = juiceDefault(), killArm = 0, killT: ReturnType<typeof setTimeout> | undefined, shakeOn = false;
  const whiteF = new ColorMatrixFilter(); whiteF.matrix = [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0];
  function shake(lv: number) {
    if (lv > JS.shake) JS.shake = lv; if (!lv || shakeOn) return; shakeOn = true; const a = H() * JUICE.SHAKE[lv]!, t0 = performance.now(), ms = JUICE.SHAKE_MS[lv]!;
    const f = () => { const k = 1 - (performance.now() - t0) / ms; if (k <= 0) { root.x = root.y = 0; shakeOn = false; app.ticker.remove(f); return; } root.x = Math.round((Math.random() * 2 - 1) * a * k * k); root.y = Math.round((Math.random() * 2 - 1) * a * k * k); };
    app.ticker.add(f);
  }
  function flash(m: Sprite) { const f0 = m.filters ? [...(m.filters as ColorMatrixFilter[])] : []; m.filters = [...f0.slice(-1), whiteF]; setTimeout(() => { if (!m.destroyed) m.filters = stoned ? [...baseF, greyF] : baseF; }, JUICE.FLASH_MS); } // 필터 동시 2개까지
  function pop(text: string, perfect: boolean, ult = false) { // 🎯 #54 TV = 크기 그대로 · 단계 색 (필살 = 금빛 주황 · 퍼펙트 = 노랑 · 보통 = 흰)
    const x = monCx + (Math.random() - 0.5) * monSize * 0.3, y = monTop + monSize * 0.35, t = txt(text, 'big', true, ult ? 0xffb84a : perfect ? 0xffd25a : 0xffffff); t.anchor.set(0.5, 1); t.x = x; t.y = y; fx.addChild(t);
    if (!perfect) t.style.stroke = { color: 0xb3261e, width: Math.max(3, H() * 0.006) }; const k0 = perfect ? JUICE.NUM_PERFECT : 1;
    tween(1100, (p) => { const q = p < 0.18 ? p / 0.18 : 1; t.scale.set(k0 * (JUICE.NUM_POP - (JUICE.NUM_POP - 1) * ease(q))); t.y = y - H() * 0.09 * ease(p); t.alpha = p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28; }, () => t.destroy());
  }
  function kill() {
    killArm = 0; clearTimeout(killT); const m = monSp; if (!m || !fancy) return;
    slowUntil = performance.now() + JUICE.SLOW_MS; shake(3);
    // 💥 충격파 고리 (root 에 0.3초 · 끝나면 뗌)
    const cx = monCx, cy = monTop + monSize * 0.55, wf = new ShockwaveFilter({ center: { x: cx, y: cy }, amplitude: 30, wavelength: 140, brightness: 1.25, speed: Math.max(600, monSize * 4), radius: Math.max(W(), H()), time: 0 });
    root.filters = [wf]; JS.wave = true; const t0 = performance.now(); const wv = () => { const e = (performance.now() - t0) / 1000; wf.time = e; if (e * 1000 > JUICE.WAVE_MS) { root.filters = []; app.ticker.remove(wv); } }; app.ticker.add(wv);
    // 🧩 조각으로 쪼개져 사라지는 기믹 = 없앰 (📜 2026-11-14 선생님 문제점 2 · 사라졌다 몸통이 돌아오던 버그 포함) → 쓰러진 자세(down) 그대로 · 충격파 · 느리게 · 흔들림만
    JS.shards = 0; JS.far = 0; void m;
  }
  let tintC = 0xffffff, tintUntil = 0;
  function monSuck() { // 🕳 #99-1 (폰 attack.ts suckMon 과 같은 박자 · 0.4초 빨려 듦 → 0.25초 튕김)
    const m = monSp; if (!m) return; const sx = m.scale.x, sy = m.scale.y, r0 = m.rotation;
    tween(400, (p) => { const e = p * p; m.scale.set(sx * (1 - 0.55 * e), sy * (1 - 0.55 * e)); m.rotation = r0 - 0.28 * e; m.tint = 0x8a6bff; }, () => tween(250, (p) => { const k = 0.45 + 0.55 * p + Math.sin(p * Math.PI) * 0.12; m.scale.set(sx * k, sy * k); m.rotation = r0 - 0.28 * (1 - p); }, () => { m.scale.set(sx, sy); m.rotation = r0; m.tint = performance.now() < tintUntil ? tintC : 0xffffff; }));
  }
  function monTint(color: number, ms: number) { tintC = color; tintUntil = performance.now() + ms; const m = monSp; if (m) m.tint = color; const back = () => { if (performance.now() >= tintUntil) { tintC = 0xffffff; if (monSp) monSp.tint = 0xffffff; } else setTimeout(back, 120); }; setTimeout(back, ms); }
  function monHit(dmg: number, kind: 'hit' | 'miss' | 'practice', o: HitO = {}) {
    const m = monSp; if (!m) return; const mx = m.x;
    if (kind !== 'hit') { if (kind === 'practice') float('연습', monCx, monTop + monSize * 0.45, 'title', 0xcfd3db, 900); return; } // 📜 2026-11-15 틀림 = 「MISS」 글자 없음 · 튕김 모션만
    mflash = 'hit'; mflashUntil = performance.now() + 320; // 🎲 맞음 칸(움찔)
    const wob = () => { m.tint = 0xff6b6b; tween(260, (p) => { m.x = mx + Math.sin(p * Math.PI * 6) * W() * 0.006 * (1 - p); }, () => { m.tint = performance.now() < tintUntil ? tintC : 0xffffff; m.x = mx; }); };
    if (!fancy) { wob(); if (dmg > 0) float(`-${dmg}`, monCx + (Math.random() - 0.5) * monSize * 0.3, monTop + monSize * 0.35, 'big', 0xffd166); return; }
    const perfect = !!o.perfect, last = dmg > 0 && killArm > 0;
    stopUntil = performance.now() + (perfect ? JUICE.STOP_PERFECT_MS : JUICE.STOP_MS); JS.stops++; flash(m); wob();
    if (dmg > 0) pop(`-${dmg}`, perfect || !!o.ult, !!o.ult);
    if (last) kill(); else shake(o.ult ? 2 : perfect || dmg >= 3 ? 1 : 0);
  }
  /** 🪨 #54 체력 75 · 50 · 25% 넘음 = 쿵 흔들 + 흰 번쩍 (게시판 던전 금 단계와 같은 때) */
  function crack() { const m = monSp; if (!m || !fancy) return; flash(m); shake(1); }
  function armKill() { if (!fancy) return; killArm = performance.now(); clearTimeout(killT); killT = setTimeout(() => { if (killArm) kill(); }, 1500); }
  function slash() {
    const g = new Graphics(), cx = monCx, cy = monTop + monSize * 0.5, r = monSize * 0.32;
    g.moveTo(cx - r, cy - r * 0.6).lineTo(cx + r, cy + r * 0.6).stroke({ width: Math.max(4, H() * 0.012), color: 0xffffff, alpha: 0.95, cap: 'round' });
    fx.addChild(g); tween(220, (p) => { g.alpha = 1 - p; g.scale.set(1 + p * 0.05); }, () => g.destroy());
  }
  /** 💚 힐 반짝이: 용사 몸 둘레에서 위로 흩어지는 초록 마름모 n개 · 0.8초 · 이펙트 층 맨 아래(글자 · 공격 연출을 가리지 않음) */
  function sparkle(u: string, n: number) {
    const v = heroes.get(u); if (!v) return;
    const hh = HERO.h * v.s, cx = v.x, cy = v.y - hh * 0.45, r0 = Math.max(4, H() * 0.008) * Math.min(1.6, Math.max(0.8, v.s));
    for (let i = 0; i < n; i++) {
      const g = new Graphics(), r = r0 * (0.7 + Math.random() * 0.6), a0 = (i / n) * Math.PI * 2 + Math.random() * 0.6, d0 = hh * (0.18 + Math.random() * 0.14);
      g.moveTo(0, -r).lineTo(r * 0.55, 0).lineTo(0, r).lineTo(-r * 0.55, 0).closePath().fill({ color: i % 3 ? 0x6ee7a0 : 0xd7ffe6 });
      const x0 = cx + Math.cos(a0) * d0, y0 = cy + Math.sin(a0) * d0 * 0.6, rise = hh * (0.35 + Math.random() * 0.25), drift = (Math.random() - 0.5) * hh * 0.25, dl = Math.random() * 120;
      g.x = x0; g.y = y0; g.alpha = 0; fx.addChildAt(g, 0);
      setTimeout(() => tween(800, (p) => { g.x = x0 + drift * p; g.y = y0 - rise * ease(p); g.alpha = p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85; g.scale.set(1 - p * 0.4); g.rotation = p * 1.2; }, () => g.destroy()), dl);
    }
  }
  function exp(u: string, text: string, color = 0xf5b84a) { const v = heroes.get(u); if (v) float(text, v.x, v.y - HERO.h * v.s * 0.95, 'body', color, 1400); }
  let ban: Container | null = null;
  function banner(text: string | null) {
    if (ban) { ban.destroy({ children: true }); ban = null; }
    if (!text) return;
    const c = new Container(), t = txt(text, 'big', true, 0xffd166), pad = H() * 0.02, g = new Graphics();
    t.anchor.set(0.5); g.roundRect(-t.width / 2 - pad * 2, -t.height / 2 - pad, t.width + pad * 4, t.height + pad * 2, pad).fill({ color: 0x08090c, alpha: 0.78 }).stroke({ width: 3, color: 0xf5b84a });
    c.addChild(g, t); c.x = st?.split ? W() * 0.27 : W() / 2; c.y = H() * 0.5; fx.addChild(c); ban = c;
    tween(260, (p) => { const k = 0.6 + 0.4 * ease(p); c.scale.set(k); c.alpha = p; });
  }

  // 🧊 얼음 (📜 2026-11-14 선생님 「네모나게 꽁꽁 얼어버린 거 말고 용사 이미지 푸른색으로 칠해지면서 군데군데 얼음 결정 조각 붙은 걸로」 · 폰 IceBlock 과 같은 모양)
  //   용사마다 그림이 푸르게(tint 0x6fc4ff) · 몸 군데군데 얼음 결정 6개가 0.05초씩 돋아남 · ms 뒤 결정이 녹아 흘러내리며(0.6초) 원래 색
  let ice: (Graphics | Sprite)[] = [], iceT: ReturnType<typeof setTimeout>[] = [];
  const XT: [number, number, number, number][] = [[0.46, 0.18, 1.0, -15], [0.36, 0.4, 0.9, 20], [0.6, 0.42, 1.1, -30], [0.44, 0.6, 0.8, 10], [0.56, 0.74, 1.0, 35], [0.4, 0.82, 0.85, -25]];
  // 🎨 결정 그림 (ice-crystal 8칸 · 그림을 못 받으면 = 코드 결정)
  const crTex: Texture[] = [];
  void src(ICE.crystal.src).then((so) => { for (let k = 0; k < ICE.crystal.n; k++) crTex.push(new Texture({ source: so, frame: new Rectangle(k * ICE.crystal.cell, 0, ICE.crystal.cell, ICE.crystal.cell) })); }).catch(() => {});
  const CR_PICK = [2, 0, 6, 4, 7, 1];
  function crystal(x: number, y: number, h: number, rot: number, i = 0): Graphics | Sprite {
    if (crTex.length >= 8) { const sp = new Sprite(crTex[CR_PICK[i % CR_PICK.length]!]!); sp.anchor.set(0.5); sp.width = sp.height = h * 1.4; sp.x = x; sp.y = y; sp.rotation = (rot * Math.PI) / 180; return sp; }
    const g = new Graphics(), w = h * 0.62;
    g.poly([0, -h / 2, w * 0.32, -h * 0.16, w * 0.14, h / 2, -w * 0.14, h / 2, -w * 0.32, -h * 0.16]).fill({ color: 0x8fd6ff, alpha: 0.95 }).stroke({ width: Math.max(1, h * 0.06), color: 0x1d5f94, alpha: 0.9 });
    g.poly([0, -h / 2, w * 0.16, -h * 0.12, 0, h * 0.1, -w * 0.16, -h * 0.12]).fill({ color: 0xffffff, alpha: 0.95 });
    g.x = x; g.y = y; g.rotation = (rot * Math.PI) / 180; return g;
  }
  function unfreeze(now: boolean) {
    iceT.forEach(clearTimeout); iceT = []; const gs = ice; ice = [];
    const back = () => { for (const v of heroes.values()) v.sp.tint = 0xffffff; };
    if (now) { gs.forEach((g) => g.destroy()); back(); return; }
    const y0 = gs.map((g) => g.y);
    const sy = gs.map((g) => g.scale.y); tween(600, (p) => gs.forEach((g, k) => { g.alpha = 1 - p; g.y = y0[k]! + p * H() * 0.02; g.scale.y = sy[k]! * (1 - 0.5 * p); }), () => { gs.forEach((g) => g.destroy()); });
    back();
  }
  function freeze(ms: number) {
    unfreeze(true);
    for (const v of heroes.values()) {
      const b = v.sp.getBounds(), p = fx.toLocal({ x: b.x, y: b.y }), w = Math.abs(b.width), h = b.height;
      v.sp.tint = 0x6fc4ff;
      XT.forEach(([a, c, k, r], i) => { iceT.push(setTimeout(() => { const g = crystal(p.x + a * w, p.y + c * h, h * 0.16 * k, r, i), s1 = g.scale.x; g.scale.set(s1 * 0.2); fx.addChild(g); ice.push(g); tween(120, (q) => g.scale.set(s1 * (0.2 + 0.8 * q))); }, i * 50)); });
    }
    iceT.push(setTimeout(() => unfreeze(false), ms));
  }
  function setPose(v: HeroV, p: HPose | '', ms?: number) { const t = performance.now(); if (ms) { v.tp = p; v.t0 = t; v.tu = t + ms; } else if (v.bp !== p) { v.bp = p; v.b0 = t; } }
  function pose(u: string, p: HPose | '', ms?: number) { for (const [k, v] of heroes) if (u === '*' || u === k) setPose(v, p, ms); }
  let raf = 0;
  return {
    kind: 'pixi', fx,
    size: () => ({ W: W(), H: H() }),
    update(s) {
      st = s; cancelAnimationFrame(raf);
      raf = requestAnimationFrame(async () => { await drawMon(s); drawHp(s); await drawParty(s); if (s.shadow && !scoutOn && st === s) scoutStart(s); else if (!s.shadow && scoutOn) scoutEnd(); }); // 🌑 #67 정찰 들어감 · 나옴
    },
    hit, exp, sparkle, banner, freeze, pose, monTint, monSuck, crack, monPose: (p, ms) => { mflash = p; mflashUntil = performance.now() + ms; }, monNow: () => monCur, monSeen: () => { const a = [...monSeen]; monSeen.clear(); return a; }, poses: () => Object.fromEntries([...heroes].map(([k, v]) => [k, v.cur || 'idle'])), heroVisible, monHit, stone, armKill,
    juice: (on) => { if (on != null) fancy = on; return fancy; },
    juiceStats: () => ({ ...JS }),
    slash: (o, fall) => SL.add(o, fall),
    slashCfg: (c) => { if (c.fancy != null) SL.fancy = c.fancy; if (c.level !== undefined) SL.forceLevel = c.level; },
    slashStats: () => ({ fps: Math.round(SL.fps), level: SL.level, live: SL.live.length, queue: SL.queue.length }),
    destroy() { SL.destroy(); iceT.forEach(clearTimeout); clearTimeout(killT); cancelAnimationFrame(raf); tweens.clear(); try { app.destroy({ removeView: true }, { children: true }); } catch { /* 무시 */ } },
  };
}
