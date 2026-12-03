// 🐞 12/3 「어느 순간부터 몬스터가 일반 공격만」: 올린 차시 팩(11차시~ · 팩 올리기 기본값 멈춤) · 성채 방 = 공격을 고르지 않은 팩
//   → 📜 #43 「그림에 어울리게」: 같은 그림의 코드 차시 공격 · 없으면 맞는 그림 종류로 · 코드 차시(2~10)는 그대로
import { describe, expect, it } from 'vitest';
import { PACKS } from '../src/engine/packs';
import { attackOf, autoPack, bossAttacks, picAttack, PIC_ATK } from '../src/raid/attacks';
import { mhitOf } from '../src/ui/manifest';
import type { LessonPack } from '../src/model/types';

const up = (no: number, mons: Record<string, string>, boss?: string) => ({ id: `ex-${no}`, no, title: 't', steps: [...Object.keys(mons).map((id) => ({ kind: 'monster', id, title: id })), ...(boss ? [{ kind: 'boss', id: 'boss', title: 'b' }] : [])], monsters: Object.fromEntries(Object.entries(mons).map(([id, sprite]) => [id, { title: id, sprite, attack: 'pause' }])), ...(boss ? { boss: { title: 'b', sprite: boss, items: 3 } } : {}) }) as unknown as LessonPack;

describe('🐞 공격을 고르지 않은 팩 = 그림에 맞는 공격', () => {
  it('코드 차시 2~10 = 고른 공격 그대로 (자동 아님)', () => {
    for (const L of PACKS) expect(autoPack(L)).toBe(false);
    const L = PACKS.find((x) => x.id === 'set-06')!, st = L.steps.find((s) => s.kind === 'monster')!;
    expect(attackOf(L, st, 0, mhitOf).id).toBe(L.monsters[st.id]!.attack);
  });
  it('운영 11차시 팩 꼴(멈춤 4 · 보스 공격 없음) = 몬스터마다 그림 공격 · 멈춤만 나오지 않음', () => {
    const L = up(11, { m1: 'garden4:0', m2: 'garden2:0', m3: 'garden3:0', m4: 'garden1:0' }, 'gardenboss0:0');
    expect(autoPack(L)).toBe(true);
    const ids = L.steps.filter((s) => s.kind === 'monster').map((s) => attackOf(L, s, 0, mhitOf).id);
    expect(new Set(ids).size).toBeGreaterThan(1); expect(ids.every((x) => x !== 'pause')).toBe(true);
    // 던전 특수(저울 · 반사) = 그 차시 것 · 11차시 몬스터 · 보스에 빌려 오지 않음 · 보스 = 공격 둘을 돌아가며
    const b = bossAttacks(L, mhitOf); expect(b.length).toBe(2); expect(b.includes('scale') || b.includes('mirror') || ids.includes('scale')).toBe(false);
  });
  it('같은 그림 코드 몬스터가 있으면 그 공격 · 없으면 맞는 그림 종류 표', () => {
    const coded = PACKS.flatMap((P) => Object.values(P.monsters)).find((m) => m.attack && m.attack !== 'pause' && m.sprite)!;
    expect(picAttack(`${coded.sprite!.replace(/@.*$/, '')}@h90`, mhitOf)).toBe(coded.attack);
    expect(picAttack('zz-none:0', () => 'beam')).toBe(PIC_ATK.beam);
    expect(picAttack(undefined)).toBe('pause');
    for (const v of Object.values(PIC_ATK)) expect(attackOf(up(20, { m: 'x:0' }), { kind: 'monster', id: 'm', title: '' } as never, 0, () => Object.keys(PIC_ATK).find((k) => PIC_ATK[k] === v)!).id).toBe(v);
  });
  it('성채 방(몬스터 하나 · 멈춤) = 자동 · 고른 공격이 하나라도 있으면 그 팩은 그대로', () => {
    expect(autoPack(up(30, { q01: 'extra1:0' }))).toBe(true);
    const L = up(12, { m1: 'garden0:0', m2: 'garden4:0' }); (L.monsters.m2 as { attack: string }).attack = 'ice';
    expect(autoPack(L)).toBe(false); expect(attackOf(L, L.steps[0]!, 0, mhitOf).id).toBe('pause');
  });
});
