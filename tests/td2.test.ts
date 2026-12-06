// 🏰 축제 디펜스 (📜 12/6 22d654a1 · 7cfbffb6): 시간표 305초 · ⚡ 판정 · 퀴즈 4개(넌센스 2 + 상식 2) · 보급 · 필살기 한 주기 한 번 · 자리 · 이길 확률
import { describe, expect, it } from 'vitest';
import { MAPS, PHASES, TOTAL, T2, judge, glowing, offOf, quizzesFor, commonQs, create, supply, skill, step, spots, dPath, calibrate, playOut, phaseAt, cycleOf, scoreOf, TYPES, CAL, type HeroIn } from '../src/rest/td2';
import { QS } from '../src/rest/ajae';

const heroes = (n: number, k = 0): HeroIn[] => [...Array.from({ length: n }, (_, i) => ({ uid: `s${k}u${i}`, ranged: (i + k) % 3 !== 0 })), { uid: 'T', ranged: false, teacher: true }];
/** uid 의 다음 반짝 가운데(Perfect) 시각 (t 뒤 · 싸우는 단계) */
const nextMid = (uid: string, t: number) => { for (let x = t; x < TOTAL; x += 0.01) { const { at } = cycleOf(uid, x); if (glowing(uid, x) && Math.abs(at - (T2.cyc - T2.glow / 2)) < 0.006) return x; } return -1; };

describe('🏰 축제 디펜스 · 시간표', () => {
  it('한 판 = 준비 10 + 웨이브 40×4 + 퀴즈 15×4 + 보스 60 + 결과 15 = 305초', () => {
    expect(TOTAL).toBe(305);
    expect(PHASES.map((p) => p.k).join(' ')).toBe('prep wave quiz wave quiz wave quiz wave quiz boss res');
    expect(PHASES.filter((p) => p.k === 'quiz').map((p) => p.q)).toEqual([0, 1, 2, 3]);
    expect(phaseAt(0).k).toBe('prep'); expect(phaseAt(10).k).toBe('wave'); expect(phaseAt(50).k).toBe('quiz'); expect(phaseAt(230).k).toBe('boss'); expect(phaseAt(300).k).toBe('res');
  });
});

describe('⚡ 타이밍 판정 (폰 · TV 같은 식)', () => {
  it('가운데 0.3초 = Perfect · 반짝 1초 나머지 = Good · 밖 = null(벌 없음)', () => {
    const u = 'abc', mid = nextMid(u, 10);
    expect(mid).toBeGreaterThan(10);
    expect(judge(u, mid)?.j).toBe('p');
    expect(judge(u, mid + 0.14)?.j).toBe('p');
    expect(judge(u, mid + 0.2)?.j).toBe('g');
    expect(judge(u, mid - 0.45)?.j).toBe('g');
    expect(judge(u, mid - 0.6)).toBeNull();
    expect(judge(u, mid)?.c).toBe(judge(u, mid - 0.45)?.c); // 같은 반짝 = 같은 주기 번호
  });
  it('준비 · 퀴즈 · 결과 때는 반짝이 없음', () => {
    for (let t = 0; t < 10; t += 0.05) expect(glowing('x', t)).toBe(false);
    for (let t = 50; t < 65; t += 0.05) expect(glowing('x', t)).toBe(false);
  });
  it('30명 반짝 시점이 흩어짐 (같은 0.1초에 몰리지 않음)', () => {
    const offs = new Set(Array.from({ length: 30 }, (_, i) => offOf(`u${i}`)));
    expect(offs.size).toBeGreaterThanOrEqual(15);
  });
});

describe('❓ 퀴즈 (넌센스 2 + 상식 2 · 3지선다)', () => {
  it('한 판 4문제 = 넌센스 · 상식 · 넌센스 · 상식 · 보기 3개 서로 다름 · 정답 칸 맞음', () => {
    const qs = quizzesFor(0, 'g1');
    expect(qs.map((q) => q.k)).toEqual(['aj', 'cm', 'aj', 'cm']);
    qs.forEach((q) => { expect(q.c).toHaveLength(3); expect(new Set(q.c).size).toBe(3); expect(q.a).toBeGreaterThanOrEqual(0); expect(q.a).toBeLessThan(3); });
    const aj = qs[0]!, src = QS.find((x) => x.q === aj.q)!; expect(aj.c[aj.a]).toBe(src.a); expect(aj.why).toBe(src.why);
    const cm = qs[1]!, row = commonQs().find((r) => r[0] === cm.q)!; expect(cm.c[cm.a]).toBe(row[1]); expect([...cm.c].sort()).toEqual(row.slice(1).sort());
  });
  it('넌센스 오답 = 다른 문제 답 · 정답과 글자 겹침 없음 (51문제 모두)', () => {
    const answers = new Set(QS.map((x) => x.a));
    for (let i = 0; i < 26; i++) quizzesFor(i, i).filter((q) => q.k === 'aj').forEach((q) => { const right = q.c[q.a]!; q.c.forEach((c, j) => { expect(answers.has(c)).toBe(true); if (j !== q.a) expect(Array.from(c).some((ch) => right.includes(ch))).toBe(false); }); });
  });
  it('하루 6판 = 문제 24개 겹치지 않음', () => {
    const all = Array.from({ length: 6 }, (_, i) => quizzesFor(i, `d${i}`)).flat().map((q) => q.q);
    expect(new Set(all).size).toBe(24);
  });
  it('상식 30문제 = 보기 3개 · 서로 다름', () => {
    expect(commonQs()).toHaveLength(30);
    commonQs().forEach((r) => { expect(r).toHaveLength(4); expect(new Set(r.slice(1)).size).toBe(3); });
  });
});

describe('🎁 보급 · ⚡ 필살기', () => {
  const S0 = () => create({ map: MAPS[0]!, seed: 1, heroes: heroes(20), hp0: 30 });
  it('🧱 성벽 = 정답자 1명 +1 · 최대 +30 · 100 넘지 않음', () => {
    const S = S0(); S.life = 50; expect(supply(S, 0, 40, 40)).toBe('brick'); expect(S.life).toBe(80);
    const S2 = S0(); S2.life = 95; supply(S2, 3, 20, 20); expect(S2.life).toBe(100);
    const S3 = S0(); S3.life = 60; supply(S3, 0, 5, 20); supply(S3, 0, 5, 20); expect(S3.life).toBe(65); // 한 퀴즈 한 번
  });
  it('💣 폭탄 = 정답자 수 · ❄ 얼음 = 정답자가 절반 넘을 때만', () => {
    const S = S0(); supply(S, 1, 7, 20); expect(S.bombs).toBe(7);
    const A = S0(); expect(supply(A, 2, 10, 20)).toBeNull(); expect(A.iceUntil).toBeLessThan(0);
    const B = S0(); expect(supply(B, 2, 11, 20)).toBe('ice'); expect(B.iceUntil).toBe(PHASES.find((p) => p.k === 'wave' && p.w === 4)!.a + T2.iceSec);
  });
  it('💣 폭탄 = 웨이브 2초부터 몬스터가 있으면 떨어짐 · 웨이브 안에 다 씀', () => {
    const S = S0(); S.bombs = 5; // 웨이브 1 시작 전에 넣음
    while (S.t < 11.9) step(S); expect(S.bombs).toBe(5);
    const kills: number[] = []; while (S.t < 50) { step(S); } S.fx.filter((f) => f.k === 'bomb').forEach((f) => kills.push(f.t));
    expect(S.bombs).toBe(0); expect(kills).toHaveLength(5); kills.forEach((t) => expect(t).toBeGreaterThanOrEqual(11.99));
  });
  it('필살기 = 한 주기 한 번 · Perfect 는 Good 보다 셈 · 연속 Perfect 셈', () => {
    const S = S0(); while (S.t < 20) step(S);
    expect(skill(S, 's0u1', 3, 'p')).toBe('p'); expect(skill(S, 's0u1', 3, 'p')).toBeNull(); expect(skill(S, 's0u1', 4, 'p')).toBe('p');
    const H = S.heroes.find((h) => h.uid === 's0u1')!; expect(H.pf).toBe(2); expect(H.streak).toBe(2);
    skill(S, 's0u1', 5, 'g'); expect(H.gd).toBe(1); expect(H.streak).toBe(0);
    expect(T2.pf.k).toBeGreaterThan(T2.gd.k); expect(T2.pf.r).toBeGreaterThan(T2.gd.r);
    expect(skill(S, 'nobody', 9, 'p')).toBeNull();
  });
});

describe('🗺 자리 · 🎯 난이도', () => {
  it('지도 5개 모두 31자리(학생 30 + 선생님 칸 별도) · 길 위 아님 · 화면 안', () => {
    MAPS.forEach((m) => { const P = spots(m, 31); expect(P).toHaveLength(31); expect(new Set(P.map((p) => p.join(','))).size).toBe(31); P.forEach(([x, y]) => { expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(16); expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(9); expect(dPath(m, x, y)).toBeGreaterThanOrEqual(0.69); }); });
  });
  it('한 판은 늦어도 보스 끝(290초)에 끝나고 결과가 남음', () => {
    const S = playOut({ map: MAPS[1]!, seed: 'x', heroes: heroes(12), hp0: 20 });
    expect(S.done).toBe(true); expect(S.endAt).toBeLessThanOrEqual(290 + 1e-6); expect(S.life).toBeGreaterThanOrEqual(0);
  });
  it('🔨 #2 난이도 = 지도 5개 × 20명 · 이길 확률 지도마다 30 ~ 100% (12판 표본) · 평균 55 ~ 88% (가상 학생 Perfect 30% · Good 40% · 퀴즈 60%)', () => {
    const out: number[] = [];
    for (const m of MAPS) { const H = heroes(20, 7), hp0 = calibrate({ map: m, seed: `g${m.id}`, heroes: H }); let w = 0; for (let s = 0; s < 12; s++) if (playOut({ map: m, seed: `ev${s}`, heroes: H, hp0 }).win) w++; out.push(w / 12); }
    out.forEach((r) => { expect(r).toBeGreaterThanOrEqual(0.3); });
    const avg = out.reduce((a, b) => a + b, 0) / out.length; expect(avg).toBeGreaterThanOrEqual(0.55); expect(avg).toBeLessThanOrEqual(0.88);
  }, 120000);
  it('🔨 #2 수치: 난이도 = 평균 점수 0 · 진 판 바닥 −30 · 가상 판 16 · 묘지 +1.5% · 보스 체력 55 · 속도 0.5', () => {
    expect(CAL.aim).toBe(0); expect(CAL.lossCap).toBe(30); expect(CAL.seeds).toBe(16); expect(CAL.mapK.crypt).toBe(1.015); expect(TYPES.b!.hp).toBe(55); expect(TYPES.b!.sp).toBe(0.5);
  });
  it('판 점수 = 이기면 남은 성 · 지면 남은 몬스터만큼 마이너스 · 진 판은 보스 끝(290초) 전에 끝남', () => {
    const H = heroes(10), m = MAPS[3]!;
    const hard = playOut({ map: m, seed: 'h', heroes: H, hp0: 400 }); expect(hard.win).toBe(false); expect((hard.left ?? 0) + (hard.leakHp ?? 0)).toBeGreaterThan(0); expect(scoreOf(hard)).toBe(-30); // 🐞 성에 닿아 끝난 보스도 셈 · 바닥 −30 expect(hard.endAt).toBeLessThan(290);
    const easy = playOut({ map: m, seed: 'h', heroes: H, hp0: 2 }); expect(easy.win).toBe(true); expect(scoreOf(easy)).toBe(easy.life);
  });
  it('아무도 안 누르면 더 어렵다 (필살기가 진짜로 도움이 됨)', () => {
    const H = heroes(20), m = MAPS[0]!, hp0 = calibrate({ map: m, seed: 'gg', heroes: H });
    let wTap = 0, wNone = 0; for (let s = 0; s < 12; s++) { if (playOut({ map: m, seed: `e${s}`, heroes: H, hp0 }).win) wTap++; if (playOut({ map: m, seed: `e${s}`, heroes: H, hp0, pPf: 0, pGd: 0 }).win) wNone++; }
    expect(wTap).toBeGreaterThan(wNone);
  }, 60000);
});
