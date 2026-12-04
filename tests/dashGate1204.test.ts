// 🐞 12/4 학생 시트: 🌀 차원문 기록(no 0) = 「0차시 · 수업 안 함」 · 반이 안 한 차시 = 「불참」 → 차시 번호 · 반이 한 차시 목록
import { describe, expect, it } from 'vitest';
import { memoryStore } from '../src/store/device';
import type { Store } from '../src/model/types';
import { PACKS } from '../src/engine/packs';
import { isGatePack } from '../src/school/gate';
import { realClass } from '../src/school/dash';

describe('📊 학생 시트 차원문 · 안 한 차시', () => {
  it('차원문 기록 no 0 → 차시 번호가 0 이 아님 · heldIds = 반이 수업한 차시만', () => {
    const G = PACKS.find((p) => isGatePack(p))!;
    const S: Store = { ...memoryStore(), kind: 'memory' };
    S.set('school/roster/1-2', { 1: '가', 2: '나' });
    S.set(`records/1-2/1/${G.id}`, { at: 1, code: 'X', no: 0, perfects: 0, right: 0, total: 0 });
    S.set('records/1-2/1/set-04', { at: 1, code: 'Y', no: 4, conc: { a: [1, 1] }, boss: 3, bossN: 3 });
    S.set('records/1-2/2/set-04', { at: 1, code: 'Y', no: 4, conc: { a: [1, 1] }, boss: 2, bossN: 3 });
    const c = realClass(S, '1-2'), s1 = c.studs.find((x) => x.n === 1)!, s2 = c.studs.find((x) => x.n === 2)!;
    expect(s1.rec[G.id]?.no).toBeGreaterThan(0);
    expect(s1.heldIds).toEqual(expect.arrayContaining([G.id, 'set-04']));
    expect(s1.heldIds).not.toContain('set-02'); // 반이 안 한 차시
    expect(s2.rec[G.id]).toBeUndefined(); // 2번 = 차원문 불참 (반은 함)
    expect(s2.heldIds).toContain(G.id);
  });
});

import { isExcluded, isLeft, setLeft } from '../src/school/school';
import { gateRoster } from '../src/school/gate';
describe('🚪 자퇴 = 반 통계에서만 빠짐 (📜 12/4)', () => {
  it('켜면 x(통계 · 게임 머릿수 빠짐) · gone · 기록 그대로 · 끄면 되돌아옴', () => {
    const S: Store = { ...memoryStore(), kind: 'memory' };
    S.set('school/roster/1-2', { 1: '가', 5: '마' });
    S.set('records/1-2/1/set-04', { at: 1, code: 'Y', no: 4, conc: { a: [1, 1] }, boss: 3, bossN: 3 });
    setLeft(S, '1-2', 5, true);
    expect(isLeft(S, '1-2', 5)).toBe(true);
    expect(isExcluded(S, '1-2', 5)).toBe(true); // 📜 12/4 「게임에서도 빼기」
    expect(gateRoster(S, '1-2').map((p) => p.num)).toEqual([1]); // 🌀 차원문 80% 분모
    const c = realClass(S, '1-2'), s5 = c.studs.find((x) => x.n === 5)!, s1 = c.studs.find((x) => x.n === 1)!;
    expect(s5.x).toBe(true); expect(s5.gone).toBe(true);
    expect(s1.x).toBe(false); expect(s1.gone).toBeFalsy();
    setLeft(S, '1-2', 5, false);
    expect(S.get('school/left/1-2/5')).toBeNull();
    expect(realClass(S, '1-2').studs.find((x) => x.n === 5)!.x).toBe(false);
    expect(isExcluded(S, '1-2', 5)).toBe(false);
  });
});

describe('📜 12/4 형성평가를 연 수업에서 한 문제도 안 낸 학생 = 「— 안 냄」', () => {
  it('bossM 모두 n → bossNone · 평균에서 빠짐 · 반 아무도 안 냈으면 그대로', () => {
    const S: Store = { ...memoryStore(), kind: 'memory' };
    S.set('school/roster/1-5', { 1: '가', 2: '나' });
    S.set('records/1-5/1/set-06', { at: 1, code: 'Y', no: 6, conc: { a: [1, 1] }, boss: 6, bossN: 6, bossM: 'oooooo' });
    S.set('records/1-5/2/set-06', { at: 1, code: 'Y', no: 6, conc: { a: [1, 1] }, boss: 0, bossN: 6, bossM: 'nnnnnn' });
    const c = realClass(S, '1-5'), s1 = c.studs.find((x) => x.n === 1)!, s2 = c.studs.find((x) => x.n === 2)!;
    expect(s2.rec['set-06']).toMatchObject({ bossNone: true, noBoss: true, boss: 0, bossN: 0 });
    expect(s1.rec['set-06']?.bossNone).toBeFalsy(); expect(s2.boss ?? null).toBeNull(); expect(s1.boss).toBe(100); // 반 평균 · 개인 형성평가 % 에서 빠짐
    const T: Store = { ...memoryStore(), kind: 'memory' }; // 반 아무도 안 냄 = 안 연 수업 → 「안 냄」 아님
    T.set('school/roster/1-1', { 1: '가' });
    T.set('records/1-1/1/set-06', { at: 1, code: 'Y', no: 6, conc: { a: [1, 1] }, boss: 0, bossN: 6, bossM: 'nnnnnn' });
    expect(realClass(T, '1-1').studs[0]!.rec['set-06']?.bossNone).toBeFalsy();
  });
});
