// 🏰 📜 12/2 선생님 「A + B」 성채 찍기 막기 — A 보기 자리만 섞기 · B 3번째 시도부터 보상 없음
import { describe, expect, it } from 'vitest';
import { mixChoices } from '../src/raid/raid';
import { castleLate, CASTLE_LATE_TXT } from '../src/school/castle';
import { grade } from '../src/engine/grade';
import type { Question } from '../src/model/types';

const ch = { type: 'choice', question: 'Q', choices: ['가', '나', '다', '라'], answerIndex: 2 } as Question;
const mu = { type: 'multi', question: 'Q', options: ['1', '2', '3', '4', '5'], answer: [1, 3] } as Question;
describe('🏰 A 보기 자리만 섞기', () => {
  it('보기 글 · 정답은 그대로 · 자리만 바뀜 · 채점 맞음', () => {
    let moved = 0;
    for (let k = 1; k < 30; k++) {
      const q = mixChoices(ch, `s|m1|0|mix${k}`) as Extract<Question, { type: 'choice' }>;
      expect(q.choices.slice().sort()).toEqual(['가', '나', '다', '라']);
      expect(q.choices[q.answerIndex]).toBe('다');
      expect(grade(q, q.answerIndex)).toBe(true);
      if (q.choices.join() !== '가,나,다,라') moved++;
    }
    expect(moved).toBeGreaterThan(20);
    const m = mixChoices(mu, 's|m1|0|mix1') as Extract<Question, { type: 'multi' }>;
    expect(m.answer.map((i) => m.options[i]).sort()).toEqual(['2', '4']);
  });
  it('같은 열쇠 = 같은 자리 (그리기 · 채점이 같은 순서)', () => { expect(mixChoices(ch, 'k|1')).toEqual(mixChoices(ch, 'k|1')); });
  it('자리 이름 붙은 보기(ㄱ. · ①) · 두 칸 고르기 = 섞지 않음', () => {
    const lab = { ...ch, choices: ['ㄱ. a', 'ㄴ. b', 'ㄷ. c'], answerIndex: 1 } as Question;
    expect(mixChoices(lab, 'x|1')).toBe(lab);
    const g = { ...mu, groups: [{ label: 'A', n: 2 }, { label: 'B', n: 3 }] } as Question;
    expect(mixChoices(g, 'x|1')).toBe(g);
  });
});
describe('🏰 B 3번째 시도부터 보상 없음', () => {
  it('앞선 시도 + 이번 판 시도 > 2 = 보상 없음', () => {
    expect(castleLate(0, 1)).toBe(false); expect(castleLate(0, 2)).toBe(false); expect(castleLate(0, 3)).toBe(true);
    expect(castleLate(1, 1)).toBe(false); expect(castleLate(2, 1)).toBe(true); expect(castleLate(4, 1)).toBe(true);
  });
  it('문구 = 머리 요청 그대로', () => { expect(CASTLE_LATE_TXT).toEqual({ tip: '다음은 보상 없이 처치예요 · 천천히 풀어 봐요', done: '이번엔 보상 없이 처치' }); });
});
import { guessStats } from '../src/school/castle';
describe('🏰 풀이 기록 반 합계', () => {
  it('제출 수 · 5초 미만 · 3번째 이후 처치 방', () => {
    const bon = { 1: { 'eval-1': { q01: { lg: [{ s: 2, g: 'A', o: 0 }, { s: 3, g: 'B', o: 0 }, { s: 20, g: 'C', o: 1 }] }, q02: { lg: [{ s: 30, g: '5', o: 1 }] } }, 'set-05': { m1: { tries: 2 } } }, 2: null };
    expect(guessStats(bon)).toEqual({ n: 4, fast: 2, late: 1, rooms: 2 });
    expect(guessStats(null)).toEqual({ n: 0, fast: 0, late: 0, rooms: 0 });
  });
});
