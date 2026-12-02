// 🎯 캠프 「오늘의 한 걸음」 (📜 12/2 · 머리 🔨) — 순서 · 학교판 · ④ 본 것 기준
import { describe, expect, it } from 'vitest';
import { focusOf, seenAfter, stepsOf, type StepIn } from '../src/school/campStep';
import { mergeMock } from '../src/school/mockExam';

const base: StepIn = { school: false, open: false, survey: null, band: '', mock: null, bon: {}, note: 0, castle: null };
const ks = (i: Partial<StepIn>) => stepsOf({ ...base, ...i }).map((s) => s.k);

describe('🎯 오늘의 한 걸음', () => {
  it('맞는 것 하나 = 위에서부터 · 나머지 = 다른 할 일', () => {
    const top = { tries: 1, at: 100, top: [{ lid: 'L7', c: '명제' }] };
    expect(ks({ open: true, survey: { twelve: true }, band: '📄 무지의 마왕까지 D-8', note: 3, castle: { pack: 'eval-1', floor: 1 } })).toEqual([]); // 수업 열림 = 카드 없음 (아래 입장 단추 하나)
    expect(ks({ survey: { twelve: true }, band: '📄 무지의 마왕까지 D-8', note: 3, castle: { pack: 'eval-1', floor: 1 } })).toEqual(['survey', 'mock', 'note', 'castle']);
    expect(ks({ band: 'b', mock: top, note: 2 })).toEqual(['focus', 'note']);
    expect(ks({})).toEqual(['dummy']);
    expect(ks({ note: 1 })).toEqual(['note']); // ⑦ = 다른 것이 없을 때만
  });
  it('학교판 = ⑤⑦ 만 (① 수업 = 카드 없음)', () => {
    expect(ks({ school: true, survey: { twelve: true }, band: 'b', note: 2, castle: { pack: 'p', floor: 2 } })).toEqual(['note']);
    expect(ks({ school: true })).toEqual(['dummy']);
  });
  it('문구 = 머리 요청 그대로', () => {
    const s = stepsOf({ ...base, survey: { twelve: true }, band: '📄 무지의 마왕 · 내일이다', note: 4, castle: { pack: 'p', floor: 2 } });
    expect(s.map((x) => `${x.title} [${x.btn}]`)).toEqual([
      '📝 한 학기를 돌아봐 줘요 · 5분 [설문하기]', '📄 무지의 마왕 · 내일이다 · 모의전 한 번 [모의전 도전]', '📒 넘어졌던 문제 4개가 기다려요 [하나 풀기]', '🏰 2층 방이 열려 있어요 [도전]',
    ]);
    expect(stepsOf(base)[0]).toMatchObject({ title: '🎯 오늘도 한 판, 허수아비', btn: '한 판' });
  });
  it('④ 본 것 = 모의전 뒤 그 차시 허수아비 한 판 또는 오답 복습', () => {
    const m = { tries: 1, at: 1000, top: [{ lid: 'A', c: '개념 A' }, { lid: 'B', c: '개념 B' }] };
    expect(focusOf(m, {})).toEqual({ lid: 'A', concept: '개념 A' });
    expect(focusOf(m, { A: { m1: { tries: 1, at: 900 } } })?.lid).toBe('A'); // 모의전 앞 = 안 본 것
    expect(focusOf(m, { A: { m1: { tries: 1, at: 1500 } } })?.lid).toBe('B');
    expect(focusOf(m, { A: { m1: { at: 1500 } }, review: { B: { m2: 2000 } } })).toBeNull();
    expect(seenAfter({ review: { A: { boss: 1001 } } }, 'A', 1000)).toBe(true);
  });
  it('모의전 기록에 마지막 판 3가지가 남음 (다음 판이 덮음)', () => {
    const r1 = mergeMock(null, 6, { A: 1 }, 10, [{ lid: 'A', c: 'a' }]);
    expect(r1.top).toEqual([{ lid: 'A', c: 'a' }]);
    expect(mergeMock(r1, 7, {}, 20, [{ lid: 'B', c: 'b' }]).top).toEqual([{ lid: 'B', c: 'b' }]);
    expect(mergeMock(r1, 7, {}, 20).top).toEqual([{ lid: 'A', c: 'a' }]);
  });
});
