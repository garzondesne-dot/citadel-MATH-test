// ⚡ 차원문 다음 기준 (📜 11/30 선생님 「108 넘어가면 기준점도 바꿔서 표시」)
import { describe, expect, it } from 'vitest';
import { energyGoal, gateCard, GATE_TXT } from '../src/school/gate';

describe('⚡ 다음 기준 144 · 180 · 216', () => {
  it('108 전 = 기준 108 · 넘으면 각성 Ⅰ 144 → Ⅱ 180 → Ⅲ 216 → 전설의 문', () => {
    expect(energyGoal(50)).toMatchObject({ m: 108, lo: 0, label: '기준', stage: 0 });
    expect(energyGoal(108)).toMatchObject({ m: 144, lo: 108, label: '각성 Ⅰ까지', stage: 1, bar: 0 });
    expect(energyGoal(126).bar).toBeCloseTo(0.5);
    expect(energyGoal(150)).toMatchObject({ m: 180, label: '각성 Ⅱ까지', stage: 2 });
    expect(energyGoal(200)).toMatchObject({ m: 216, label: '각성 Ⅲ까지', stage: 3 });
    expect(energyGoal(230)).toMatchObject({ done: true, bar: 1, label: '✨ 전설의 문', stage: 4 });
  });
  it('TV 카드 · 리모컨 = 같은 숫자 (n / 다음 기준 · 막대 = 그 구간)', () => {
    const t = (e: number) => ({ n: 20, pass: 18, e, at: 0 });
    expect(gateCard('energy', t(50), 0, 0)).toMatchObject({ m: 108, k: '⚡ 에너지 · 기준 108' });
    const c = gateCard('energy', t(126), 0, 0)!; expect(c.m).toBe(144); expect(c.k).toContain('각성 Ⅰ까지 144'); expect(c.bar).toBeCloseTo(0.5);
    expect(gateCard('energy', t(230), 0, 0)!.k).toContain('전설의 문');
    expect(GATE_TXT.gain(120)).toBe('⚡ 내 에너지 +1 → 우리 반 120 / 144');
  });
});
