// 🏰 축제 디펜스 (📜 2026-12-06 「새 디펜스 설계 틀」 22d654a1 · 시안 답 7cfbffb6 · 손발 #3 축제)
//   폰 할 일 하나 = ⚡ 반짝일 때 톡 (용사는 저절로 공격 · Perfect / Good = 필살기 · 놓쳐도 벌 없음)
//   웨이브 사이 재미 퀴즈(넌센스 2 + 상식 2 · 3지선다) → 정답자 수만큼 보급(🧱 성벽 · 💣 폭탄 · ❄ 얼음)
//   반 전체 = 성 하나(100) · 웨이브 4 + 👑 보스 · 한 판 305초 · 계산 · 그림 = 교실 TV 한 기기(옛 td 와 같음)
//   옛 td.ts 에서 = 지도 5개 · 길 모양만 빌림(옛 파일은 그대로 · 숨김)
import { MAPS, mapGet, type TdMap } from './td';
import { QS as AJ_QS } from './ajae';
import COMMON from './td2q.json';

export { MAPS, mapGet };
type Pt = [number, number];

// ── ⚙ 수치 (시안 = 머리 확인 · 리허설 뒤 여기만 다듬음) ──
export const T2 = {
  prep: 10, wave: 40, quiz: 15, boss: 60, res: 15,
  life: 100, leak: { n: 2, f: 2, t: 5, b: 40 } as Record<string, number>,
  cyc: 6, glow: 1, perf: 0.3,
  pf: { r: 2.2, k: 4 }, gd: { r: 1.5, k: 2 }, reach: 4.5,
  brickMax: 30, bombAt: [2, 5] as [number, number], iceSec: 5, iceK: 0.5,
  qShow: 3, dt: 0.05,
} as const;
export const SUPPLY = ['brick', 'bomb', 'ice', 'brick'] as const;
export type Supply = (typeof SUPPLY)[number];

/** ⏱ 시간표 (판 시간 초) · 웨이브 1~4 · 퀴즈 0~3 · 보스 = 웨이브 5 */
export type Phase = { k: 'prep' | 'wave' | 'quiz' | 'boss' | 'res'; a: number; b: number; w: number; q: number };
export const PHASES: Phase[] = (() => {
  const out: Phase[] = []; let t = 0;
  const add = (k: Phase['k'], len: number, w: number, q: number) => { out.push({ k, a: t, b: t + len, w, q }); t += len; };
  add('prep', T2.prep, 0, -1);
  for (let i = 0; i < 4; i++) { add('wave', T2.wave, i + 1, -1); add('quiz', T2.quiz, i + 1, i); }
  add('boss', T2.boss, 5, -1); add('res', T2.res, 5, -1);
  return out;
})();
export const TOTAL = PHASES[PHASES.length - 1]!.b; // 305
export const BOSS_END = PHASES.find((p) => p.k === 'boss')!.b;
export const phaseAt = (t: number): Phase => PHASES.find((p) => t < p.b) ?? PHASES[PHASES.length - 1]!;

// ── ⚡ 타이밍 (폰 판정 · TV 도 같은 식) ──
export function hash(s: string) { let a = 2166136261; for (const ch of s) a = Math.imul(a ^ ch.charCodeAt(0), 16777619) >>> 0; return a; }
/** 사람마다 반짝 시점 흩기 (0 ~ 5.9초) */
export const offOf = (uid: string) => (hash(uid) % 60) / 10;
export const fightAt = (t: number) => { const p = phaseAt(t); return p.k === 'wave' || p.k === 'boss'; };
/** 지금 주기 번호 · 주기 안 위치(0 ~ 6) */
export const cycleOf = (uid: string, t: number) => { const x = t - offOf(uid); const c = Math.floor(x / T2.cyc); return { c, at: x - c * T2.cyc }; };
/** 반짝 중인가 (싸우는 단계 · 주기 끝 1초) */
export const glowing = (uid: string, t: number) => fightAt(t) && cycleOf(uid, t).at >= T2.cyc - T2.glow;
/** 톡 판정: 'p' Perfect (가운데 0.3초) · 'g' Good · null = 아직(벌 없음) */
export function judge(uid: string, t: number): { c: number; j: 'p' | 'g' } | null {
  if (!glowing(uid, t)) return null;
  const { c, at } = cycleOf(uid, t), mid = T2.cyc - T2.glow / 2;
  return { c, j: Math.abs(at - mid) <= T2.perf / 2 ? 'p' : 'g' };
}

// ── 🗺 자리 (길 옆 · 사람 수만큼) ──
const segs = (paths: Pt[][]) => paths.flatMap((p) => p.slice(1).map((b, i) => [p[i]!, b] as [Pt, Pt]));
function dSeg(px: number, py: number, [a, b]: [Pt, Pt]) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / L2)); return Math.hypot(px - (a[0] + k * dx), py - (a[1] + k * dy)); }
export const dPath = (m: TdMap, x: number, y: number) => Math.min(...segs(m.paths).map((s) => dSeg(x, y, s)));
export const endOf = (m: TdMap): Pt => { const p = m.paths[0]!; return p[p.length - 1]!; };
export const pathLen = (p: Pt[]) => p.slice(1).reduce((a, b, i) => a + Math.hypot(b[0] - p[i]![0], b[1] - p[i]![1]), 0);
const spotCache = new Map<string, Pt[]>();
/** 자리 n 개 (길에서 0.7 ~ 1.5칸 · 서로 0.8칸 넘게 · 길을 많이 덮는 곳 먼저 · 성 앞 · 위 글자판 피함) */
export function spots(m: TdMap, n: number): Pt[] {
  const key = `${m.id}:${n}`; const hit = spotCache.get(key); if (hit) return hit;
  const [ex, ey] = endOf(m), S = segs(m.paths), cand: { x: number; y: number; c: number }[] = [];
  for (let x = 0.5; x <= 15.5; x += 0.25) for (let y = 0.6; y <= 8.5; y += 0.25) {
    const d = dPath(m, x, y); if (d < 0.7 || d > 1.5) continue;
    if (x > 3.6 && x < 12.4 && y < 1.2) continue; // 위 글자판
    if (Math.hypot(x - ex, y - ey) < 1.3) continue; // 성
    let c = 0; S.forEach(([a, b]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(L / 0.25)); for (let i = 0; i <= k; i++) { const s = i / k; if (Math.hypot(x - (a[0] + s * (b[0] - a[0])), y - (a[1] + s * (b[1] - a[1]))) <= 2.4) c++; } });
    cand.push({ x, y, c });
  }
  cand.sort((a, b) => b.c - a.c || a.x - b.x || a.y - b.y);
  const out: Pt[] = [];
  for (const gap of [1.0, 0.8, 0.6, 0.45]) { for (const p of cand) { if (out.length >= n) break; if (out.every((q) => Math.hypot(q[0] - p.x, q[1] - p.y) >= gap)) out.push([p.x, p.y]); } if (out.length >= n) break; }
  while (out.length < n) out.push(out[out.length % Math.max(1, out.length)] ?? [8, 4.5]);
  spotCache.set(key, out); return out;
}

// ── 👾 몬스터 · 웨이브 ──
export const TYPES: Record<string, { hp: number; sp: number; big: number }> = {
  n: { hp: 1, sp: 1, big: 1 }, f: { hp: 0.6, sp: 1.6, big: 0.9 }, t: { hp: 4, sp: 0.55, big: 1.3 }, b: { hp: 55, sp: 0.5, big: 2.4 }, // 🔨 #2: 70 · 0.42 → 55 · 0.5 (지는 판이 283초 마지막 순간에 몰리던 것 → 275초쯤 · 보스가 성까지 오는 모습을 더 봄)
};
/** 웨이브별 [종류, 기본 수] (사람 수에 따라 수 × cs) */
export const WAVES: [string, number][][] = [
  [['n', 14]],
  [['n', 12], ['f', 6]],
  [['n', 10], ['f', 4], ['t', 4]],
  [['n', 14], ['f', 6], ['t', 5]],
  [['b', 1], ['n', 10], ['f', 4]],
];
const WALK = 22; // 보통 몬스터가 길 끝까지 걷는 초
/** 사람 수 → 몬스터 수 배율 (몸통 수가 너무 많거나 적지 않게) */
export const countK = (n: number) => Math.max(0.6, Math.min(1, n / 20));
/** 🎯 난이도 첫 짐작 = K × 용사 수 / 수 배율 → 판 시작 때 calibrate 가 실제 명단으로 다시 맞춤 (이길 확률 약 70%) */
export const HPK: Record<string, number> = { forest: 2.6, volcano: 3, ice: 2.7, desert: 2.5, crypt: 3.6 };
export const hp0Of = (mapId: string, heroes: number) => ((HPK[mapId] ?? 2.8) * Math.max(1, heroes)) / countK(heroes);
/** 가상 학생 가정 (평균 Perfect 30% · Good 40% · 퀴즈 정답 60%) · 이길 확률 목표 */
/** 🎯 난이도 맞추기 = 가상 판 seeds 개의 평균 점수(이기면 남은 성 · 지면 −남은 몬스터 체력 × 10 · 바닥 −lossCap)가 aim 이 되는 가장 센 몬스터 체력 (aim 이 클수록 쉬움 · 이길 확률 약 70% 를 시험이 확인) */
export const CAL = { seeds: 16, iters: 8, aim: 0, lossCap: 30, margin: 1, mapK: { crypt: 1.015 } as Record<string, number>, span: [0.35, 3] as [number, number] }; // 📜 🔨 #2 (12/6): 가상 판 16 · 지도 보정(묘지 +1.5%) · 15 · 20 · 30명 × 지도 5 × 20판 → 시험이 확인

export const rng = (seed: unknown) => { let a = hash(String(seed)); return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ── ❓ 퀴즈 (넌센스 2 + 상식 2 · 3지선다 · 첫 보기 정답을 섞음) ──
export interface Quiz { q: string; c: string[]; a: number; why?: string; k: 'aj' | 'cm' }
const COMMON_Q = COMMON as string[][];
export const commonQs = () => COMMON_Q;
function shuffle<T>(xs: T[], R: () => number) { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; }
const overlap = (a: string, b: string) => Array.from(a).some((ch) => b.includes(ch));
/** 넌센스 오답 2개 = 같은 cat 의 다른 답 (정답과 글자 겹침 피함 · 모자라면 다른 cat) */
export function ajWrong(no: number, R: () => number): string[] {
  const me = AJ_QS.find((x) => x.no === no)!, pool = (same: boolean) => shuffle(AJ_QS.filter((x) => x.no !== no && (x.cat === me.cat) === same && x.a !== me.a && !overlap(x.a, me.a)).map((x) => x.a), R);
  const out: string[] = [];
  for (const a of [...pool(true), ...pool(false)]) { if (out.length >= 2) break; if (!out.includes(a)) out.push(a); }
  return out;
}
/** 이 판(반의 idx 번째 판)의 퀴즈 4개 · 판이 바뀌면 다음 문제로(같은 날 반복 없음 · 한 바퀴 돌면 처음부터) */
export function quizzesFor(idx: number, seed: unknown): Quiz[] {
  const orderA = shuffle(AJ_QS.map((x) => x.no), rng('td2-aj')), orderC = shuffle(COMMON_Q.map((_, i) => i), rng('td2-cm')), R = rng(`q:${String(seed)}`);
  const mk = (k: 'aj' | 'cm', i: number): Quiz => {
    if (k === 'aj') { const no = orderA[(idx * 2 + i) % orderA.length]!, x = AJ_QS.find((y) => y.no === no)!, all = shuffle([x.a, ...ajWrong(no, R)], R); return { k, q: x.q, c: all, a: all.indexOf(x.a), why: x.why }; }
    const row = COMMON_Q[orderC[(idx * 2 + i) % orderC.length]!]!, all = shuffle(row.slice(1), R); return { k, q: row[0]!, c: all, a: all.indexOf(row[1]!) };
  };
  return [mk('aj', 0), mk('cm', 0), mk('aj', 1), mk('cm', 1)];
}

// ── 🧮 계산 (TV 한 기기) ──
export interface HeroIn { uid: string; ranged: boolean; teacher?: boolean }
export interface Mon { id: number; ty: string; hp: number; max: number; d: number; path: number; x: number; y: number; wave: number; dead: boolean; deadAt?: number; leaked?: boolean; /** 맞은 시각 (그림 「맞음」 칸) */ hitAt?: number }
export interface Hero2 { uid: string; x: number; y: number; ranged: boolean; teacher: boolean; range: number; dmgK: number; cd: number; shotAt: number; tx: number | null; pf: number; gd: number; streak: number; lastC: number; kills: number }
export interface Fx { k: 'shot' | 'dmg' | 'pf' | 'gd' | 'bomb' | 'brick' | 'ice' | 'kill' | 'boss' | 'leak'; t: number; x?: number; y?: number; x0?: number; y0?: number; v?: number; uid?: string; r?: number; big?: boolean }
export interface Sim {
  map: TdMap; t: number; hp0: number; life: number; heroes: Hero2[]; mons: Mon[]; spawns: { at: number; ty: string; wave: number; path: number }[]; si: number; nid: number;
  plen: number[]; sp: number; fx: Fx[]; bombs: number; bombAt: number; iceUntil: number; done: boolean; win: boolean; R: () => number; leaks: number; quizDone: Record<number, Supply | null>; endAt: number; /** 끝났을 때 남은 몬스터 체력 · 성에 닿은 몬스터의 남은 체력 합 (기본 체력 단위) */ left?: number; leakHp?: number;
}
export const ATK = { rate: 0.8, melee: { range: 1.6, dmgK: 1.3 }, ranged: { range: 3, dmgK: 1 } } as const;

export function create(o: { map: TdMap; seed: unknown; heroes: HeroIn[]; hp0?: number }): Sim {
  const map = o.map, studs = o.heroes.filter((h) => !h.teacher), sp0 = spots(map, Math.max(1, o.heroes.length)), [ex, ey] = endOf(map);
  const heroes: Hero2[] = o.heroes.map((h, i) => {
    const K = h.ranged ? ATK.ranged : ATK.melee, p = h.teacher ? ([ex - 0.9 * Math.sign(ex - 8 || 1), ey + (ey > 4.5 ? -1 : 1)] as Pt) : sp0[studs.indexOf(h)] ?? sp0[i % sp0.length]!;
    return { uid: h.uid, x: p[0], y: p[1], ranged: h.ranged, teacher: !!h.teacher, range: K.range, dmgK: K.dmgK, cd: (hash(h.uid) % 10) / 10, shotAt: -9, tx: null, pf: 0, gd: 0, streak: 0, lastC: -1, kills: 0 };
  });
  const plen = map.paths.map(pathLen), avg = plen.reduce((a, b) => a + b, 0) / plen.length, R = rng(o.seed), n = studs.length, cs = countK(n), spawns: Sim['spawns'] = [];
  WAVES.forEach((w, wi) => {
    const ph = PHASES.find((p) => p.w === wi + 1 && (p.k === 'wave' || p.k === 'boss'))!, list: string[] = [];
    w.forEach(([ty, c]) => { for (let k = 0; k < (ty === 'b' ? c : Math.max(1, Math.round(c * cs))); k++) list.push(ty); });
    const boss = list[0] === 'b' ? list.shift() : null, mix = shuffle(list, R), span = 25;
    if (boss) spawns.push({ at: ph.a + 1, ty: boss, wave: wi + 1, path: 0 });
    mix.forEach((ty, i) => spawns.push({ at: ph.a + 0.5 + (boss ? 3 : 0) + (i * (span - (boss ? 3 : 0))) / Math.max(1, mix.length), ty, wave: wi + 1, path: i % map.paths.length }));
  });
  spawns.sort((a, b) => a.at - b.at);
  return { map, t: 0, hp0: o.hp0 ?? hp0Of(map.id, n), life: T2.life, heroes, mons: [], spawns, si: 0, nid: 0, plen, sp: avg / WALK, fx: [], bombs: 0, bombAt: 0, iceUntil: -1, done: false, win: false, R, leaks: 0, quizDone: {}, endAt: 0 };
}
export function posAt(S: Sim, path: number, d: number): Pt {
  const p = S.map.paths[path]!; let r = d;
  for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]); if (r <= L) { const k = r / (L || 1); return [p[i - 1]![0] + k * (p[i]![0] - p[i - 1]![0]), p[i - 1]![1] + k * (p[i]![1] - p[i - 1]![1])]; } r -= L; }
  return p[p.length - 1]!;
}
const alive = (S: Sim) => S.mons.filter((m) => !m.dead);
function hurt(S: Sim, m: Mon, dmg: number, by: Hero2 | null, fx = true) {
  if (m.dead) return; m.hp -= dmg;
  m.hitAt = S.t;
  if (fx) S.fx.push({ k: 'dmg', t: S.t, x: m.x, y: m.y, v: Math.max(1, Math.round(dmg * 10)) });
  if (m.hp <= 0) { m.dead = true; m.deadAt = S.t; if (by) by.kills++; S.fx.push({ k: m.ty === 'b' ? 'boss' : 'kill', t: S.t, x: m.x, y: m.y, big: m.ty === 'b' || m.ty === 't' }); }
}
/** ⚡ 필살기 (TV 가 폰 톡을 받아서) · 같은 주기 두 번 = 무시 · 반환 = 'p' | 'g' | null */
export function skill(S: Sim, uid: string, c: number, j: 'p' | 'g'): 'p' | 'g' | null {
  const H = S.heroes.find((h) => h.uid === uid); if (!H || c <= H.lastC || S.done) return null; H.lastC = c;
  if (j === 'p') { H.pf++; H.streak++; } else { H.gd++; H.streak = 0; }
  const L = alive(S); let tgt: Mon | null = null;
  L.forEach((m) => { const d = Math.hypot(m.x - H.x, m.y - H.y); if (d <= T2.reach && (!tgt || m.d > tgt.d)) tgt = m; });
  if (!tgt) L.forEach((m) => { if (!tgt || Math.hypot(m.x - H.x, m.y - H.y) < Math.hypot(tgt.x - H.x, tgt.y - H.y)) tgt = m; });
  const P = j === 'p' ? T2.pf : T2.gd, base = H.dmgK;
  const t0 = tgt as Mon | null, cx = t0 ? t0.x : H.x, cy = t0 ? t0.y : H.y;
  L.forEach((m) => { if (Math.hypot(m.x - cx, m.y - cy) <= P.r) hurt(S, m, base * P.k, H); });
  S.fx.push({ k: j === 'p' ? 'pf' : 'gd', t: S.t, x: cx, y: cy, x0: H.x, y0: H.y, uid, r: P.r, v: H.streak });
  return j;
}
/** 🎁 퀴즈 끝 → 보급 (정답자 수 · 학생 수) · 한 퀴즈 한 번 */
export function supply(S: Sim, q: number, right: number, students: number): Supply | null {
  if (S.quizDone[q] !== undefined) return S.quizDone[q]!;
  const k = SUPPLY[q]!; let got: Supply | null = null;
  if (k === 'brick' && right > 0) { const add = Math.min(T2.brickMax, right, T2.life - S.life); S.life += Math.max(0, add); got = 'brick'; S.fx.push({ k: 'brick', t: S.t, v: Math.max(0, add) }); }
  if (k === 'bomb' && right > 0) { S.bombs += right; got = 'bomb'; }
  if (k === 'ice' && right * 2 > students) { const nx = PHASES.find((p) => p.w === q + 2 && (p.k === 'wave' || p.k === 'boss'))!; S.iceUntil = nx.a + T2.iceSec; got = 'ice'; S.fx.push({ k: 'ice', t: S.t }); }
  S.quizDone[q] = got; return got;
}
export function step(S: Sim): Sim {
  if (S.done) return S;
  S.t += T2.dt; const ph = phaseAt(S.t), fight = ph.k === 'wave' || ph.k === 'boss';
  if (!fight) { // 준비 · 퀴즈 = 멈춤 (몬스터도 용사도) · 보스 단계 끝 = 판 끝
    if (ph.k === 'res' && !S.done) finish(S, true);
    return S;
  }
  while (S.si < S.spawns.length && S.spawns[S.si]!.at <= S.t) { const s = S.spawns[S.si++]!, ty = TYPES[s.ty]!, [x, y] = posAt(S, s.path, 0); S.mons.push({ id: ++S.nid, ty: s.ty, hp: S.hp0 * ty.hp, max: S.hp0 * ty.hp, d: 0, path: s.path, x, y, wave: s.wave, dead: false }); }
  // 💣 폭탄: 웨이브 첫 2 ~ 5초에 고르게 · 가장 앞선 몬스터
  if (S.bombs > 0 && S.t >= ph.a + T2.bombAt[0]) {
    const gap = (T2.bombAt[1] - T2.bombAt[0]) / Math.max(1, S.bombs);
    if (S.t >= S.bombAt) { const L = alive(S).sort((a, b) => b.d - a.d)[0]; if (L) { S.bombs--; S.bombAt = S.t + Math.min(gap, 0.5); alive(S).forEach((m) => { if (Math.hypot(m.x - L.x, m.y - L.y) <= 1.2) hurt(S, m, S.hp0 * 2 * (m === L ? 1 : 0.5), null); }); S.fx.push({ k: 'bomb', t: S.t, x: L.x, y: L.y }); } }
  }
  const slow = S.t < S.iceUntil ? T2.iceK : 1;
  alive(S).forEach((m) => {
    m.d += S.sp * TYPES[m.ty]!.sp * slow * T2.dt; const [x, y] = posAt(S, m.path, m.d); m.x = x; m.y = y;
    if (m.d >= S.plen[m.path]!) { m.dead = true; m.leaked = true; m.deadAt = S.t; S.leakHp = (S.leakHp ?? 0) + Math.max(0, m.hp) / S.hp0; S.life -= T2.leak[m.ty] ?? 2; S.leaks++; S.fx.push({ k: 'leak', t: S.t, v: T2.leak[m.ty] ?? 2 }); }
  });
  S.heroes.forEach((H) => {
    H.cd -= T2.dt; if (H.cd > 0) return;
    let best: Mon | null = null; alive(S).forEach((m) => { if (Math.hypot(m.x - H.x, m.y - H.y) <= H.range && (!best || m.d > best.d)) best = m; });
    const b = best as Mon | null; if (!b) return;
    H.cd = 1 / ATK.rate; H.shotAt = S.t; H.tx = b.x; hurt(S, b, H.dmgK, H, false);
    S.fx.push({ k: 'shot', t: S.t, x0: H.x, y0: H.y, x: b.x, y: b.y, r: H.ranged ? 1 : 0, uid: H.uid });
  });
  if (S.fx.length > 400) S.fx.splice(0, S.fx.length - 400);
  S.mons = S.mons.filter((m) => !m.dead || S.t - (m.deadAt ?? S.t) < 0.6);
  if (S.life <= 0) { S.life = 0; finish(S, false); return S; }
  if (ph.k === 'boss' && S.si >= S.spawns.length && alive(S).length === 0) { finish(S, true); return S; }
  if (ph.k === 'boss' && S.t >= BOSS_END - T2.dt / 2) finish(S, true);
  return S;
}
/** 판 끝: 남은 몬스터 = 성에 닿음 · 성이 남으면 이김 */
function finish(S: Sim, timeUp: boolean) {
  if (S.done) return;
  S.left = alive(S).reduce((a, m) => a + Math.max(0, m.hp) / S.hp0, 0) + S.spawns.slice(S.si).reduce((a, x) => a + (TYPES[x.ty]?.hp ?? 1), 0);
  if (timeUp) alive(S).forEach((m) => { m.dead = true; m.leaked = true; S.life -= T2.leak[m.ty] ?? 2; });
  S.life = Math.max(0, S.life); S.done = true; S.win = S.life > 0; S.endAt = S.t;
}
export const sumPf = (S: Sim) => S.heroes.reduce((a, h) => a + (h.teacher ? 0 : h.pf), 0);

// ── 🧪 시험 · 난이도 맞추기용 가상 판 (폰 톡 · 퀴즈를 확률로) ──
export function playOut(o: { map: TdMap; seed: unknown; heroes: HeroIn[]; hp0?: number; pPf?: number; pGd?: number; pQuiz?: number }): Sim {
  const S = create(o), R = rng(`bot:${String(o.seed)}`), pPf = o.pPf ?? 0.3, pGd = o.pGd ?? 0.4, pQ = o.pQuiz ?? 0.6, studs = o.heroes.filter((h) => !h.teacher);
  const plan = new Map<string, number>(); // uid → 이 주기에 톡할 시각(주기 안)
  while (!S.done) {
    const ph = phaseAt(S.t);
    if (ph.k === 'quiz' && S.t >= ph.b - T2.qShow && S.quizDone[ph.q] === undefined) { let right = 0; studs.forEach(() => { if (R() < pQ) right++; }); supply(S, ph.q, right, studs.length); }
    if (ph.k === 'wave' || ph.k === 'boss') studs.forEach((h) => {
      const { c, at } = cycleOf(h.uid, S.t), key = `${h.uid}:${c}`;
      if (!plan.has(key)) { const r = R(), mid = T2.cyc - T2.glow / 2; plan.set(key, r < pPf ? mid : r < pPf + pGd ? T2.cyc - T2.glow + 0.05 : 99); }
      if (at >= plan.get(key)! && at < T2.cyc) { const j = judge(h.uid, S.t); if (j) skill(S, h.uid, j.c, j.j); }
    });
    step(S);
  }
  return S;
}

/** 🎯 난이도 맞추기 = 몬스터 기본 체력을 반으로 나눠 찾기 · 가상 판 CAL.seeds 개 중 CAL.need 개 이상 이기는 가장 센 체력 (≈ 이길 확률 70%)
 *  씨앗 = 판 씨앗에서 만듦(같은 판이면 어느 기기든 같은 답) · 하나씩 돌리는 꼴(TV 는 calibrateAsync 로 나눠서 · 화면 안 멈춤) */
/** 판 점수: 이김 = 남은 성(0 ~ 100) · 짐 = −(남은 몬스터 + 성에 닿은 몬스터의 남은 체력 / 기본 체력) × 10 (보스 거의 다 남음 ≈ −550 · 조금 남음 ≈ −10) */
export const scoreOf = (S: Sim) => (S.win ? S.life : -Math.min(CAL.lossCap, ((S.left ?? 0) + (S.leakHp ?? 0)) * 10)); // 🐞 성에 닿아 끝난 보스도 셈 (전엔 0 = 아슬아슬 이김과 같았음) · 진 판 바닥 = 한 판이 평균을 끌고 가지 않게
export function* calibrateSteps(o: { map: TdMap; seed: unknown; heroes: HeroIn[] }): Generator<void, number> {
  const base = hp0Of(o.map.id, o.heroes.filter((h) => !h.teacher).length);
  let lo = Math.log(base * CAL.span[0]), hi = Math.log(base * CAL.span[1]);
  for (let i = 0; i < CAL.iters; i++) {
    const mid = (lo + hi) / 2; let sum = 0;
    for (let s = 0; s < CAL.seeds; s++) { sum += scoreOf(playOut({ ...o, seed: `cal:${String(o.seed)}:${s}`, hp0: Math.exp(mid) })); yield; }
    if (sum / CAL.seeds >= CAL.aim) lo = mid; else hi = mid;
  }
  return Math.round(Math.exp(lo) * CAL.margin * (CAL.mapK[o.map.id] ?? 1) * 100) / 100; // 여유 = 가상 판 12개에서 운 좋게 이긴 체력에 맞춰지지 않게 (🔨 #2 · 용암 12판 9승 → 다른 40판 10승이던 것)
}
export function calibrate(o: { map: TdMap; seed: unknown; heroes: HeroIn[] }): number { const it = calibrateSteps(o); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
/** TV 용: 프레임마다 ms 만큼만 돌림 */
export function calibrateAsync(o: { map: TdMap; seed: unknown; heroes: HeroIn[] }, ms = 12): Promise<number> {
  const it = calibrateSteps(o);
  return new Promise((ok) => { const run = () => { const t = performance.now(); let r = it.next(); while (!r.done && performance.now() - t < ms) r = it.next(); if (r.done) ok(r.value); else setTimeout(run, 0); }; run(); });
}
