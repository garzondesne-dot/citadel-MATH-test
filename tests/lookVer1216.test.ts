// 📜 모습 판 (CLAUDE.md 「🗂 옛 판 보존과 선택 = 바꾸지 말고 더한다」 2026-12-16 · 선생님 「세밀화 전 판 · 억지로라도 고를 수 있게」)
//   판 표 · 용사 짝 · 동작 대신 · 기본 = 지금 · 수치 · 각성 · 오라 같음 · 화면 키 · 발 자리
import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import DATA from '../src/model/hero-data.json';
import BBOX from '../src/ui/sprite-bbox.json';
import { attrOf, awkFx, awkId, awkLookId, awkTitle, AWAKEN_T, baseOf, famOfHero, heroOf, isAwkId, ladder, lookId } from '../src/model/hero';
import { LOOK_VERS, NOW, verHeroes, panClean, panOf, POSE_SUB, verById, verLookId, verOfLook } from '../src/model/looks';
import { ANIM, animOf, HERO, heroGeo, heroHead, heroNudge, layoutOf, type HPose } from '../src/ui/manifest';
import { lookOfStats, statsOf } from '../src/board/atb/heroes';

const PRE = verById('pre1')!;
const IDS = DATA.heroes.map((h) => h.id);
/** webp 그림 크기 (VP8L · VP8X 머리만 읽음) */
function webpSize(f: string): [number, number] {
  const b = readFileSync(f), kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}
describe('📜 모습 판 표', () => {
  it('첫 줄 = 지금(기본) · 판마다 이름 · 만든 날 · 까닭 · id · 모습 id 범위 겹치지 않음', () => {
    expect(LOOK_VERS[0]!.id).toBe(NOW); expect(LOOK_VERS[0]!.off).toBe(0);
    const offs = LOOK_VERS.filter((v) => v.off > 0).map((v) => v.off);
    expect(new Set(offs).size).toBe(offs.length);
    for (const o of offs) expect(o % 100 === 0 && o >= 200).toBe(true); // 100 + 용사 = 각성 모습 · 16 = 각성 로안
    for (const v of LOOK_VERS.slice(1)) { expect(v.name).toBeTruthy(); expect(v.made).toMatch(/^\d{4}-\d{2}-\d{2}$/); expect(v.why.length).toBeGreaterThan(5); }
    expect(PRE.name).toBe('세밀화 전 판'); expect(PRE.made).toBe('2026-11-03');
    expect(PRE.why).toBe('옛 엔진 도트 그림 · 이게 더 좋았다는 학생이 있어 다시 고를 수 있게');
  });
  it('세밀화 전 판 = 지금 용사 33명 모두 짝 · 파일 있음 · 80 × 64 칸 4열 × 12줄 · 칸 상자 있음 · 지금 그림과 다른 파일', () => {
    expect(Object.keys(PRE.sheets).map(Number).sort((a, b) => a - b)).toEqual([...IDS].sort((a, b) => a - b));
    for (const id of IDS) {
      const f = PRE.sheets[id]!, path = `public/art/heroes/${f}`;
      expect(existsSync(path), f).toBe(true);
      expect(webpSize(path), f).toEqual([HERO.w * HERO.cols, HERO.h * HERO.rows]);
      expect((BBOX.heroes as Record<string, unknown>)[f], f).toBeTruthy();
      expect(f).not.toBe(DATA.heroes.find((h) => h.id === id)!.sprite);
      // 같은 용사 (파일 이름 열쇠 = 지금 시트 열쇠)
      expect(f.replace(/-v\d+c?\.webp$/, '')).toBe(String(DATA.heroes.find((h) => h.id === id)!.sprite).replace(/-v\d+[a-z]?\.webp$/, ''));
    }
  });
  it('기본 = 지금 판 (고른 것 없음 · 모르는 판 · 그림 없는 용사 = 원래 번호)', () => {
    for (const id of IDS) { expect(lookId({ hero: id })).toBe(id); expect(verLookId(id, NOW)).toBe(id); expect(verLookId(id, 'zzz')).toBe(id); expect(panOf(undefined, id)).toBe(NOW); }
    expect(panClean({ 0: 'pre1', 1: 'zzz', 99: 'pre1', 2: 3 })).toEqual({ 0: 'pre1' });
    expect(lookId({ hero: 3, pan: { 3: 'pre1' } })).toBe(203);
    expect(heroOf(203).sprite).toBe(PRE.sheets[3]);
    expect(verOfLook(203)).toEqual({ ver: PRE, hero: 3 }); expect(verOfLook(103)).toBeNull(); expect(verOfLook(3)).toBeNull();
  });
});
describe('📜 동작 대신 (「억지로라도」)', () => {
  it('ANIM 모든 동작 = 대신 표에 있음 · 대신한 동작도 ANIM 줄 · 판 모습마다 모든 동작이 줄 · 칸 수 1 이상', () => {
    const poses = Object.keys(ANIM) as HPose[];
    expect(Object.keys(POSE_SUB).sort()).toEqual([...poses].sort());
    for (const p of poses) expect(ANIM[POSE_SUB[p]]).toBeTruthy();
    for (const id of IDS) for (const p of poses) {
      const a = animOf(verLookId(id, 'pre1'), p), L = layoutOf(verLookId(id, 'pre1'));
      expect(a, `${id} ${p}`).toBeTruthy(); expect(a[0]).toBeLessThan(L.rows); expect(a[1]).toBeGreaterThanOrEqual(1); expect(a[1]).toBeLessThanOrEqual(L.cols);
    }
  });
});
describe('📜 겉모습만 = 수치 · 판정 · 보상 · 각성 · 오라 같음', () => {
  it('원래 용사 · 속성 · 사다리 · 이름 · 게시판 전투 수치 같음', () => {
    for (const id of IDS) {
      const v = verLookId(id, 'pre1');
      expect(baseOf(v)).toBe(id); expect(attrOf(v)).toBe(attrOf(id)); expect(famOfHero(v).id).toBe(famOfHero(id).id); expect(ladder(v)).toEqual(ladder(id));
      expect(heroOf(v).name).toBe(heroOf(id).name); expect(heroOf(v).attr).toBe(heroOf(id).attr); expect(heroOf(v).price).toBe(heroOf(id).price);
      expect(isAwkId(v)).toBe(false); expect(awkFx(v)).toBe(false);
      const a = statsOf({ hero: id, lv: 7, enh: 10, tier: 3 }), b = statsOf({ hero: id, lv: 7, enh: 10, tier: 3, v: 'pre1' });
      const { v: _v, ...b0 } = b; void _v; expect(b0).toEqual(a);
      expect(lookOfStats(b)).toBe(v); expect(lookOfStats(a)).toBe(id);
    }
  });
  it('각성 중 = 각성 그림 (판을 골라도)', () => {
    const h = Number(Object.keys(AWAKEN_T).find((k) => Number(k) > 0 && AWAKEN_T[Number(k)]?.[1] !== 'craft'));
    const full = { hero: h, enh: 10, fx: famOfHero(h).ids[3] as string, title: awkTitle(h) as string };
    expect(lookId({ ...full, pan: { [h]: 'pre1' } })).toBe(awkId(h));
    expect(lookId({ ...full, title: 'x', pan: { [h]: 'pre1' } })).toBe(200 + h);
    expect(lookOfStats({ hero: h, awk: true, v: 'pre1' })).toBe(awkId(h));
  });
});
describe('📜 화면 키 · 발 자리 = 지금 용사와 같음', () => {
  it('서기 키 59 · 발 = 칸 아래 (지금 세밀 시트와 같은 줄)', () => {
    for (const id of [0, 1, 6, 7, 25, 33]) {
      const now = heroGeo(id), g = heroGeo(verLookId(id, 'pre1')), nd = heroNudge(verLookId(id, 'pre1'), 0);
      const box = (BBOX.heroes as unknown as Record<string, Record<string, number[]>>)[PRE.sheets[id]!]!['0']!;
      expect(((box[3]! - box[1]!) / g.k)).toBeCloseTo(59, 0); // 지금 = 118 / 2
      const feet = g.dy + box[3]! / g.k + nd.dy, feetNow = now.dy + (now.ch - now.base) / now.k;
      expect(feet).toBeCloseTo(HERO.h, 5); expect(feetNow).toBeCloseTo(HERO.h, 5);
      const mid = g.dx + ((box[0]! + box[2]!) / 2) / g.k + nd.dx; expect(mid).toBeCloseTo(HERO.w / 2, 5); // 보이는 가운데 = 칸 가운데
      const hd = heroHead(verLookId(id, 'pre1')); expect(hd[1]).toBeGreaterThan(30); expect(hd[1]).toBeLessThan(59);
    }
  });
});

// 📜 12/16 선생님: 세밀화 전 판 각성 로안 = 옛 금발 검사 (hero-blond-v2-2c · 새 이름으로 더함)
describe('세밀화 전 판 · 각성 로안 옛 금발', () => {
  it('판 고른 각성 로안 = 250 · 금발 v2-2c · 각성 · 로안 수치', () => {
    const id = awkLookId(0, { 0: 'pre1' });
    expect(id).toBe(250);
    expect(heroOf(id).sprite).toBe('hero-blond-v2-2c.webp');
    expect(existsSync('public/art/heroes/hero-blond-v2-2c.webp')).toBe(true);
    expect(isAwkId(id)).toBe(true);
    expect(baseOf(id)).toBe(0);
    expect(attrOf(id)).toBe(attrOf(16));
    expect(heroOf(id).name).toBe(heroOf(16).name);
  });
  it('판 안 고름 = 지금 각성(16) · 다른 용사 = 지금 각성', () => {
    expect(awkLookId(0, null)).toBe(16);
    expect(awkLookId(1, { 1: 'pre1' })).toBe(awkLookId(1, null));
  });
  it('보이는 모습 · 게시판 판', () => {
    expect(lookId({ hero: 0, had: true, pan: { 0: 'pre1' } })).toBe(isAwkId(lookId({ hero: 0, had: true })) ? 250 : 200);
    expect(lookOfStats({ hero: 0, awk: true, v: 'pre1' } as never)).toBe(250);
    expect(lookOfStats({ hero: 0, awk: true } as never)).toBe(16);
  });
  it('오라 = 판과 상관없이 같음 (각성 로안 옛 금발 = 지금 각성 로안 오라)', async () => {
    const { aura10Of, auraName } = await import('../src/ui/fx/aura');
    expect(aura10Of(250)).toEqual(aura10Of(16));
    expect(auraName(10, 250)).toBe(auraName(10, 16));
    for (const h of verHeroes('pre1')) expect(aura10Of(200 + h)).toEqual(aura10Of(h));
  });
});
