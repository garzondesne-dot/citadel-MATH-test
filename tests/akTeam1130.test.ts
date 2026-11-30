// 🥏 알까기 팀전 (📜 11/27 TEAM-FINAL-v1) — 엔진 규칙 시험
import { describe, expect, it } from 'vitest';
import { AKT, botShotT, canFire, clampSpot, defaultSpots, fullPath, halfFor, predictT, settlePlaces, simT, splitTeams, startAkt, stepAkt, teamCount, type Akt, type TShot, type TStone } from '../src/rest/akTeam';
import { GAMES, GAME_FEAT, rewardOf } from '../src/rest/run';
import { SCHOOL_HIDE } from '../src/school/features.svelte';

const seeded = (s0: number) => { let s = s0; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const stone = (x: number, y: number, o: Partial<TStone> = {}): TStone => ({ x, y, vx: 0, vy: 0, on: 1, s: 0, ok: 0, tg: '', n: 0, tk: '', ...o });
/** 한 판을 봇으로 끝까지 (시계 0.15초 · 봇 = 차례마다 쏨) */
function playOut(n: number, seed: number) {
  const rnd = seeded(seed), U = Array.from({ length: n }, (_, i) => `u${i}`);
  let f: Akt = { ...startAkt(0), go: 1 }, now = 0, shots: Record<string, TShot> = {}; const phases = new Set<string>(); let turns = 0, maxMoveBeats = 0, mvRun = 0;
  for (let i = 0; i < 40000 && f.phase !== 'end'; i++) {
    now += 150;
    if (f.phase === 'aim' || f.phase === 'turn') for (const u of U) if (canFire(f, u) && !(shots[u] && shots[u]!.n > (f.st[u]?.n ?? 0))) { const b = botShotT(f, u, 0.25, rnd); if (b) shots[u] = { ...b, n: f.st[u]!.n + 1 }; }
    const nx = stepAkt(f, Object.fromEntries(U.map((u) => [u, 1])), null, shots, now, rnd);
    if (nx) { if (nx.phase === 'turn' && nx.side != null && (f.phase !== 'turn' || f.side !== nx.side)) turns++; f = nx; phases.add(f.phase); }
    mvRun = f.mv ? mvRun + 1 : 0; maxMoveBeats = Math.max(maxMoveBeats, mvRun);
  }
  return { f, now, phases, turns, maxMoveBeats };
}

describe('🥏 알까기 팀전', () => {
  it('리모컨 목록 = 개인전 · 팀전 둘 (같은 🥏 · 팀전 = 따로 스위치 · 학교판 숨김)', () => {
    expect(GAMES.map((g) => g.k)).toEqual(expect.arrayContaining(['ak', 'akt']));
    expect(GAME_FEAT.akt).toBe('rest-alkkagi-team');
    expect(SCHOOL_HIDE).toContain('rest-alkkagi-team');
  });
  it('📜 판 = 9 대 9 → 14 × 14 (알 반지름 0.7) · 인원에 맞춰 줄임 · 2 대 2 = 7 × 7', () => {
    expect(halfFor(9) * 2).toBeCloseTo(14); expect(halfFor(2) * 2).toBeCloseTo(7); expect(AKT.r).toBe(0.7);
  });
  it('편 나누기 = 반반 (홀수 = 붉은 편 +1) · 지난 판 정타 많은 학생이 양쪽에 갈림', () => {
    const t = splitTeams(["a", "b", "c", "d", "e"], undefined, seeded(3)), c: number[] = [0, 0]; for (const x of Object.values(t)) c[x] = (c[x] ?? 0) + 1;
    expect(c).toEqual([3, 2]);
    const prev = { a: 9, b: 8, c: 1, d: 0 }, t2 = splitTeams(['a', 'b', 'c', 'd'], prev, seeded(5));
    expect(t2.a).not.toBe(t2.b); // 1 · 2등 = 다른 편
  });
  it('📜 자리 잡기 = 우리 진영 안으로만 · 안 고르면 기본 줄 · 겹치면 비켜 놓음', () => {
    const team = { a: 0, b: 0, c: 1, d: 1 } as const, h = halfFor(2);
    expect(clampSpot(0, 0, -5, h)[1]).toBeGreaterThan(0); // 붉은 편이 위로 끌어도 우리 진영(아래)
    expect(clampSpot(1, 0, 5, h)[1]).toBeLessThan(0);
    const st = settlePlaces({ ...team }, h, { a: { x: 0, y: 2 }, b: { x: 0.1, y: 2 } });
    expect(Math.hypot(st.a!.x - st.b!.x, st.a!.y - st.b!.y)).toBeGreaterThanOrEqual(1.4);
    const def = defaultSpots({ ...team }, h); expect(st.c!.x).toBe(def.c![0]); expect(st.c!.y).toBe(def.c![1]);
  });
  it('📜 정타만 떨어짐: 쏜 알이 처음 맞힌 알 = 밖으로 · 그 알이 밀어낸(연쇄) 알 = 선에서 멈춤', () => {
    // 쏜 알 me → 맞힌 알 A → A 가 B 를 밀어 B 가 선 밖으로 가려 함
    const h = 7, st: Record<string, TStone> = { me: stone(0, 4, { s: 1, vy: -15 }), A: stone(0, 2), B: stone(0, -6) };
    let cur = st; for (let i = 0; i < 40; i++) cur = simT(cur, h, 0, 0.7).st;
    expect(cur.A!.on).toBe(1); // A 는 정타지만 B 앞에서 멈춤
    expect(cur.B!.on).toBe(1); // B = 연쇄 = 떨어지지 않음
    expect(Math.abs(cur.B!.y)).toBeLessThanOrEqual(h);
    // 정타 알은 밖으로 나가면 떨어짐
    const st2: Record<string, TStone> = { me: stone(0, -4, { s: 1, vy: -15 }), A: stone(0, -5.5) }; let c2 = st2; for (let i = 0; i < 40; i++) c2 = simT(c2, h, 0, 0.7).st;
    expect(c2.A!.on).toBe(0);
  });
  it('📜 쏜 알이 판 밖으로 나가면 떨어짐', () => {
    let st: Record<string, TStone> = { me: stone(0, 5, { s: 1, vy: 15 }) }; for (let i = 0; i < 20; i++) st = simT(st, 7, 0, 0.7).st;
    expect(st.me!.on).toBe(0);
  });
  it('📜 흐름: 모이기 → 편 3초 → 자리 15초 → 첫 턴 6초 저장 → 공개 1초 → 동시 발사 → 적은 편 먼저 10초 → … → 한쪽 0 = 끝', () => {
    const r = playOut(10, 11);
    expect(r.f.phase).toBe('end');
    expect([...r.phases]).toEqual(expect.arrayContaining(['split', 'place', 'aim', 'reveal', 'turn', 'end']));
    const c = teamCount(r.f); expect(c[0] === 0 || c[1] === 0).toBe(true);
    expect(r.f.wt).toBe(c[0] ? 0 : 1);
    expect(r.now).toBeLessThan(6 * 60_000); // 한 판 6분 안 (봇 · 설계 어림 2분 반 ~ 3분)
  });
  it('9 대 9 봇 20판 = 모두 끝남 · 평균 시간 기록', () => {
    const ts: number[] = []; for (let s = 1; s <= 20; s++) { const r = playOut(18, s * 7); expect(r.f.phase).toBe('end'); ts.push(r.now); }
    const avg = ts.reduce((a, b) => a + b, 0) / ts.length / 60000; console.log(`9 대 9 봇 한 판 평균 ${avg.toFixed(1)}분 · 최장 ${(Math.max(...ts) / 60000).toFixed(1)}분`);
    expect(avg).toBeLessThan(6);
  });
  it('📜 차례 = 알이 적은 편 먼저 · 같은 수 = 동시(aim) · 차례가 아닌 편은 못 쏨 · 한 사람 한 발', () => {
    const team = { a: 0, b: 0, c: 1 } as const;
    const f: Akt = { ...startAkt(0), phase: 'aim', to: 0, team: { ...team }, st: { a: stone(0, 3), b: stone(2, 3), c: stone(0, -3) }, h: 7, round: 1, cnt0: [2, 1] } as Akt;
    // 공개 → 아무도 안 쏨 → 다음 라운드 = 2 대 1 → 푸른 편(적음) 먼저
    const r1 = stepAkt(f, null, null, {}, 1)!; expect(r1.phase).toBe('reveal');
    const r2 = stepAkt(r1, null, null, null, r1.to + 1)!; expect(r2.phase).toBe('turn'); expect(r2.side).toBe(1); expect(r2.left).toEqual([0]);
    expect(canFire(r2, 'c')).toBe(true); expect(canFire(r2, 'a')).toBe(false);
    expect(fullPath(r2, 1)).toBe(true); expect(fullPath(r2, 0)).toBe(false); // 📜 적은 편 = 부딪힌 뒤 길까지
    const r3 = stepAkt(r2, null, null, { c: { a: Math.PI, p: 0, n: 1 }, a: { a: 0, p: 2, n: 1 } }, r2.to - 5000)!;
    expect(r3.st.c!.tk).toBe('21'); expect(r3.st.a!.tk).toBe(''); // 붉은 편 a 의 발사는 버림
    expect(canFire(r3, 'c')).toBe(false); // 한 발
  });
  it('궤적: 많은 편 = 첫 부딪힘까지 · 적은 편 = 맞은 알이 멈출 자리 · 판 밖이면 빨강', () => {
    const st = { me: stone(0, 3), o: stone(0, -4) };
    const a = -Math.PI / 2, short = predictT(st, 7, 'me', a, 2, false), full = predictT(st, 7, 'me', a, 2, true);
    expect(short.hit?.u).toBe('o'); expect(short.hit?.ex).toBeUndefined();
    expect(full.hit?.out).toBe(true); // 세게 = 밀려서 판 밖
  });
  it('보상 = 이긴 편 💎 30 · 참가 10 (지금 쉼터 규칙)', () => {
    const f = { kind: 'akt', phase: 'end', team: { a: 0, b: 1 }, wt: 0 } as unknown as Parameters<typeof rewardOf>[0];
    expect(rewardOf(f, 'a')?.gem).toBe(30); expect(rewardOf(f, 'b')?.gem).toBe(10); expect(rewardOf(f, 'x')).toBeNull();
  });
  it('📜 20라운드를 넘기면 라운드마다 판이 한 줄씩 줄어듦', () => {
    const f: Akt = { ...startAkt(0), phase: 'turn', side: undefined, left: [], to: 0, team: { a: 0, c: 1 }, st: { a: stone(0, 6), c: stone(0, -1) }, h: 7, round: AKT.maxRounds, mv: 0 } as Akt;
    const r = stepAkt(f, null, null, null, 10)!;
    expect(r.h).toBeCloseTo(6.3); expect(r.round).toBe(AKT.maxRounds + 1);
  });
});
describe('🥏 팀전 무승부', () => {
  it('두 편이 같은 발사에서 모두 떨어짐 = 무승부 · 모두 참가 💎 10', () => {
    const f: Akt = { ...startAkt(0), phase: 'turn', side: undefined, left: [], to: 0, team: { a: 0, c: 1 }, st: { a: stone(0, 6, { on: 0 }), c: stone(0, -1, { on: 0 }) }, h: 7, round: 3, mv: 0 } as Akt;
    const r = stepAkt(f, null, null, null, 10)!;
    expect(r.phase).toBe('end'); expect(r.wt).toBeUndefined();
    expect(rewardOf(r as unknown as Parameters<typeof rewardOf>[0], 'a')?.gem).toBe(10);
  });
});
describe('👆 당겨 쏘기 (🐞 11/30 모서리)', () => {
  it('힘 세 단계 그대로 · 가장 센 힘까지 80px (화면 끝에서도 닿게)', async () => {
    const { pullPower } = await import('../src/ui/rest/pull');
    expect([10, 30, 60, 80, 200].map(pullPower)).toEqual([-1, 0, 1, 2, 2]);
  });
});
