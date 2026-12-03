// 🐞 12/4 🌀 차원문 수업 「끝」 = 방 밖(캠프)에서 그날 ⚡ 을 낸 명단 학생도 반 기록 (12/3 1-2 = 10/19 만 써졌음)
import { describe, expect, it } from 'vitest';
import { memoryStore } from '../src/store/device';
import type { Room, Store } from '../src/model/types';
import { PROFILES } from '../src/model/profiles';
import { PACKS, packOf } from '../src/engine/packs';
import { heartbeat, openRoom, roomPath } from '../src/raid/actions';
import { classRecords } from '../src/school/records';
import { isGatePack, kstDay } from '../src/school/gate';

const T0 = Date.UTC(2026, 11, 3, 0, 0); // 12/3 09:00 KST
const mk = (): Store => ({ ...memoryStore(), kind: 'memory' as const, now: () => T0 + 40 * 60e3 }) as Store;
const gatePack = () => PACKS.find((p) => isGatePack(p))!;
function setup(L: ReturnType<typeof gatePack>) {
  const S = mk(), code = 'G1';
  S.set('roster/1-2', { 1: '일', 2: '이', 3: '삼', 4: '사', 5: '오' });
  openRoom(S, L, code, PROFILES.class); S.set(`${roomPath(code)}/meta/cls`, '1-2'); S.set(`${roomPath(code)}/meta/t0`, T0);
  heartbeat(S, code, 's1_2_1', 1, '일'); // 방 안 = 1번
  const day = kstDay(T0);
  S.set(`bonus/1-2/2/gate/d/${day}`, 3); // 방 밖 · 그날 ⚡
  S.set(`bonus/1-2/3/gate/d/${day}`, 1);
  S.set('bonus/1-2/4/gate/d/20261202', 5); // 다른 날 ⚡ = 안 씀
  return { S, R: S.get<Room>(roomPath(code))!, code };
}
describe('🌀 차원문 수업 기록', () => {
  it('방 안 학생 + 그날 ⚡ 낸 방 밖 학생 = 기록 · 다른 날 · ⚡ 없는 학생 = 없음', async () => {
    const L = gatePack(); expect(L).toBeTruthy();
    const { S, R, code } = setup(L);
    const n = await classRecords(S, L, R, code);
    expect(n).toBe(3);
    for (const k of [1, 2, 3]) expect(S.get(`records/1-2/${k}/${L.id}`)).toMatchObject({ code: 'G1' });
    expect(S.get(`records/1-2/4/${L.id}`)).toBeNull();
    expect(S.get(`records/1-2/5/${L.id}`)).toBeNull();
  });
  it('차원문이 아닌 차시 = 방 밖 ⚡ 이 있어도 그대로(방 학생만)', async () => {
    const L = packOf('set-06')!; expect(isGatePack(L)).toBe(false);
    const { S, R, code } = setup(L);
    expect(await classRecords(S, L, R, code)).toBe(1);
    expect(S.get(`records/1-2/2/${L.id}`)).toBeNull();
  });
});
