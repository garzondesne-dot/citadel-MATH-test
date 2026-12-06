import { describe, it, expect } from 'vitest';
import { sayOf, talkOf } from '../src/ui/tv/cards';
describe('12/6 화면 점검 #3 학생 개념 글에 교사 말 조각 없음', () => {
  const s = '(먼저 말로: 급식 · 복습) (A ∪ B)ᶜ = Aᶜ ∩ Bᶜ · 바뀐다!';
  it('교사 조각을 뺌', () => expect(sayOf(s)).toBe('(A ∪ B)ᶜ = Aᶜ ∩ Bᶜ · 바뀐다!'));
  it('talkOf 는 그대로', () => expect(talkOf(s)).toBe('급식 · 복습'));
  it('조각 없으면 그대로 · 수식 괄호는 남김', () => expect(sayOf('(A ∩ B) 를 본다')).toBe('(A ∩ B) 를 본다'));
});
