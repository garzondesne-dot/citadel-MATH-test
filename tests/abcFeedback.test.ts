// 🌀 12/2 세트 A·B·C 오답 피드백 (q1202-08): 7문항 × 3세트 · 정답 안 샘 · 내 기록 줄 · 개념 · 차시
import { describe, expect, it } from 'vitest';
import { PACKS } from '../src/engine/packs';
import { ABC_ITEMS, ABC_FB, abcFeedback, midsOf } from '../src/school/abcFeedback';
import { ABC_N, ABC_SETS } from '../src/school/abcSheet';

describe('🌀 세트 오답 피드백', () => {
  it('7문항 × 3세트 = 힌트 21줄 · 빈칸 없음 · 숫자 · 보기 번호 없음(정답 안 샘)', () => {
    expect(ABC_ITEMS.length).toBe(ABC_N);
    const all = ABC_ITEMS.flatMap((it) => ABC_SETS.map((s) => it.hint[s]));
    expect(all.length).toBe(21);
    for (const h of all) { expect(h.trim().length).toBeGreaterThan(8); expect(h.replace('1부터', '')).not.toMatch(/\d|[①②③④]|정답/); } // 「1부터 나눠 보기」 = 방법이라 둠
  });
  it('개념 · 차시: 게임 차시가 있으면 n차시 · 없으면 단원 이름 · 개념 단계 뒤 몬스터가 있음', () => {
    for (const it of ABC_ITEMS) {
      if (it.lid) { const L = PACKS.find((x) => x.id === it.lid)!; expect(L).toBeTruthy(); expect(midsOf(L, it.cid!).length).toBeGreaterThan(0); }
      else expect(it.unit).toBeTruthy();
    }
    const f = abcFeedback(PACKS, 'A', [1, 5, 6]);
    expect(f.map((x) => `${x.n}|${x.concept}|${x.where}`)).toEqual(['1|x축 대칭이동|도형의 이동', '5|차집합|5차시', '6|명제의 대우|9차시']);
  });
  it('세트마다 다른 힌트 · C세트 다시(R) = C 힌트', () => {
    expect(abcFeedback(PACKS, 'A', [5])[0]!.hint).not.toBe(abcFeedback(PACKS, 'B', [5])[0]!.hint);
    expect(abcFeedback(PACKS, 'R', [5])[0]!.hint).toBe(abcFeedback(PACKS, 'C', [5])[0]!.hint);
  });
  it('내 기록 = 고쳐 맞힘(f) > 넘어짐(x) > 맞힘(o) > 없음 · 오답노트 복습한 x = 고침', () => {
    const mid = midsOf(PACKS.find((x) => x.id === 'set-05')!, 'c4')[0]!;
    const one = (mons: Record<string, string>, bon = {}) => abcFeedback(PACKS, 'A', [5], { 'set-05': { mons } }, bon)[0]!;
    expect(one({ [mid]: 'f' }).mineText).toBe(ABC_FB.fixed);
    expect(one({ [mid]: 'x' }).mineText).toBe(ABC_FB.trip);
    expect(one({ [mid]: 'x' }, { review: { 'set-05': { [mid]: 1 } } }).mineText).toBe(ABC_FB.fixed);
    expect(one({ [mid]: 'o' }).mine).toBe('ok');
    expect(one({}).mineText).toBe(ABC_FB.none);
    expect(abcFeedback(PACKS, 'A', [1], { 'set-05': { mons: { [mid]: 'x' } } })[0]!.mine).toBe('none'); // 게임 차시 없는 문항
  });
  it('틀린 번호 순서 그대로 · 문항표 밖 번호 = 번호만', () => {
    const f = abcFeedback(PACKS, 'B', [7, 2, 9]);
    expect(f.map((x) => x.n)).toEqual([7, 2, 9]); expect(f[2]).toMatchObject({ concept: '', hint: '', mineText: '' });
  });
});
