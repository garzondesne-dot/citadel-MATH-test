import { describe, it, expect } from 'vitest';
import { gameBlock } from '../src/rest/run';
describe('12/6 화면 점검 #15 OX 문제 없는 차시 = 단추 막음', () => {
  it('3 · 7차시 OX 있음(7 = 앞 차시 6)', () => expect(gameBlock('quiz', 3) + gameBlock('quiz', 7)).toBe(''));
  it('12차시(체험판) OX 없음 → 까닭', () => expect(gameBlock('quiz', 12)).toContain('OX'));
  it('다른 놀이는 막지 않음', () => expect(gameBlock('bal', 7)).toBe(''));
});
