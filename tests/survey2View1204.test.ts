// 📜 12/4 선생님 「응 보이게 해 줘」: 대시보드 「설문」 = 1차(11월) · 2차(12월 마무리) 고르기 · 2차 = 문항별 · 반별 응답 수 / 인원 · 서술
import { describe, expect, it } from 'vitest';
import { memoryStore } from '../src/store/device';
import type { Store } from '../src/model/types';
import { loadCache } from '../src/school/survey';
import { view } from '../src/school/views';
import { setLeft } from '../src/school/school';

describe('📝 대시보드 설문 1차 · 2차', () => {
  it('2차 = 12월 응답만 · 응답 표시는 자퇴 빼고 · 1차 = 11월 응답만', async () => {
    const S: Store = { ...memoryStore(), kind: 'memory' };
    S.set('school/roster/1-2', { 1: '가', 2: '나', 5: '마' });
    S.set('roster/1-2', { 1: '가', 2: '나', 5: '마' });
    S.set('surveyA/1-2/a', { no: 100, v: 4, r: Array(19).fill(5), pick: [0, 1, 0], cmp: 0, say: '재밌어요', want: '', m: [0, 10] });
    S.set('surveyA/1-2/b', { no: 6, r: Array.from({ length: 7 }, () => [2, 4]), pick: [0], cmp: 0, say: '', want: '' });
    S.set('xp/1-2/1/log/survey12', { xp: 5 }); S.set('xp/1-2/5/log/survey12', { xp: 5 });
    setLeft(S, '1-2', 5, true);
    await loadCache(S, ['1-2']);
    const v2 = view(S, '1-2', 'survey', false, '2'), v1 = view(S, '1-2', 'survey', false, '1');
    expect(v2.pick?.cur).toBe('2'); expect(v1.pick?.cur).toBe('1');
    expect(v2.kpis?.[0]?.big).toBe('1');
    const row = v2.list?.find((x) => x.rk === '반'); expect(row?.sub).toContain('응답 표시 1 / 2명'); // 자퇴 5번 빠짐
    expect(v2.table?.rows.length).toBe(19);
    expect(v2.list?.some((x) => x.rk === '23' && x.nm === '재밌어요')).toBe(true);
    expect(v1.kpis?.[0]?.big).toBe('1'); expect(v1.table?.rows.length).toBe(7);
  });
});
