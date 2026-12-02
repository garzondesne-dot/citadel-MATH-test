// 📄 12/2 모의전 「나의 약점 보고서」 (DECISIONS 3762c4d): 연결표 빈칸 0 · 기록 줄 · 꼭 볼 3가지 순서 · 말투
import { describe, expect, it } from 'vitest';
import { PACKS } from '../src/engine/packs';
import { bankOf, drawMock, type MockQ } from '../src/school/mockExam';
import { linkOf, reportOf } from '../src/school/mockReport';
import type { CastlePack } from '../src/school/castle';

const bank = bankOf(PACKS, 99);
describe('연결표 (문항 → 차시 · 개념 · 성채)', () => {
  it('은행 모든 칸 = 차시 · 개념 이름 빈칸 0', () => {
    expect(bank.length).toBeGreaterThan(50);
    const blank = bank.filter((s) => { const l = linkOf(PACKS, [], s); return !l.lid || !l.no || !l.concept.trim() || !l.cid; });
    expect(blank.map((s) => `${s.lid}/${s.mid}/${s.k}`)).toEqual([]);
  });
  it('형성평가 칸 = boss.tags 의 개념 · 몬스터 칸 = 앞 개념 단계', () => {
    const b = bank.find((s) => s.lid === 'set-03' && s.kind === 'boss')!, tags = (PACKS.find((L) => L.id === 'set-03')!.boss as { tags: string[] }).tags; expect(linkOf(PACKS, [], b).cid).toBe(tags[b.k]);
    const m = bank.find((s) => s.lid === 'set-04' && s.kind !== 'boss')!; expect(linkOf(PACKS, [], m).concept).not.toMatch(/^개념 \d/);
  });
  it('성채 방 = 같은 차시 번호 방 (보스 방 뺌)', () => {
    const P = { kind: 'castle', id: 'eval-9', floor: 1, title: 't', unit: 'u', bossPct: 60, rooms: [{ id: 'q1', no: 4, title: '방4', sprite: '', vers: [] }, { id: 'q2', no: 5, title: '방5', sprite: '', vers: [] }, { id: 'qb', no: 4, title: '보스', sprite: '', boss: true, vers: [] }] } as unknown as CastlePack;
    const s = bank.find((x) => x.lid === 'set-04')!; expect(linkOf(PACKS, [P], s).rooms.map((r) => r.room.id)).toEqual(['q1']);
  });
});

describe('보고서', () => {
  const pick = (lid: string, kind: 'mon' | 'boss') => bank.find((s) => s.lid === lid && (kind === 'boss' ? s.kind === 'boss' : s.kind !== 'boss'))!;
  const q = (s: ReturnType<typeof pick>): MockQ => ({ slot: s, q: drawMock(PACKS, [s], () => 0, 1)[0]!.q, ver: 1 });
  const a = pick('set-03', 'mon'), b = pick('set-05', 'mon'), c = pick('set-08', 'boss');
  it('수업에서 고쳐 맞힌 개념 = 꼭 볼 1번 · 기록 없는 개념 다음 · 맞힌 문항 = 카드 없음', () => {
    const recs = { 'set-05': { at: Date.UTC(2026, 10, 10), mons: { [b.mid]: 'f' } } };
    const r = reportOf(PACKS, [], [q(a), q(b), q(c)], [false, false, true], { recs, bon: {} });
    expect(r.cards.map((x) => x.i)).toEqual([0, 1]);
    expect(r.top[0]!.no).toBe(5); expect(r.top[0]!.why).toMatch(/전에도/); expect(r.top[1]!.no).toBe(3);
    const cb = r.cards.find((x) => x.i === 1)!; expect(cb.tripped).toBe(true); expect(cb.lines[0]!.text).toMatch(/11\/10.*다시 고쳐 맞혔어요/); expect(cb.say).toMatch(/다시 일어났어요/);
    const ca = r.cards.find((x) => x.i === 0)!; expect(ca.none).toBe(true); expect(ca.say).toMatch(/기록이 없어요 → 🎯 허수아비/);
  });
  it('수업 때 맞힌 문항 = 「수업 때는 맞혔는데」 · 허수아비 연습 수 · 오답노트 복습 완료', () => {
    const recs = { 'set-05': { at: 1, mons: { [b.mid]: 'o' } } };
    const bon = { 'set-05': { [b.mid]: { tries: 2, clear: true } } };
    const r = reportOf(PACKS, [], [q(b)], [false], { recs, bon });
    const t = r.cards[0]!.lines.map((l) => l.text).join(' | ');
    expect(t).toMatch(/한 번에 맞혔어요/); expect(t).toMatch(/허수아비로 이 차시 연습 2번/); expect(r.cards[0]!.say).toMatch(/수업 때는 맞혔는데/);
  });
  it('형성평가 문항 = bossM 그 자리 글자', () => {
    const recs = { 'set-08': { at: 1, mons: {}, bossM: 'oxxx'.slice(0, 4) } };
    const s = bank.find((x) => x.lid === 'set-08' && x.kind === 'boss' && x.k === 1)!;
    const r = reportOf(PACKS, [], [q(s)], [false], { recs, bon: {} });
    expect(r.cards[0]!.lines[0]!.text).toMatch(/형성평가 이 문항에서 넘어졌어요/);
  });
  it('다른 학생 · 순위 낱말 없음', () => {
    const r = reportOf(PACKS, [], [q(a), q(b)], [false, false], { recs: {}, bon: {} });
    expect(JSON.stringify(r)).not.toMatch(/순위|등|평균|친구보다/);
  });
});
