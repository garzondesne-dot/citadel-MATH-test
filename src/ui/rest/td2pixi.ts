// 🏰 축제 디펜스 TV 그림 = PixiJS 한 캔버스 (📜 12/3 「섞어 쓰기」 · 지금 TV 전투 엔진 그대로)
//   층 = 지도 · 몬스터(이모지 글자) · 체력 막대 · 빛 입자(가산 혼합 · 화면 해상도) · 용사 그림은 HTML 위층(HeroSprite)
//   이 파일은 TV 에서만 import() 로 불림 → 학생 폰 번들에 PixiJS 가 들어가지 않음
//   🎚 자동 화질 단계: 2 = 입자 가득 · 1 = 반 · 0 = 고리만 (1초 평균 프레임이 느리면 내림 · 8초 넉넉하면 올림)
import { Application, Assets, Container, Graphics, Rectangle, Sprite, Text, Texture } from 'pixi.js';
import type { Sim, Fx } from '../../rest/td2';
import { TYPES } from '../../rest/td2';
import type { TdMap } from '../../rest/td';
import { artUrl, TD2_CASTLE, TD2_MON, type Td2Sheet } from '../manifest';
import { feat } from '../../school/features.svelte';

/** 🎆 손맛 켬? = 「동작 줄이기」(기기) · 🧩 수업 연출 스위치(juice) · ?fancy=0 · 이 기기 「화려한 연출 끔」이면 끔 (TV 레이드 arena 와 같은 규칙) */
export const calmTv = () => { try { if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return true; if (!feat('juice')) return true; if (typeof location !== 'undefined' && /[?&]fancy=0\b/.test(location.search)) return true; return localStorage.getItem('citadel-fancy') === '0'; } catch { return false; } };

export interface TdScene {
  frame(S: Sim | null, now: number): void; tier(): number; stats(): { fps: number; tier: number; parts: number; shake: number; stops: number; drops: number }; destroy(): void;
  /** 화면 흔들림 (px 은 화면 1칸의 몇 배 · 초) · 번쩍 (색 · 세기 · 초) · 「동작 줄이기」면 흔들림 없음 · 번쩍은 약하게 */
  shake(amp: number, dur: number): void; flash(col: number, a: number, dur: number): void;
  /** 🎆 짧은 멈춤이 남은 ms (계산도 그만큼 쉼) · 느리게 배율 (보스 처치 0.4초 = 0.3) */
  hold(now: number): number; slow(now: number): number; calm: boolean;
}
const MON: Record<string, string> = { n: '👾', f: '🐺', t: '🪨', b: '🐲' };
const CAP = [90, 260, 700];
const COL: Record<string, number[]> = { pf: [0xffe27a, 0xffb347, 0xffffff], gd: [0x9ef0ff, 0x6aa3ff], bomb: [0xff7a1a, 0xffd25a, 0xff4a2a], brick: [0x8dff9e, 0xffffff], ice: [0xbfe8ff, 0xffffff], boss: [0xffe27a, 0xff7a1a, 0xffffff, 0xff6ad5], kill: [0xffffff, 0xffd25a] };

function dotTexture(): Texture {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return Texture.from(c);
}
interface Part { s: Sprite; vx: number; vy: number; life: number; age: number; grow: number; drag: number }
interface Ring { g: Graphics; x: number; y: number; r0: number; r1: number; age: number; life: number; col: number; w: number }

/** castleOn = 성 그림을 그림 (옛 지도 그림엔 성이 그려져 있어 겹치므로 새 지도 td2-m · 지도 그림 없음일 때만) */
export async function makeScene(host: HTMLElement, map: TdMap, art: string | null, castleOn = false, calm = calmTv()): Promise<TdScene | null> {
  const app = new Application();
  try { await app.init({ resizeTo: host, backgroundAlpha: 0, antialias: true, preference: 'webgl', autoDensity: true, resolution: Math.min(2, window.devicePixelRatio || 1) }); }
  catch { return null; }
  host.appendChild(app.canvas); app.canvas.style.position = 'absolute'; app.canvas.style.inset = '0';
  app.ticker.stop(); // 그리기 = 밖의 rAF 한 줄에서 (frame)
  const bg = new Container(), monL = new Container(), barL = new Graphics(), shotL = new Graphics(), ringL = new Container(), partL = new Container(), txtL = new Container();
  partL.blendMode = 'add'; ringL.blendMode = 'add';
  const world = new Container(), flashG = new Graphics();
  world.addChild(bg, shotL, monL, barL, ringL, partL, txtL); app.stage.addChild(world, flashG);
  const u = () => app.screen.width / 16;
  // ── 지도 ──
  let bgSprite: Sprite | null = null; const bgG = new Graphics(); bg.addChild(bgG);
  const drawBg = () => {
    const U = u(), W = app.screen.width, H = app.screen.height;
    bgG.clear().rect(0, 0, W, H).fill(map.theme.bg[0]);
    if (bgSprite) { bgSprite.width = W; bgSprite.height = H; return; }
    map.paths.forEach((p) => { bgG.moveTo(p[0]![0] * U, p[0]![1] * U); p.slice(1).forEach(([x, y]) => bgG.lineTo(x * U, y * U)); bgG.stroke({ width: U * 0.86, color: map.theme.edge, join: 'round', cap: 'round' }); bgG.moveTo(p[0]![0] * U, p[0]![1] * U); p.slice(1).forEach(([x, y]) => bgG.lineTo(x * U, y * U)); bgG.stroke({ width: U * 0.7, color: map.theme.path, join: 'round', cap: 'round' }); });
  };
  if (art) Assets.load<Texture>(art).then((tx) => { if (/td2-map-/.test(art)) tx.source.scaleMode = 'nearest'; /* 🎨 td2-m 지도 = 512×288 도트 → 또렷하게 키움 */ bgSprite = new Sprite(tx); bg.addChild(bgSprite); drawBg(); }).catch(() => { /* 그림 없음 = 색 길 */ });
  drawBg();
  // ── 몬스터 = 🎨 그림 시트가 있으면 그림 · 없으면 이모지 글자 (id → 하나) ──
  const monT = new Map<number, Sprite | Text>(), prevX = new Map<number, number>();
  const sheetF: Partial<Record<string, Texture[]>> = {}; let castleF: Texture[] | null = null; let castle: Sprite | null = null;
  const slice = (tx: Texture, cell: number, n: number) => { tx.source.scaleMode = 'nearest'; const cols = Math.max(1, Math.round(tx.width / cell)); return Array.from({ length: n }, (_, i) => new Texture({ source: tx.source, frame: new Rectangle((i % cols) * cell, Math.floor(i / cols) * cell, cell, cell) })); };
  (Object.entries(TD2_MON) as [string, Td2Sheet][]).forEach(([ty, sh]) => { void Assets.load<Texture>(artUrl(sh.src)).then((tx) => { sheetF[ty] = slice(tx, sh.cell, Math.round(tx.height / sh.cell) * sh.cols); }).catch(() => { /* 없음 = 이모지 */ }); });
  if (TD2_CASTLE && castleOn) { const C = TD2_CASTLE; void Assets.load<Texture>(artUrl(C.src)).then((tx) => { castleF = slice(tx, C.cell, 4); castle = new Sprite(castleF[0]); castle.anchor.set(0.5, 0.82); monL.addChildAt(castle, 0); }).catch(() => { /* 없음 */ }); }
  const frameOf = (ty: string, m: { dead: boolean; deadAt?: number; hitAt?: number }, t: number): Texture | null => {
    const F = sheetF[ty], sh = TD2_MON[ty as 'n']; if (!F || !sh) return null;
    if (m.dead) { const k = Math.min(sh.die.length - 1, Math.floor(((t - (m.deadAt ?? t)) / 0.6) * sh.die.length)); return F[sh.die[Math.max(0, k)]!] ?? null; }
    if (m.hitAt != null && t - m.hitAt < 0.12) return F[sh.hit] ?? null;
    return F[sh.walk[Math.floor(t * (ty === 'b' ? 5 : 8)) % sh.walk.length]!] ?? null;
  };
  // ── 입자 · 고리 ──
  const dot = dotTexture(), parts: Part[] = [], rings: Ring[] = [], pool: Sprite[] = [];
  let tierN = 2, lastT = performance.now(), frames: number[] = [], goodFor = 0, fps = 60;
  const spawn = (x: number, y: number, n: number, cols: number[], speed: number, size: number, life: number, up = 0) => {
    const room = CAP[tierN]! - parts.length, k = Math.min(n, Math.max(0, room)); const U = u();
    for (let i = 0; i < k; i++) {
      const s = pool.pop() ?? new Sprite(dot); s.anchor.set(0.5); s.tint = cols[i % cols.length]!; s.x = x; s.y = y; s.alpha = 1; const sc = (size * U * (0.5 + Math.random() * 0.8)) / 64; s.scale.set(sc);
      const a = Math.random() * Math.PI * 2, v = speed * U * (0.35 + Math.random() * 0.9);
      parts.push({ s, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up * U, life: life * (0.6 + Math.random() * 0.6), age: 0, grow: -0.4, drag: 2.2 }); partL.addChild(s);
    }
  };
  const ring = (x: number, y: number, r0: number, r1: number, col: number, life: number, w: number) => { const g = new Graphics(); ringL.addChild(g); rings.push({ g, x, y, r0, r1, age: 0, life, col, w }); };
  const amount = (n: number) => Math.round(n * [0.15, 0.5, 1][tierN]! * (calm ? 0.4 : 1));
  // 🎆 흔들림 · 번쩍 · 짧은 멈춤 · 느리게 (GAME-FEEL 4절: 멈칫 0.03 ~ 0.14초 · 흔들림 · 처치 슬로모션 0.4초)
  let shk = { amp: 0, until: 0, dur: 1 }, fl = { col: 0xffffff, a: 0, until: 0, dur: 1 }, stopUntil = 0, lastStop = 0, slowUntil = 0, nStop = 0, maxShake = 0;
  const shake = (amp: number, dur: number) => { if (calm) return; const n = performance.now(), px = amp * u() * 0.06; if (n < shk.until && shk.amp > px) return; shk = { amp: px, until: n + dur * 1000, dur: dur * 1000 }; maxShake = Math.max(maxShake, amp); };
  const flash = (col: number, a: number, dur: number) => { fl = { col, a: calm ? a * 0.4 : a, until: performance.now() + dur * 1000, dur: dur * 1000 }; };
  const stop = (ms: number, gap = 0) => { if (calm) return; const n = performance.now(); if (gap && n - lastStop < gap) return; lastStop = n; stopUntil = Math.max(stopUntil, n + ms); nStop++; };
  // 🎁 떨어지는 것 (💣 · 🧱 · ❄): 위에서 떨어져 닿으면 then()
  interface Drop { t: Text; x: number; y0: number; y1: number; t0: number; dur: number; then?: () => void }
  const drops: Drop[] = []; let nDrop = 0;
  const drop = (emo: string, x: number, y: number, delay: number, then?: () => void, size = 0.6) => { const U = u(), t = new Text({ text: emo, style: { fontSize: U * size } }); t.anchor.set(0.5, 1); t.x = x; t.y = -U; t.alpha = 0; txtL.addChild(t); drops.push({ t, x, y0: Math.max(-U, y - U * 4.5), y1: y, t0: performance.now() + delay * 1000, dur: 280, then }); nDrop++; };
  const castleAt = () => { const [ex, ey] = map.paths[0]![map.paths[0]!.length - 1]!; return [ex * u(), ey * u()] as const; };
  const floatTxt = (x: number, y: number, s: string, col: number, size: number) => {
    const t = new Text({ text: s, style: { fontFamily: 'Pretendard, sans-serif', fontSize: size, fontWeight: '900', fill: col, stroke: { color: 0x000000, width: Math.max(2, size / 8) } } }); t.anchor.set(0.5); t.x = x; t.y = y; txtL.addChild(t);
    const t0 = performance.now(); const tick = () => { const a = (performance.now() - t0) / 900; if (a >= 1 || t.destroyed) { if (!t.destroyed) t.destroy(); return; } t.y = y - a * u() * 0.8; t.alpha = a < 0.6 ? 1 : 1 - (a - 0.6) / 0.4; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  };
  const onFx = (e: Fx) => {
    const U = u(), x = (e.x ?? 8) * U, y = (e.y ?? 4.5) * U;
    if (e.k === 'pf') { ring(x, y, U * 0.2, (e.r ?? 2) * U, 0xffe27a, 0.55, U * 0.12); spawn(x, y, amount(34), COL.pf!, 3.2, 0.55, 0.8, 0.3); stop(40, 600); if ((e.v ?? 0) >= 3) floatTxt(x, y - U * 0.6, `🔥 ${e.v}연속`, 0xffd25a, U * 0.42); }
    else if (e.k === 'gd') { ring(x, y, U * 0.15, (e.r ?? 1.5) * U, 0x9ef0ff, 0.4, U * 0.07); spawn(x, y, amount(14), COL.gd!, 2.2, 0.4, 0.55); }
    else if (e.k === 'bomb') drop('💣', x, y, 0, () => { ring(x, y, U * 0.1, U * 1.6, 0xff7a1a, 0.5, U * 0.16); spawn(x, y, amount(60), COL.bomb!, 4, 0.7, 0.9, 0.4); shake(4, 0.22); flash(0xffb347, 0.18, 0.18); });
    else if (e.k === 'boss') { ring(x, y, U * 0.3, U * 5, 0xffe27a, 1.2, U * 0.25); ring(x, y, U * 0.2, U * 3, 0xff6ad5, 0.9, U * 0.12); spawn(x, y, amount(220), COL.boss!, 6, 0.9, 1.6, 0.2); stop(140); if (!calm) slowUntil = performance.now() + 140 + 400; shake(10, 0.6); flash(0xffffff, 0.55, 0.45); }
    else if (e.k === 'kill' && e.big) { spawn(x, y, amount(16), COL.kill!, 2, 0.4, 0.5); stop(80, 300); shake(2.5, 0.15); }
    else if (e.k === 'brick') { const [cx, cy] = castleAt(), n = Math.min(6, 1 + Math.ceil((e.v ?? 0) / 5)); for (let i = 0; i < n; i++) drop('🧱', cx + (i - (n - 1) / 2) * U * 0.35, cy - U * 0.2, i * 0.09, i === n - 1 ? () => { spawn(cx, cy, amount(70), COL.brick!, 2.2, 0.5, 1.2, 1.2); ring(cx, cy, U * 0.3, U * 1.8, 0x8dff9e, 0.6, U * 0.12); if (e.v) floatTxt(cx, cy - U, `🧱 +${e.v}`, 0x8dff9e, U * 0.55); } : undefined, 0.5); }
    else if (e.k === 'ice') { flash(0x9ed8ff, 0.3, 0.5); for (let i = 0; i < 6; i++) { const ix = (2 + i * 2.4) * U, iy = (1 + (i % 3) * 3) * U; drop('❄', ix, iy, i * 0.06, () => spawn(ix, iy, amount(20), COL.ice!, 1.5, 0.6, 1.4), 0.55); } }
    else if (e.k === 'leak') { const [cx, cy] = castleAt(), v = e.v ?? 2, big = v >= 5; ring(cx, cy, U * 0.3, U * (big ? 2.4 : 1.2), 0xff4a4a, big ? 0.7 : 0.4, U * (big ? 0.2 : 0.1)); floatTxt(cx, cy - U * 0.9, `-${v}`, 0xff6b6b, U * (big ? 0.8 : 0.45)); shake(v >= 40 ? 12 : big ? 5 : 1.5, v >= 40 ? 0.7 : 0.2); if (big) flash(0xff2a2a, v >= 40 ? 0.45 : 0.2, v >= 40 ? 0.6 : 0.25); }
  };
  const seenFx = new WeakSet<Fx>(); // 🐞 이미 그린 fx (시각 비교 = 같은 판 시간에 생긴 폰 톡 · 보급이 빠지던 것)
  const frame = (S: Sim | null, now: number) => {
    // 🎚 화질 단계
    const dtR = Math.min(0.1, (now - lastT) / 1000); lastT = now; frames.push(dtR); if (frames.length > 60) frames.shift();
    const avg = frames.reduce((a, b) => a + b, 0) / frames.length; fps = Math.round(1 / Math.max(1e-3, avg));
    if (frames.length >= 60 && avg > 1 / 40 && tierN > 0) { tierN--; frames = []; goodFor = 0; } else if (avg < 1 / 55) { goodFor += dtR; if (goodFor > 8 && tierN < 2) { tierN++; goodFor = 0; } } else goodFor = 0;
    const U = u(); drawBg();
    // 몬스터
    const seen = new Set<number>(); barL.clear(); shotL.clear();
    if (S) {
      S.mons.forEach((m) => {
        seen.add(m.id); let t = monT.get(m.id); const tex = frameOf(m.ty, m, S.t), big = TYPES[m.ty]?.big ?? 1;
        if (t && (t instanceof Sprite) !== !!tex) { t.destroy(); monT.delete(m.id); t = undefined; } // 그림이 막 들어옴
        if (!t) { t = tex ? new Sprite(tex) : new Text({ text: MON[m.ty] ?? '👾', style: { fontSize: 48 } }); t.anchor.set(0.5, tex ? 0.72 : 0.5); monL.addChild(t); monT.set(m.id, t); }
        if (t instanceof Sprite && tex) { t.texture = tex; const sz = U * 0.95 * big; const px = prevX.get(m.id) ?? m.x; const left = m.x < px - 1e-4; t.width = sz; t.height = sz; if (left) t.scale.x = -Math.abs(t.scale.x); prevX.set(m.id, m.x); t.alpha = m.dead ? Math.max(0, 1 - (S.t - (m.deadAt ?? S.t) - 0.4) / 0.4) : 1; }
        else if (t instanceof Text) { t.style.fontSize = U * 0.55 * big; t.alpha = m.dead ? Math.max(0, 1 - (S.t - (m.deadAt ?? S.t)) / 0.6) : 1; }
        t.x = m.x * U; t.y = m.y * U;
        if (!m.dead) { const w = U * 0.6 * big, y = m.y * U - (tex ? U * (0.95 * 0.72 * big + 0.08) : U * 0.42 * big); /* 그림 = 머리 위 */ barL.rect(m.x * U - w / 2, y, w, U * 0.08).fill(0x000000); barL.rect(m.x * U - w / 2, y, w * Math.max(0, m.hp / m.max), U * 0.08).fill(m.ty === 'b' ? 0xff6ad5 : 0xe5484d); }
      });
      // 평타 선 (0.15초)
      S.fx.forEach((e) => { if (e.k === 'shot' && S.t - e.t < 0.15) shotL.moveTo(e.x0! * U, e.y0! * U).lineTo(e.x! * U, e.y! * U).stroke({ width: U * 0.05, color: e.r ? 0x9ec5ff : 0xffe3b0, alpha: 1 - (S.t - e.t) / 0.15 }); });
      // 새 fx → 입자
      S.fx.forEach((e) => { if (seenFx.has(e)) return; seenFx.add(e); if (e.k !== 'shot' && e.k !== 'dmg') onFx(e); });
    }
    monT.forEach((t, id) => { if (!seen.has(id)) { t.destroy(); monT.delete(id); prevX.delete(id); } });
    // 🏰 성 그림 (있으면): 체력 67↑ 멀쩡 · 34↑ 금 · 그 아래 거의 무너짐 · 이기면 불꽃놀이
    if (castle && castleF) { const [ex, ey] = map.paths[0]![map.paths[0]!.length - 1]!, L = S ? S.life : 100; castle.texture = castleF[S && S.done && S.win ? 3 : L >= 67 ? 0 : L >= 34 ? 1 : 2]!; castle.x = ex * U; castle.y = ey * U; castle.width = castle.height = U * 1.9; }
    // 입자 · 고리 움직임
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]!; p.age += dtR; const k = p.age / p.life; if (k >= 1) { partL.removeChild(p.s); pool.push(p.s); parts.splice(i, 1); continue; } p.vx *= 1 - p.drag * dtR; p.vy = p.vy * (1 - p.drag * dtR) + U * 0.6 * dtR; p.s.x += p.vx * dtR; p.s.y += p.vy * dtR; p.s.alpha = 1 - k * k; }
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]!; r.age += dtR; const k = r.age / r.life; if (k >= 1) { r.g.destroy(); rings.splice(i, 1); continue; } const e = 1 - (1 - k) * (1 - k); r.g.clear().circle(r.x, r.y, r.r0 + (r.r1 - r.r0) * e).stroke({ width: r.w * (1 - k), color: r.col, alpha: 1 - k }); }
    // 🎁 떨어지는 것
    const nowP = performance.now();
    for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]!, k = (nowP - d.t0) / d.dur; if (k < 0) continue; if (k >= 1) { d.t.destroy(); drops.splice(i, 1); d.then?.(); continue; } d.t.alpha = 1; d.t.y = d.y0 + (d.y1 - d.y0) * k * k; }
    // 흔들림 · 번쩍
    if (nowP < shk.until) { const k = (shk.until - nowP) / shk.dur; world.x = (Math.random() * 2 - 1) * shk.amp * k; world.y = (Math.random() * 2 - 1) * shk.amp * k; } else { world.x = 0; world.y = 0; }
    flashG.clear(); if (nowP < fl.until) flashG.rect(0, 0, app.screen.width, app.screen.height).fill({ color: fl.col, alpha: fl.a * ((fl.until - nowP) / fl.dur) });
    app.render();
  };
  return {
    frame, tier: () => tierN, stats: () => ({ fps, tier: tierN, parts: parts.length, shake: maxShake, stops: nStop, drops: nDrop }),
    shake, flash, calm,
    hold: (n: number) => Math.max(0, stopUntil - n), slow: (n: number) => (n < slowUntil && n >= stopUntil ? 0.3 : 1),
    destroy: () => { try { app.destroy(true, { children: true }); } catch { /* 이미 */ } },
  };
}
