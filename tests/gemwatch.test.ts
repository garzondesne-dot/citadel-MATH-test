// 🚩 💎 급증 (DECISIONS 「💎 자기 지갑 조작 = A + 📊 급증 표시」)
import { describe, expect, it } from 'vitest';
import { check, snapOf, TOL } from '../src/school/gemwatch';

const H = 3600e3;
describe('🚩 💎 급증', () => {
  const prev = snapOf({ total: 100, day: { d1: 40 } }, 0);
  it('한도 안에서 번 것(day 늘어남) = 🚩 없음', () => {
    expect(check(prev, { total: 190, day: { d1: 40, d2: 90 } }, null, H)).toBeNull();
  });
  it('선생님 선물 · 연속 참여 · 레벨 log · 받은 선물 = 설명됨', () => {
    expect(check(prev, { total: 160, day: { d1: 40 }, log: { teacher_9: { g: 50, at: 10 } } }, null, H)).toBeNull();
    expect(check(prev, { total: 160, day: { d1: 40 } }, { fun1: { g: 50, at: 10, got: true } }, H)).toBeNull();
  });
  it('기록 없이 늘어남 = 🚩 (작은 몫 TOL 까지는 봐줌)', () => {
    expect(check(prev, { total: 100 + TOL, day: { d1: 40 } }, null, H)).toBeNull();
    const f = check(prev, { total: 600, day: { d1: 40 } }, null, H)!;
    expect(f.extra).toBe(500 - TOL); expect(f.from).toBe(100); expect(f.to).toBe(600);
  });
  it('📜 11/19 하루 한도 없음 = 하루 200 을 벌어도 🚩 없음', () => {
    expect(check(prev, { total: 300, day: { d1: 40, d2: 200 } }, null, H)).toBeNull();
  });
  it('쓴 것(💎 줄어듦) = 🚩 없음', () => {
    expect(check(prev, { total: 10, day: { d1: 40 } }, null, H)).toBeNull();
  });
});

// 🐞 12/4 1-2 #11 · 머리 #대시보드-이상기록-2차: 오래전에 만든 선물을 늦게 받음 · 설문 · 차원문 보상 = 설명됨
describe('💎 🚩 12/4 늦게 받은 선물 · 빠졌던 보상 키', () => {
  const H = 2 * 864e5 * 10;
  it('11/30 에 만든 💎 300 선물을 사진 뒤에 받음 = 🚩 아님 (만든 때가 아니라 받은 합의 차이로 셈)', () => {
    const before = { war: { g: 300, at: 1, got: false }, a: { g: 10, at: 1, got: true } };
    const prev = snapOf({ total: 471, day: { d1: 322 } }, H - 864e5 * 2, before);
    const after = { war: { g: 300, at: 1, got: true }, a: { g: 10, at: 1, got: true } };
    expect(check(prev, { total: 911, day: { d1: 412 }, log: { survey12: { g: 10, at: H }, gate_pass: { g: 20, at: H } } }, after, H)).toBeNull();
  });
  it('받은 선물로도 설명 안 되는 늘어남은 그대로 🚩', () => {
    const prev = snapOf({ total: 100, day: {} }, 0, {});
    expect(check(prev, { total: 500, day: {} }, { x: { g: 50, at: 1, got: true } }, H)?.extra).toBe(500 - 100 - 50 - TOL);
  });
  it('옛 사진(gg 없음)은 예전 방식 그대로', () => {
    const prev = snapOf({ total: 100, day: {} }, H);
    expect(prev.gg).toBeUndefined();
    expect(check(prev, { total: 200, day: {} }, { x: { g: 100, at: 1, got: true } }, H + 1)?.extra).toBe(100 - TOL);
  });
});
