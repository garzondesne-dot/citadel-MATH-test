// 🏰 📜 12/2 선생님 「10개 모두」 D — 숫자 보기 고르기 → 숫자 직접 입력 (판정 = 지금 규칙 · 학습지 숫자 그대로)
import { describe, expect, it } from 'vitest';
import { checkCastle, numInput, roomPack } from '../src/school/castle';
import { grade } from '../src/engine/grade';
import type { Question } from '../src/model/types';
import CASTLE1 from '../src/subjects/common-math2/trial/castle-1.json';

const q = (choices: string[], answerIndex: number, o = {}) => ({ type: 'choice', question: 'Q', choices, answerIndex, hint: '힌트', why: '까닭', ...o }) as unknown as Question;
describe('🏰 D 숫자 보기 → 직접 입력', () => {
  it('정수 보기 = number · 정답 그대로 · 힌트 · 까닭 남음', () => {
    const n = numInput(q(['3', '5', '−2', '8'], 2)) as unknown as Record<string, unknown>;
    expect(n.type).toBe('number'); expect(n.answer).toBe(-2); expect(n.hint).toBe('힌트'); expect(n.why).toBe('까닭');
    expect('choices' in n).toBe(false);
    expect(grade(n as unknown as Question, -2)).toBe(true); expect(grade(n as unknown as Question, 3)).toBe(false);
  });
  it('분수 보기 = 글 입력 (2/3)', () => {
    const t = numInput(q(['1/3', '2/3', '1'], 1)) as unknown as Record<string, unknown>;
    expect(t.type).toBe('text'); expect(t.answers).toEqual(['2/3']);
  });
  it('글 보기 · 자리 이름 보기 · 섞인 보기 = 그대로', () => {
    for (const x of [q(['A', 'B'], 0), q(['ㄱ. 3', 'ㄴ. 5'], 1), q(['3', '없다'], 0)]) expect(numInput(x)).toBe(x);
  });
  it('체험판 성채 = 숫자 보기 소문항만 입력 꼴 · 나머지 방 = 같은 방', () => {
    const P = checkCastle(CASTLE1, { sheet: () => true }).pack!;
    let conv = 0;
    for (const r of P.rooms) {
      const L = roomPack(P, r), m = L.monsters[r.id]!, n = r.vers[0]!.filter((x) => numInput(x) !== x).length;
      conv += n;
      if (!r.vers.some((v) => v.some((x) => numInput(x) !== x))) expect(m.first).toBe(r.vers[0]);
      else { expect((m.first ?? []).filter((x) => x.type === 'number' || x.type === 'text').length).toBeGreaterThanOrEqual(n); expect(m.first?.length).toBe(r.vers[0]!.length); }
    }
    console.log('D conv', conv);
    expect(conv).toBeGreaterThan(0);
  });
});
