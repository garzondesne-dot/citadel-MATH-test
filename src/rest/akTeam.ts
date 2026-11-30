// 🥏 쉼터 놀이 「알까기 팀전」 (📜 2026-11-27 선생님 · 설계 = claude/adoring-dijkstra-sup5zs docs/handoff/design/alkkagi/TEAM-FINAL-v1.md · sim_square.py)
//   개인전(alkkagi.ts)은 그대로 · 팀전 = 따로 (선생님 「알까기 팀전이랑 개인전 다르게 개발한다」)
//   사각 판 · 🔴 붉은 편(아래) · 🔵 푸른 편(위) · 가림막 자리 잡기 15초 → 첫 턴 = 6초 겨누고 저장 → 조준선 공개 1초 → 동시 발사
//   그 뒤 라운드마다 알이 적은 편 먼저 10초 공격 시간(놓는 순간 발사 · 한 사람 한 발) → 많은 편 10초 · 같은 수 = 첫 턴처럼 동시
//   떨어짐 = 쏜 알 · 쏜 알이 처음 맞힌 알(정타)만 · 나머지는 선에서 멈춤 · 한쪽 편이 모두 떨어지면 끝 · 20라운드 넘으면 판이 한 줄씩 줄어듦
//   🧮 렉 (11/30 손발 재기 tools/bench/ak-lag.ts · tools/e2e/ak-lag-phone.cjs): 폰 그리기 = 18명 · CPU 4배 느리게도 한 프레임 2.3ms(58fps) → 남은 부담 = 입력 몰림(쓰기 하나가 18대로 · 초당 82번)
//     → 팀전 = 알이 움직일 때만 박자(0.48초) · 겨누는 동안 서버 쓰기 0 · 발사 = 차례인 편만
//   서버 = 개인전과 같은 칸: 참가 fv/akt{g}_j/{uid} · 자리 fv/akt{g}_p/{uid} = {x, y} · 발사 fv/akt{g}/{uid} = {a, p, n}

export const AKT = {
  splitMs: 3000, placeMs: 15000, aimMs: 6000, revealMs: 1000, turnMs: 10000, endMs: 15000,
  beatMs: 480, dt: 0.04, steps: 12, r: 0.7, fric: 9, pow: [7, 11, 15] as const,
  maxRounds: 20, minPlayers: 4, gemWin: 30, gemJoin: 10,
} as const;
const spd = () => Number((globalThis as { __AK_SPEED?: number }).__AK_SPEED) || 1;
/** 판 반 너비 = 알 지름 × max(5, 한 편 인원 + 1) / 2 (9 대 9 = 14 × 14) */
export const halfFor = (perTeam: number) => AKT.r * Math.max(5, perTeam + 1);

export type Side = 0 | 1; // 0 = 🔴 붉은 편(아래 · y > 0) · 1 = 🔵 푸른 편(위 · y < 0)
export interface TStone {
  x: number; y: number; vx: number; vy: number; on: 0 | 1;
  /** 1 = 이번 발사에서 쏜 알 */ s: 0 | 1;
  /** 1 = 정타로 맞음 = 판 밖으로 나가면 떨어짐 */ ok: 0 | 1;
  /** 쏜 알이 처음 맞힌 알 ('' = 아직) */ tg: string;
  /** 마지막으로 넣은 발사 번호 · 쏜 차례 */ n: number; tk: string;
}
export type TShot = { a: number; p: number; n: number };
export type TEv = { k: 'fall'; u: string; by: string; t: number; x: number; y: number };
export interface Akt {
  kind: 'akt'; g: number; phase: 'join' | 'split' | 'place' | 'aim' | 'reveal' | 'turn' | 'end'; to: number; endAt?: number; go?: number;
  /** 판 반 너비 · 알 반지름 */ h: number; ar: number;
  team: Record<string, Side>; st: Record<string, TStone>;
  /** 라운드 · 차례 편(turn) · 이 라운드 남은 차례 · 라운드 시작 알 수(궤적 단계) */ round: number; side?: Side; left?: Side[]; cnt0?: [number, number];
  /** 조준선 공개 (reveal) */ aims?: Record<string, TShot>;
  /** 움직이는 중 = 박자 돌아감 · 박자 시작 시각 · 길이 · 번호 · 판 시각 */ mv: 0 | 1; t0: number; bm: number; beat: number; gt: number;
  ev?: TEv[]; wt?: Side; hits?: Record<string, number>; prev?: Record<string, number>; total: number; alive?: Record<string, true>;
  drv?: { u: string; at: number }; frz?: number | null;
}
type Rnd = () => number;
export const rkJoinT = (g: number) => `akt${g}_j`;
export const rkPlaceT = (g: number) => `akt${g}_p`;
export const rkShotT = (g: number) => `akt${g}`;
const r3 = (v: number) => Math.round(v * 1000) / 1000;
const ids = (o: Record<string, unknown>) => Object.keys(o).sort();
export const teamCount = (f: Pick<Akt, 'st' | 'team'>): [number, number] => { const c: [number, number] = [0, 0]; for (const [u, s] of Object.entries(f.st || {})) if (s.on) c[f.team?.[u] ?? 0]++; return c; };
/** 내 편 쪽 (판 좌표 y 의 부호) · 붉은 = +1(아래) · 푸른 = -1(위) */
export const sgn = (t: Side) => (t === 0 ? 1 : -1);

/** 놀이 열기 = 모이기 · prev = 지난 판 정타 수(편 나누기) */
export const startAkt = (now: number, prev?: Record<string, number>): Akt => ({ kind: 'akt', g: now, phase: 'join', to: now + 3600e3, h: 7, ar: AKT.r, team: {}, st: {}, round: 0, mv: 0, t0: now, bm: AKT.beatMs, beat: 0, gt: 0, total: 0, ...(prev && Object.keys(prev).length ? { prev } : {}) });

/** 편 나누기 = 지난 판 정타 수 순서로 줄 세워 번갈아(같으면 무작위 · 📜 설계 방 기본값) · 홀수 = 붉은 편이 한 명 더 */
export function splitTeams(joined: string[], prev: Record<string, number> | undefined, rnd: Rnd = Math.random): Record<string, Side> {
  const j = [...joined].sort(); for (let i = j.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [j[i], j[k]] = [j[k]!, j[i]!]; }
  j.sort((a, b) => (prev?.[b] || 0) - (prev?.[a] || 0));
  const out: Record<string, Side> = {}; let first: Side = rnd() < 0.5 ? 0 : 1;
  // 둘씩 묶어 번갈아 (ABBA) = 1등 · 4등 같은 편, 2등 · 3등 같은 편
  j.forEach((u, i) => { const pair = Math.floor(i / 2), inPair = i % 2; out[u] = ((pair % 2 === 0 ? inPair : 1 - inPair) ^ first) as Side; });
  const c: [number, number] = [0, 0]; for (const t of Object.values(out)) c[t]++;
  if (c[1]! > c[0]!) { for (const u of Object.keys(out)) out[u] = (1 - out[u]!) as Side; first = (1 - first) as Side; }
  return out;
}
/** 기본 줄 = 우리 진영 뒤쪽 두 줄 (sim_square 그대로) */
export function defaultSpots(team: Record<string, Side>, h: number): Record<string, [number, number]> {
  const out: Record<string, [number, number]> = {};
  for (const t of [0, 1] as Side[]) {
    const us = ids(team).filter((u) => team[u] === t), n = us.length, row1 = Math.ceil(n / 2);
    us.forEach((u, i) => { const [r, k, m] = i < row1 ? [0, i, row1] : [1, i - row1, n - row1]; const x = (k - (m - 1) / 2) * Math.min(2.4, (2 * h - 2) / Math.max(m, 1)); out[u] = [r3(x), r3(sgn(t) * (h - 1.6 - r * 1.8))]; });
  }
  return out;
}
/** 우리 진영 안 (가운데 선 · 가장자리에서 알 반지름만큼 떨어짐) */
export function clampSpot(t: Side, x: number, y: number, h: number, ar: number = AKT.r): [number, number] {
  const m = h - ar, cx = Math.max(-m, Math.min(m, x)), ay = Math.max(ar, Math.min(m, sgn(t) * y));
  return [r3(cx), r3(sgn(t) * ay)];
}
const fresh = (x: number, y: number): TStone => ({ x, y, vx: 0, vy: 0, on: 1, s: 0, ok: 0, tg: '', n: 0, tk: '' });
/** 자리 잡기 끝 = 고른 자리(우리 진영 안으로) · 안 고르면 기본 줄 · 겹치면 기본 줄 → 그래도 겹치면 가까운 빈 곳 */
export function settlePlaces(team: Record<string, Side>, h: number, picks: Record<string, { x: number; y: number }> | null, ar: number = AKT.r): Record<string, TStone> {
  const def = defaultSpots(team, h), st: Record<string, TStone> = {}, put: [number, number][] = [], D = 2 * ar + 0.05;
  const free = (x: number, y: number) => put.every(([a, b]) => Math.hypot(a - x, b - y) >= D);
  // 고른 학생 먼저(고른 시각 순서 대신 이름순 · 서버 칸에 시각이 없음) → 기본 줄
  const order = [...ids(team).filter((u) => picks?.[u]), ...ids(team).filter((u) => !picks?.[u])];
  for (const u of order) {
    const t = team[u]!, p = picks?.[u]; let [x, y] = p && Number.isFinite(p.x) && Number.isFinite(p.y) ? clampSpot(t, p.x, p.y, h, ar) : def[u]!;
    if (!free(x, y)) [x, y] = def[u]!;
    for (let k = 0; !free(x, y) && k < 400; k++) { const a = k * 2.399, r = 0.3 * Math.sqrt(k + 1); [x, y] = clampSpot(t, def[u]![0] + r * Math.cos(a), def[u]![1] + r * Math.sin(a), h, ar); }
    put.push([x, y]); st[u] = fresh(x, y);
  }
  return st;
}

type Run = { st: Record<string, TStone>; ev: TEv[]; hits: Record<string, number>; U: string[]; t: number; k: number; h: number; D: number };
const runOf = (st0: Record<string, TStone>, h: number, gt: number, ar: number): Run => { const st: Record<string, TStone> = {}; for (const u of ids(st0)) st[u] = { ...st0[u]! }; return { st, ev: [], hits: {}, U: ids(st), t: gt, k: 0, h, D: 2 * ar }; };
/** 한 걸음 (sim_square settle 그대로 · 정타 표시 · 선에서 멈춤) */
function step(run: Run) {
  const { st, ev, hits, U, h, D } = run, dt = AKT.dt; run.t += dt; run.k++;
  for (const u of U) {
    const s = st[u]!; if (!s.on) continue;
    const v = Math.hypot(s.vx, s.vy);
    if (v > 0.05) {
      const nv = Math.max(0, v - AKT.fric * dt); s.vx *= nv / v; s.vy *= nv / v; s.x += s.vx * dt; s.y += s.vy * dt;
      if (Math.abs(s.x) > h || Math.abs(s.y) > h) {
        if (s.s || s.ok) {
          const by = s.s ? '' : U.find((w) => st[w]!.tg === u && w !== u) || '';
          s.on = 0; s.vx = s.vy = 0; if (by) hits[by] = (hits[by] || 0) + 1;
          ev.push({ k: 'fall', u, by, t: r3(run.t), x: r3(s.x), y: r3(s.y) });
        } else { s.x = Math.max(-h, Math.min(h, s.x)); s.y = Math.max(-h, Math.min(h, s.y)); s.vx = s.vy = 0; } // 정타 아님 = 선에서 멈춤
      }
    } else { s.vx = 0; s.vy = 0; }
  }
  for (let i = 0; i < U.length; i++) {
    const a = st[U[i]!]!; if (!a.on) continue;
    for (let j = i + 1; j < U.length; j++) {
      const b = st[U[j]!]!; if (!b.on) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (!(d > 0 && d < D)) continue;
      const nx = dx / d, ny = dy / d, rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel > 0) {
        for (const [p, q, qu] of [[a, b, U[j]!], [b, a, U[i]!]] as const) if (p.s && !p.tg) { p.tg = qu; if (!q.s) q.ok = 1; } // 쏜 알이 처음 맞힌 알 = 정타
        a.vx -= rel * nx; a.vy -= rel * ny; b.vx += rel * nx; b.vy += rel * ny;
      }
      const ov = (D - d) / 2; a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
    }
  }
}
const moving = (st: Record<string, TStone>) => Object.values(st).some((s) => s.on && Math.hypot(s.vx, s.vy) > 0.05);
/** 박자 하나 (시계 기기 · 폰 · TV 같은 식) */
export function simT(st0: Record<string, TStone>, h: number, gt: number, ar: number, steps: number = AKT.steps) {
  const run = runOf(st0, h, gt, ar); for (let k = 0; k < steps; k++) step(run);
  return { st: run.st, ev: run.ev, hits: run.hits };
}
/** 다 멈추면 정타 표시 지움 */
const calm = (st: Record<string, TStone>) => { for (const s of Object.values(st)) { s.s = 0; s.ok = 0; s.tg = ''; } };
const pack = (st: Record<string, TStone>) => Object.fromEntries(ids(st).map((u) => { const s = st[u]!; return [u, { x: r3(s.x), y: r3(s.y), vx: r3(s.vx), vy: r3(s.vy), on: s.on, s: s.s, ok: s.ok, tg: s.tg, n: s.n, tk: s.tk }]; })) as Record<string, TStone>;
const fire = (s: TStone, sh: TShot, tk: string) => { const v = AKT.pow[Math.max(0, Math.min(2, Math.round(Number(sh.p) || 0)))]!, a = Number(sh.a) || 0; s.vx = v * Math.cos(a); s.vy = v * Math.sin(a); s.s = 1; s.tg = ''; s.n = Number(sh.n) || s.n + 1; s.tk = tk; };
/** 이 차례에 쏠 수 있나 */
export const canFire = (f: Pick<Akt, 'phase' | 'team' | 'side' | 'round' | 'st'>, u: string) => { const s = f.st?.[u]; if (!s?.on) return false; if (f.phase === 'aim') return true; return f.phase === 'turn' && f.team?.[u] === f.side && s.tk !== `${f.round}${f.side}`; };
/** 궤적 단계 = 라운드 시작 알 수가 적은 편 = 부딪힌 뒤까지 · 많은 편 · 같은 수 = 첫 부딪힘까지 */
export const fullPath = (f: Pick<Akt, 'cnt0'>, t: Side) => { const c = f.cnt0; return !!c && c[t] < c[1 - t]!; };

/** 라운드 끝 → 다음 (한쪽 0 = 끝 · 같음 = 동시 · 다르면 적은 편 먼저) */
function nextRound(f: Akt, st: Record<string, TStone>, now: number): Akt {
  let h = f.h; const round = f.round + 1;
  if (round > AKT.maxRounds) { // 📜 긴 판 안전장치 = 20라운드를 넘기면 라운드마다 한 줄씩 줄어듦 (밖 = 떨어짐)
    h = r3(Math.max(2 * AKT.r, h - AKT.r));
    for (const [u, s] of Object.entries(st)) if (s.on && (Math.abs(s.x) > h || Math.abs(s.y) > h)) { s.on = 0; (f.ev ||= []).push({ k: 'fall', u, by: '', t: f.gt, x: s.x, y: s.y }); }
  }
  const c = teamCount({ st, team: f.team });
  if (!c[0] || !c[1]) return endOf({ ...f, h, st: pack(st) }, now);
  const base = { ...f, h, st: pack(st), round, cnt0: c, mv: 0 as const, aims: undefined };
  if (c[0] === c[1]) return { ...base, phase: 'aim', to: now + AKT.aimMs * spd(), side: undefined, left: undefined };
  const lo: Side = c[0] < c[1] ? 0 : 1;
  return { ...base, phase: 'turn', side: lo, left: [(1 - lo) as Side], to: now + AKT.turnMs * spd() };
}
function endOf(f: Akt, now: number): Akt {
  // 두 편이 같은 발사에서 모두 떨어짐 = 무승부(win 없음 · 모두 참가 💎) · 손발 기본값 11/30
  const c = teamCount(f), wt: Side | undefined = c[0] && !c[1] ? 0 : c[1] && !c[0] ? 1 : !c[0] && !c[1] ? undefined : c[0] >= c[1] ? 0 : 1;
  return { ...f, phase: 'end', wt, endAt: now, to: now + AKT.endMs * spd(), mv: 0, aims: undefined };
}

/** 한 걸음 (시계 맡은 기기 · 0.15초마다) */
export function stepAkt(f: Akt, joins: Record<string, unknown> | null, picks: Record<string, { x: number; y: number }> | null, shots: Record<string, TShot> | null, now: number, rnd: Rnd = Math.random): Akt | null {
  if (f.phase === 'end') return null;
  if (f.phase === 'join') {
    if (!f.go) return null; const J = Object.keys(joins || {}); if (J.length < AKT.minPlayers) return null;
    const team = splitTeams(J, f.prev, rnd), c: [number, number] = [0, 0]; for (const t of Object.values(team)) c[t]++;
    const h = r3(halfFor(Math.max(c[0]!, c[1]!)));
    return { ...f, phase: 'split', to: now + AKT.splitMs * spd(), team, h, st: settlePlaces(team, h, null), total: J.length };
  }
  if (f.phase === 'split') { if (now < f.to) return null; return { ...f, phase: 'place', to: now + AKT.placeMs * spd() }; }
  if (f.phase === 'place') {
    if (now < f.to) return null;
    const st = settlePlaces(f.team, f.h, picks, f.ar);
    return { ...f, phase: 'aim', to: now + AKT.aimMs * spd(), st, round: 1, cnt0: teamCount({ st, team: f.team }), mv: 0 };
  }
  if (f.phase === 'aim') { // 저장만 · 시간이 끝나면 조준선 공개
    if (now < f.to) return null;
    const aims: Record<string, TShot> = {}; for (const [u, sh] of Object.entries(shots || {})) { const s = f.st[u]; if (s?.on && sh && Number(sh.n) > s.n) aims[u] = { a: Number(sh.a) || 0, p: Number(sh.p) || 0, n: Number(sh.n) }; }
    return { ...f, phase: 'reveal', to: now + AKT.revealMs * spd(), aims };
  }
  if (f.phase === 'reveal') {
    if (now < f.to) return null;
    const st: Record<string, TStone> = {}; for (const u of ids(f.st)) st[u] = { ...f.st[u]! };
    for (const [u, sh] of Object.entries(f.aims || {})) if (st[u]?.on) fire(st[u]!, sh, `${f.round}b`);
    const any = Object.keys(f.aims || {}).length > 0;
    if (!any) return nextRound({ ...f, aims: undefined }, st, now);
    return { ...f, phase: 'turn', side: undefined, left: [], st: pack(st), mv: 1, t0: now, beat: f.beat + 1, to: now, aims: undefined };
  }
  // turn (차례 편 · 또는 동시 발사가 굴러가는 중 side 없음)
  const bm = Math.round(AKT.beatMs * spd());
  let st = f.st, gt = f.gt, ev = f.ev || [], hits = f.hits || {}, mv: 0 | 1 = f.mv, changed = false;
  if (mv) {
    if (now < f.t0 + f.bm) return null;
    const b = simT(f.st, f.h, f.gt, f.ar); st = b.st; gt = r3(f.gt + AKT.steps * AKT.dt);
    if (b.ev.length) ev = [...ev, ...b.ev].slice(-10);
    for (const [u, n] of Object.entries(b.hits)) hits = { ...hits, [u]: (hits[u] || 0) + n };
    mv = moving(st) ? 1 : 0; if (!mv) calm(st); changed = true;
  } else st = Object.fromEntries(ids(f.st).map((u) => [u, { ...f.st[u]! }]));
  // 한쪽이 모두 떨어지면 바로 끝 (굴러가는 중이면 다 멈춘 뒤)
  const c = teamCount({ st, team: f.team });
  if ((!c[0] || !c[1]) && !mv) return endOf({ ...f, st: pack(st), gt, ev, hits }, now);
  // 차례 편 발사 = 놓는 순간 (다음 박자에 들어감 · 한 사람 한 발)
  if (f.side != null && now < f.to) {
    const tk = `${f.round}${f.side}`;
    for (const [u, sh] of Object.entries(shots || {})) { const s = st[u]; if (!s?.on || f.team[u] !== f.side || s.tk === tk || !sh || !(Number(sh.n) > s.n)) continue; fire(s, sh, tk); mv = 1; changed = true; }
  }
  // 차례 끝 = 시간이 다 되고 다 멈춤 (차례 편이 모두 쐈으면 시간 전이라도 · 멈춘 뒤)
  const allShot = f.side != null && Object.entries(st).every(([u, s]) => !s.on || f.team[u] !== f.side || s.tk === `${f.round}${f.side}`);
  if (!mv && (f.side == null || now >= f.to || allShot)) {
    const left = f.left || [];
    if (f.side != null && left.length) { const nx = left[0]!; return { ...f, st: pack(st), gt, ev, hits, mv: 0, side: nx, left: left.slice(1), to: now + AKT.turnMs * spd() }; }
    return nextRound({ ...f, gt, ev, hits }, st, now);
  }
  if (!changed) return null;
  return { ...f, st: pack(st), gt, ev, hits, mv, t0: now, bm, beat: f.beat + 1 };
}

/** 폰 · TV 지금 보이는 판 = 박자 시작에서 지난 시간만큼 (개인전 viewRunner 와 같은 이어 셈) */
export function viewRunnerT() {
  let run: Run | null = null, src: Akt['st'] | null = null;
  return (f: Pick<Akt, 'st' | 'h' | 'gt' | 'ar' | 't0' | 'bm' | 'mv'>, now: number): { st: Record<string, TStone>; ev: TEv[] } => {
    if (!f.mv) { run = null; return { st: f.st, ev: [] }; }
    const k = Math.max(0, Math.min(AKT.steps * 3, Math.floor(((now - f.t0) / f.bm) * AKT.steps)));
    if (!run || src !== f.st || run.k > k || run.h !== f.h) { run = runOf(f.st, f.h, f.gt, f.ar); src = f.st; }
    while (run.k < k) step(run);
    const st: Record<string, TStone> = {}; for (const u of run.U) st[u] = { ...run.st[u]! };
    return { st, ev: run.ev.slice() };
  };
}

/** 궤적 미리 보기 (내 폰만) · full = 부딪힌 뒤 길까지(맞은 알이 멈출 자리 · 판 밖 = 빨강 · 내 알이 멈출 자리) / 아니면 첫 부딪힘까지 */
export function predictT(st: Record<string, TStone>, h: number, me: string, a: number, p: number, full: boolean, ar: number = AKT.r): { pts: [number, number][]; out: boolean; hit?: { u: string; x: number; y: number; ex?: number; ey?: number; out?: boolean }; myEnd?: [number, number] } {
  const s = st[me]; if (!s?.on) return { pts: [], out: false };
  let x = s.x, y = s.y, v: number = AKT.pow[Math.max(0, Math.min(2, p))]!; const cx = Math.cos(a), cy = Math.sin(a), pts: [number, number][] = [[x, y]];
  const others = Object.entries(st).filter(([u, o]) => u !== me && o.on);
  for (let k = 0; k < 400 && v > 0.05; k++) {
    v = Math.max(0, v - AKT.fric * AKT.dt); x += v * cx * AKT.dt; y += v * cy * AKT.dt;
    if (k % 2 === 0) pts.push([x, y]);
    if (Math.abs(x) > h || Math.abs(y) > h) { pts.push([x, y]); return { pts, out: true }; }
    const o = others.find(([, q]) => Math.hypot(q.x - x, q.y - y) < 2 * ar);
    if (o) {
      pts.push([x, y]);
      if (!full) return { pts, out: false, hit: { u: o[0], x: o[1].x, y: o[1].y } };
      // 부딪힌 뒤 = 진짜 판 계산 (나만 쏨) → 맞은 알 · 내 알이 멈출 자리
      const st2: Record<string, TStone> = {}; for (const [u, q] of Object.entries(st)) st2[u] = { ...q, s: 0, ok: 0, tg: '' };
      fire(st2[me]!, { a, p, n: 0 }, ''); const run = runOf(st2, h, 0, ar);
      for (let i = 0; i < 300 && (i === 0 || moving(run.st)); i++) step(run);
      const T = run.st[o[0]]!, M = run.st[me]!;
      return { pts, out: false, hit: { u: o[0], x: o[1].x, y: o[1].y, ex: T.x, ey: T.y, out: !T.on }, myEnd: M.on ? [M.x, M.y] : undefined };
    }
  }
  pts.push([x, y]); return { pts, out: false };
}

/** 🤖 가상 친구 = 가장 가까운 상대 알을 겨눔 (sim_square 봇 그대로) */
export function botShotT(f: Pick<Akt, 'st' | 'team'>, me: string, sk: number, rnd: Rnd = Math.random): { a: number; p: number } | null {
  const s = f.st[me]; if (!s?.on) return null;
  const foes = Object.entries(f.st).filter(([u, o]) => o.on && f.team[u] !== f.team[me]); if (!foes.length) return null;
  const [, o] = foes.reduce((m, c) => (Math.hypot(c[1].x - s.x, c[1].y - s.y) < Math.hypot(m[1].x - s.x, m[1].y - s.y) ? c : m)), d = Math.hypot(o.x - s.x, o.y - s.y);
  const g = Math.sqrt(-2 * Math.log(Math.max(1e-9, rnd()))) * Math.cos(2 * Math.PI * rnd());
  return { a: Math.atan2(o.y - s.y, o.x - s.x) + g * sk, p: d < 2.5 ? 0 : d < 6 ? 1 : 2 };
}
