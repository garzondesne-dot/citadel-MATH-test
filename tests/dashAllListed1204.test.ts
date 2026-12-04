import { describe, expect, it } from 'vitest';
import { scope, view, ALL } from '../src/school/views';

// 🐞 12/4 서버 대시보드 「전체」 = 명단을 올린 반만 셈 (명단 없는 반의 이름표 15명이 인원 · 분모에 섞이지 않게)
describe('📊 「전체」 인원 = 명단 올린 반만', () => {
  const root: Record<string, any> = { roster: { '1-1': { 1: '가', 2: '나' }, '1-2': [null, '다', '라', '마'] } };
  const get = (p: string) => { let o: unknown = root; for (const k of p.split('/').filter(Boolean)) { if (o == null || typeof o !== 'object') return null; o = (o as Record<string, unknown>)[k]; } return o ?? null; };
  const S = { kind: 'server', get, now: () => Date.UTC(2026, 11, 4, 5), set: () => {}, on: () => () => {}, sub: () => () => {}, loaded: () => true } as never;
  it('명단 없는 반(1-3 … 1-8)은 빠지고 5명만', () => {
    const sc = scope(S, ALL);
    expect(sc.classes).toEqual(['1-1', '1-2']);
    expect(sc.studs.length).toBe(5);
    expect(view(S, ALL, 'cmp').kpis?.[0]?.big).toBe('5명');
  });
  it('반 하나를 고르면 그 반 그대로', () => { expect(scope(S, '1-7').classes).toEqual(['1-7']); });
});
