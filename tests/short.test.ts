// 채점표 「문제 짧게」 (#113 · #116): 묻는 부분만
import { expect, it } from 'vitest';
import { boss1 } from '../src/subjects/common-math2/gens/set06';
import { shortQ } from '../src/ui/q/short';

it('6차시 형성평가 6문항 → 짧게', () => {
  expect(boss1().map(shortQ)).toEqual(['(A ∪ B)ᶜ = Aᶜ ( ) Bᶜ', 'n(Aᶜ) = ?', 'n(A ∩ B)', 'A − B', '전체집합 U = {1, 2, 3, 4, 5}의 부분집합 중에서 집합 A = {1, 2, 4}와 서로소인 집합을 모두 고르시오.', 'n(Aᶜ ∩ Bᶜ)']);
});

it('화면 점검 #12: 묻는 부분이 다 같으면 겹치는 줄만 조건으로', async () => {
  const { shortQs } = await import('../src/ui/q/short');
  const mk = (question: string) => ({ type: 'choice', question, choices: ['a'], answer: 0 }) as never;
  expect(shortQs([mk('1. p : x > 3, q : x > 1 일 때 p 는 q 이기 위한 무슨 조건인가?'), mk('2. p : x > 2, q : x > 3 일 때 p 는 q 이기 위한 무슨 조건인가?'), mk('n(A) 의 값은?')]))
    .toEqual(['p : x > 3, q : x > 1', 'p : x > 2, q : x > 3', 'n(A)']);
});
