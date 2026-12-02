// 🌀 12/2 세트 A·B·C 오답 피드백 (q1202-08): 7문항 × 3세트 · 정답 안 샘 · 내 기록 줄 · 개념 · 차시
import { describe, expect, it } from 'vitest';
import { PACKS } from '../src/engine/packs';
import { ABC_ITEMS, ABC_FB, abcFeedback, midsOf } from '../src/school/abcFeedback';
import { ABC_N, ABC_SETS } from '../src/school/abcSheet';
import type { LessonPack } from '../src/model/types';

describe('🌀 세트 오답 피드백', () => {
  it('7문항 × 3세트 = 힌트 21줄 · 빈칸 없음 · 숫자 · 보기 번호 없음(정답 안 샘)', () => {
    expect(ABC_ITEMS.length).toBe(ABC_N);
    const all = ABC_ITEMS.flatMap((it) => ABC_SETS.map((s) => it.hint[s]));
    expect(all.length).toBe(21);
    for (const h of all) { expect(h.trim().length).toBeGreaterThan(8); expect(h.replace('1부터', '')).not.toMatch(/\d|[①②③④]|정답/); } // 「1부터 나눠 보기」 = 방법이라 둠
  });
  it('개념 · 차시 (머리 검토 12/3): ④ 2 · ⑤ 5 · ⑥ 11 · ⑦ 14차시 · ①②③ 도형의 이동(1학기) · 앱 차시 = 개념 뒤 몬스터 있음', () => {
    for (const it of ABC_ITEMS) {
      if (it.lid) { expect(it.no).toBeTruthy(); const L = PACKS.find((x) => x.id === it.lid); if (L) expect(midsOf(L, it.cid).length).toBeGreaterThan(0); } // ex-11 · ex-14 = 서버 팩 (시험엔 없음)
      else expect(it.unit).toBe('도형의 이동(1학기)');
    }
    const f = abcFeedback(PACKS, 'A', [1, 4, 5, 6, 7]);
    expect(f.map((x) => `${x.n}|${x.concept}|${x.where}`)).toEqual(['1|x축 대칭이동|도형의 이동(1학기)', '4|원소와 집합(약수)|2차시', '5|차집합|5차시', '6|명제의 대우|11차시', '7|함숫값|14차시']);
  });
  it('서버 팩 차시(ex-11 · ex-14) = 올라와 있으면 그 기록에서 찾음 · cid 없음 = 차시 몬스터 전부', () => {
    const fake = (id: string, no: number, steps: string[]) => ({ id, no, title: 't', steps: steps.map((x) => { const [kind, sid] = x.split(':'); return { kind, id: sid, title: sid }; }) }) as unknown as LessonPack;
    const P = [...PACKS, fake('ex-11', 11, ['concept:c1', 'monster:m1', 'concept:c2', 'monster:m2']), fake('ex-14', 14, ['concept:c1', 'concept:c2', 'monster:m1', 'concept:c3', 'monster:m2'])];
    expect(abcFeedback(P, 'A', [6], { 'ex-11': { mons: { m1: 'f', m2: 'x' } } })[0]!.mine).toBe('fixed'); // c1 뒤 m1 만
    expect(abcFeedback(P, 'A', [6], { 'ex-11': { mons: { m1: 'o', m2: 'x' } } })[0]!.mine).toBe('ok');
    expect(abcFeedback(P, 'A', [7], { 'ex-14': { mons: { m1: 'o', m2: 'x' } } })[0]!.mine).toBe('trip'); // 함숫값 = 차시 전부
    expect(abcFeedback(PACKS, 'A', [7], { 'ex-14': { mons: { m1: 'x' } } })[0]!.mine).toBe('none'); // 팩이 안 왔으면 기록 없음 줄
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
    expect(abcFeedback(PACKS, 'A', [1], { 'set-05': { mons: { [mid]: 'x' } } })[0]!.mine).toBe('none'); // 게임 차시 없는 문항 (1학기)
  });
  it('틀린 번호 순서 그대로 · 문항표 밖 번호 = 번호만', () => {
    const f = abcFeedback(PACKS, 'B', [7, 2, 9]);
    expect(f.map((x) => x.n)).toEqual([7, 2, 9]); expect(f[2]).toMatchObject({ concept: '', hint: '', mineText: '' });
  });
});
