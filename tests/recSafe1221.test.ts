// 🐞 12/21 「대시보드 수업 기록 누락」 고침 시험 — 메모리 저장소만 (실제 서버 안 씀) · 시험 계정 = 시험n
import { describe, expect, it } from 'vitest';
import { memoryStore } from '../src/store/device';
import type { Room, Store } from '../src/model/types';
import { PROFILES } from '../src/model/profiles';
import { packOf, PACKS } from '../src/engine/packs';
import { endClass, heartbeat, nextStep, openRoom, roomPath } from '../src/raid/actions';
import { fillRecords, needFill, RECFILL_SINCE } from '../src/school/recFill';
import { openLesson } from '../src/school/openLesson';
import { RECQ } from '../src/school/recQueue';

type TS = Store & { tick: (ms: number) => void };
/** 서버처럼 「한 박자 늦게」 읽는 fetch (기다리는 사이 다른 쓰기가 끼어들 수 있음) */
const mk = (now: number, lag = true): TS => {
  let t = now; const M = memoryStore();
  const S = { ...M, kind: 'memory', now: () => t, tick: (ms: number) => { t += ms; } } as never as TS;
  if (lag) (S as { fetch?: unknown }).fetch = async <T,>(p: string) => { await new Promise((r) => setTimeout(r, 5)); return M.get<T>(p); };
  return S;
};
function room(S: Store, code: string, cls = '1-2', closed = true) {
  const L = packOf('set-06')!; openRoom(S, L, code, PROFILES.class); S.set(`${roomPath(code)}/meta/cls`, cls); S.set(`${roomPath(code)}/meta/t0`, S.now());
  heartbeat(S, code, 's1_2_3', 3, '시험3'); heartbeat(S, code, 's1_2_4', 4, '시험4');
  for (let i = 0; i < 3; i++) nextStep(S, L, code);
  if (closed) S.set(`${roomPath(code)}/state/closed`, true); // TV 가 닫음 = recAt 없음
  S.set('school/last/' + cls, { lesson: L.id, no: L.no, at: S.now(), done: false, code });
  S.set('school/live', { code, cls, lesson: L.id });
  return L;
}

describe('A 🧩 열기 경주 · 앞 방 채우기', () => {
  it('닫은 바로 뒤 다음 수업을 열어도(채우기가 서버를 기다리는 사이 덮음) 앞 방 반 기록을 씀', async () => {
    const S = mk(RECFILL_SINCE + 1000); const L = room(S, 'P1');
    const p = fillRecords(S, PACKS); // TeacherApp.open() 과 같은 순서: 채우기(기다림) → 바로 열기
    const next = openLesson(S, '1-2', packOf('set-08')!);
    expect(S.get<{ code: string }>('school/last/1-2')?.code).toBe(next);
    expect(S.get(`${RECQ}/P1`)).toBeTruthy(); // 덮기 전에 줄에 들어감
    await p;
    expect(S.get(`records/1-2/3/${L.id}`)).toBeTruthy(); expect(S.get(`records/1-2/4/${L.id}`)).toBeTruthy();
    expect(S.get(`${roomPath('P1')}/state/recAt`)).toBeTruthy();
  });
  it('⏰ 시간표 자동 열기 = 같은 openLesson → 앞 방이 줄에 들어가 다음 채우기에서 씀', async () => {
    const S = mk(RECFILL_SINCE + 1000); const L = room(S, 'P2');
    openLesson(S, '1-2', packOf('set-08')!); // 채우기 없이 덮음 (자동 열기)
    expect(await fillRecords(S, PACKS)).toBe(1);
    expect(S.get(`records/1-2/3/${L.id}`)).toBeTruthy();
  });
  it('📺 TV(교사 로그인 아님)가 닫음 = recNeed 표시 · 교사 기기가 채우면 지움', async () => {
    const S = mk(RECFILL_SINCE + 1000); const L = room(S, 'P3', '1-2', false);
    const tv = { ...S, kind: 'server', isAdmin: () => false, set: (p: string, v: unknown) => { if (!p.startsWith('records/')) S.set(p, v); } } as never as Store; // TV = 학생 기록 못 씀
    endClass(tv, L, 'P3');
    const R = S.get<Room>(roomPath('P3'))!;
    expect((R.state as { recNeed?: boolean }).recNeed).toBe(true); expect(needFill(R)).toBe(true);
    expect(await fillRecords(S, PACKS)).toBe(1);
    expect((S.get<Room>(roomPath('P3'))!.state as { recNeed?: boolean }).recNeed).toBeFalsy();
  });
});

import { answerOf, itemsFor, plainRecord } from '../src/raid/raid';
import { recPath, subSig, summarizeRoom } from '../src/school/records';
const firstMon = (L: ReturnType<typeof packOf>) => L!.steps.find((s) => s.kind === 'monster' && L!.monsters[s.id] && !s.later)!.id;
describe('B 🔏 recAt = 서버가 받은 뒤 · 늦은 답 = 다시 셈', () => {
  it('서버가 안 받음(trySet false) = recAt 없음 → 다음 채우기가 다시 · 받으면 recAt · recSig', async () => {
    const S = mk(RECFILL_SINCE + 1000, false); const L = room(S, 'Q1');
    let ok = false; (S as { trySet?: unknown }).trySet = async (p: string, v: unknown) => { if (ok) S.set(p, v); return ok; };
    expect(await summarizeRoom(S, L, 'Q1')).toBe(-1);
    expect(S.get(`${roomPath('Q1')}/state/recAt`)).toBeNull(); expect(needFill(S.get<Room>(roomPath('Q1')))).toBe(true);
    ok = true; expect(await fillRecords(S, PACKS)).toBe(1);
    expect(S.get(`${roomPath('Q1')}/state/recAt`)).toBeTruthy(); expect(S.get(`${roomPath('Q1')}/state/recSig`)).toBe(subSig(S.get<Room>(roomPath('Q1'))));
  });
  it('수업을 닫은 뒤 올라온 답 → 다시 셈 (기록에 들어감) · 같은 방 다시 써도 두 번 안 셈', async () => {
    const S = mk(RECFILL_SINCE + 1000, false); const L = room(S, 'Q2', '1-2', false);
    endClass(S, L, 'Q2'); await new Promise((r) => setTimeout(r, 10));
    const p3 = recPath('1-2', 3, L.id), mid = firstMon(L);
    const before = S.get<{ mons: Record<string, string> }>(p3)!;
    expect(['-', 'n', 's']).toContain(before.mons[mid]);
    expect(await fillRecords(S, PACKS)).toBe(0); // 바뀐 것 없음
    // 폰 보관함에서 늦게 올라온 답 (닫힌 방)
    const R = S.get<Room>(roomPath('Q2'))!, rec = plainRecord(L, R, mid, 's1_2_3');
    const items = itemsFor(L, R, mid, 's1_2_3', rec.nextAttempt);
    S.set(`${roomPath('Q2')}/subs/${mid}/s1_2_3/${rec.nextAttempt}`, items.map((q) => answerOf(q)));
    expect(needFill(S.get<Room>(roomPath('Q2')))).toBe(true);
    expect(await fillRecords(S, PACKS)).toBe(1);
    const after = S.get<Record<string, unknown> & { mons: Record<string, string> }>(p3)!;
    expect(after.mons[mid]).toBe('o');
    expect(await fillRecords(S, PACKS)).toBe(0);
    // 같은 방을 한 번 더 써도 같은 값 (at 빼고) = 두 번 안 셈
    S.set(`${roomPath('Q2')}/state/recNeed`, true); expect(await fillRecords(S, PACKS)).toBe(1);
    const again = S.get<Record<string, unknown>>(p3)!; delete again.at; const a2 = { ...after }; delete a2.at;
    expect(again).toEqual(a2);
  });
  it('쓰는 키 = 읽는 키 (recPath 하나)', () => {
    expect(recPath('1-2', 3, 'set-06')).toBe('records/1-2/3/set-06');
    expect(recPath('1.2', 3, 'set-06')).toBe('records/1_2/3/set-06');
  });
});

import { makeOutbox, queued, type OutItem, type OutStorage } from '../src/store/outbox';
import { makeRunner, type Remote } from '../src/store/outboxRun';
import { recCatchUp, notePlayed } from '../src/school/recCatch';
const memSt = (): OutStorage & { raw: OutItem[] } => { const o = { raw: [] as OutItem[], load: () => o.raw.map((x) => ({ ...x })), save: (l: OutItem[]) => { o.raw = l.map((x) => ({ ...x })); } }; return o; };
/** 가짜 서버: online = false 면 쓰기가 끝나지 않음(Firebase 끊김과 같음) · 읽기는 시간 넘김 · deny = 규칙이 막는 경로 */
function fakeServer() {
  const tree: Record<string, unknown> = {}, writes: string[] = [];
  const f = { tree, writes, online: true, deny: [] as string[] };
  const blocked = (p: string) => f.deny.some((d) => p.startsWith(d));
  const never = <T,>() => new Promise<T>(() => {});
  const remote: Remote = {
    set: (p, v) => { if (!f.online) return never(); if (blocked(p)) return Promise.reject({ code: 'PERMISSION_DENIED' }); writes.push(p); if (v == null) delete tree[p]; else tree[p] = JSON.parse(JSON.stringify(v)); return Promise.resolve(); },
    get: (p) => (!f.online ? never() : blocked(p) ? Promise.reject({ code: 'PERMISSION_DENIED' }) : Promise.resolve(tree[p] ?? null)),
    inc: (p, n, mark) => { if (!f.online) return never(); writes.push(p); tree[p] = (Number(tree[p]) || 0) + n; tree[mark] = true; return Promise.resolve(); },
    tx: (p, fn) => { if (!f.online) return never(); writes.push(p); tree[p] = fn(tree[p] ?? null); return Promise.resolve(true); },
  };
  return { f, remote };
}
describe('C 📮 수업 답 · 기록 = 보관함 (끊김 · 새로 고침)', () => {
  it('수업 답 칸 = 보관함에 넣음 (subs · chain · bossTry · bossSub) · 그 밖 방 칸 = 안 넣음', () => {
    for (const p of ['rooms/123/subs/m1/s1_2_3/0', 'rooms/123/chain/m1/s1_2_3/4', 'rooms/123/bossTry/s1_2_3/0/1', 'rooms/123/bossSub/s1_2_3/0']) expect(queued(p)).toBe(true);
    for (const p of ['rooms/123/subs', 'rooms/123/players/s1_2_3/seen', 'rooms/123/state', 'rooms/123/hits/s1_2_3/x']) expect(queued(p)).toBe(false);
  });
  it('끊김 → 새로 고침(보관함 남음) → 다시 이어짐 → 기록 · 답이 꼭 한 번만 올라감', async () => {
    const st = memSt(), { f, remote } = fakeServer();
    f.online = false;
    const box1 = makeOutbox(st), run1 = makeRunner(box1, remote, { who: () => 'u1', ready: () => f.online, getMs: 20 });
    const rec = { at: 1, code: 'X1', no: 6, mons: { m1: 'o' }, miss: [], perfects: 1, right: 3, total: 3 };
    void run1.sendQ(box1.put('records/1-2/3/set-06', rec, null, 'u1', 1), 'records/1-2/3/set-06', rec);
    void run1.sendQ(box1.put('rooms/X1/subs/m1/s1_2_3/0', [1, 2], null, 'u1', 2), 'rooms/X1/subs/m1/s1_2_3/0', [1, 2]);
    void run1.sendInc(box1.putInc('gem/1-2/3/total', 5, 'u1', 3), 'gem/1-2/3/total', 5, 'gem/1-2/3/applied/x');
    expect(st.raw.length).toBe(3); // 폰 저장 칸에 남음
    // 🔄 새로 고침 (앞 런너는 사라짐) → 다시 연결
    const box2 = makeOutbox(st); expect(box2.count('u1')).toBe(3);
    f.online = true;
    const run2 = makeRunner(box2, remote, { who: () => 'u1', ready: () => f.online, getMs: 20 });
    await run2.replay(); await run2.replay();
    expect(box2.count('u1')).toBe(0);
    expect(f.writes.filter((p) => p === 'records/1-2/3/set-06')).toHaveLength(1);
    expect(f.writes.filter((p) => p === 'rooms/X1/subs/m1/s1_2_3/0')).toHaveLength(1);
    expect(f.tree['gem/1-2/3/total']).toBe(5); // 더하기 = 한 번
    await run2.replay(); expect(f.writes).toHaveLength(3);
  });
  it('더하기가 서버에 닿았는데 확인을 못 받음 → 다시 보내도 두 번 안 더함 (applied 표시)', async () => {
    const st = memSt(), { f, remote } = fakeServer(), box = makeOutbox(st);
    const id = box.putInc('xp/1-2/3/total', 7, 'u1', 1);
    f.tree['xp/1-2/3/total'] = 7; f.tree[`xp/1-2/3/applied/${id}`] = true; // 서버엔 들어감 · 폰은 모름
    await makeRunner(box, remote, { who: () => 'u1', ready: () => true, getMs: 20 }).replay();
    expect(f.tree['xp/1-2/3/total']).toBe(7); expect(box.count()).toBe(0);
  });
  it('답 칸에 다른 값이 이미 있음 = 서버 그대로 (합치지 않음 · 숫자 더하지 않음)', async () => {
    const st = memSt(), { f, remote } = fakeServer(), box = makeOutbox(st);
    f.tree['rooms/X1/chain/m1/s1_2_3/2'] = { s: 1, p: 0, g: '3' };
    box.put('rooms/X1/chain/m1/s1_2_3/2', { s: 2, p: 0, g: '5' }, null, 'u1', 1);
    await makeRunner(box, remote, { who: () => 'u1', ready: () => true, getMs: 20 }).replay();
    expect(f.tree['rooms/X1/chain/m1/s1_2_3/2']).toEqual({ s: 1, p: 0, g: '3' }); expect(box.count()).toBe(0);
  });
  it('🧩 결과 화면을 못 본 닫힌 수업 = 캠프에서 내 기록 씀 · 두 번째 = 안 씀 · 더 나중 방 기록 = 안 건드림', async () => {
    const S = mk(RECFILL_SINCE + 1000, false); const L = room(S, 'R1', '1-2', false);
    const mid = firstMon(L), R0 = S.get<Room>(roomPath('R1'))!, rec = plainRecord(L, R0, mid, 's1_2_3');
    S.set(`${roomPath('R1')}/subs/${mid}/s1_2_3/${rec.nextAttempt}`, itemsFor(L, R0, mid, 's1_2_3', rec.nextAttempt).map((q) => answerOf(q)));
    S.set(`${roomPath('R1')}/state/closed`, true); // TV 가 닫음 · 교사 기기 아직
    const store: Record<string, string> = {}; (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; }, removeItem: (k: string) => { delete store[k]; } };
    notePlayed('1-2', 3, 'R1', S.now());
    expect(await recCatchUp(S, '1-2', 3, 's1_2_3', PACKS, S.now())).toBe(1);
    expect(S.get<{ mons: Record<string, string>; code: string }>(recPath('1-2', 3, L.id))).toMatchObject({ code: 'R1', mons: { [mid]: 'o' } });
    expect(await recCatchUp(S, '1-2', 3, 's1_2_3', PACKS, S.now())).toBe(0);
    expect(S.get(recPath('1-2', 4, L.id))).toBeNull(); // 다른 학생 칸 = 안 씀
    S.set(recPath('1-2', 3, L.id), { at: S.now() + 10, code: 'LATER', no: 6, mons: {} });
    expect(await recCatchUp(S, '1-2', 3, 's1_2_3', PACKS, S.now())).toBe(0);
  });
});

import { FAIL_MAX } from '../src/store/outbox';
describe('D ⚠ 못 보낸 줄 = 지우지 않음', () => {
  it('규칙이 막음 → 못 보낸 줄 칸에 남음(잃지 않음) · 다시 열어도 그대로 · 수를 셈', async () => {
    const st = memSt(), fst = memSt(), { f, remote } = fakeServer(); f.deny = ['records/1-2/9'];
    const box = makeOutbox(st, fst);
    box.put('records/1-2/9/set-06', { at: 1, code: 'X', mons: {} }, null, 'u1', 1);
    box.put('records/1-2/3/set-06', { at: 1, code: 'X', mons: {} }, null, 'u1', 2);
    await makeRunner(box, remote, { who: () => 'u1', ready: () => true, getMs: 20 }).replay();
    expect(box.count('u1')).toBe(0); expect(box.failCount('u1')).toBe(1);
    expect(box.failed('u1')[0]).toMatchObject({ path: 'records/1-2/9/set-06', why: 'denied' });
    expect(makeOutbox(st, fst).failCount('u1')).toBe(1); // 새로 고침해도 남음
    expect(f.tree['records/1-2/3/set-06']).toBeTruthy(); // 막히지 않은 줄은 그대로 올라감
  });
  it('바로 보내기에서 막힘도 같음 · 한도로 밀린 줄도 못 보낸 줄 칸 (조용히 버리지 않음) · 칸은 최근 100줄', async () => {
    const st = memSt(), fst = memSt(), { f, remote } = fakeServer(); f.deny = ['bonus/'];
    const box = makeOutbox(st, fst), run = makeRunner(box, remote, { who: () => 'u1', ready: () => true, getMs: 20 });
    await run.sendQ(box.put('bonus/1-2/3/x', 1, null, 'u1', 1), 'bonus/1-2/3/x', 1);
    expect(box.failCount()).toBe(1);
    const now = 30 * 86400e3; box.put('bonus/1-2/3/old', 1, null, 'u1', now - 8 * 86400e3); box.put('bonus/1-2/3/new', 1, null, 'u1', now);
    expect(box.list().map((x) => x.path)).toEqual(['bonus/1-2/3/new']); expect(box.failed().map((x) => x.why)).toEqual(['denied', 'limit']);
    for (let i = 0; i < FAIL_MAX + 5; i++) box.fail(box.put(`bonus/1-2/3/k${i}`, i, null, 'u1', now), 'denied', now);
    expect(box.failCount()).toBe(FAIL_MAX);
  });
});

import { flushBefore, reloadSafe, _resetReload } from '../src/store/flushReload';
describe('F 🔄 새로 고침 전에 보관함 비우기', () => {
  it('보관함이 빌 때까지 기다린 뒤 새로 고침 · 최대 시간을 넘으면 그냥 (줄은 남음) · 여러 번 불러도 한 번', async () => {
    let n = 2; const ob = { count: () => n, flush: async (ms = 8000) => { const end = Date.now() + ms; while (n && Date.now() < end) { await new Promise((r) => setTimeout(r, 5)); n--; } return n; } };
    const S = { ...memoryStore(), outbox: ob } as never as Store;
    const order: string[] = []; _resetReload();
    const a = reloadSafe(S, () => order.push(`reload@${n}`), 200); const b = reloadSafe(S, () => order.push('twice'), 200);
    await a; await b; expect(order).toEqual(['reload@0']);
    const stuck = { count: () => 3, flush: () => new Promise<number>(() => {}) };
    const t0 = Date.now(); expect(await flushBefore({ ...memoryStore(), outbox: stuck } as never as Store, 50)).toBe(3); expect(Date.now() - t0).toBeLessThan(2000);
    expect(await flushBefore(memoryStore(), 50)).toBe(0); // 🧪 이 기기 · 메모리 = 보관함 없음
  });
  it('보관함 persist = 폰 저장 칸에 그대로 (새로 고침 뒤 다시 읽음)', () => {
    const st = memSt(), box = makeOutbox(st, memSt()); box.put('rooms/X1/bossSub/s1_2_3/0', { 0: 0 }, null, 'u1', 1);
    st.raw = []; box.persist(); expect(makeOutbox(st).count('u1')).toBe(1);
  });
});

import { RECFILL_BACKFILL } from '../src/school/recFill';
describe('G 🔀 지난 수업 다시 채움 스위치 (📜 12/22 켬 · #80 빈칸만)', () => {
  const old = (S: TS) => { const L = room(S, 'OLD1'); S.set(`${roomPath('OLD1')}/state/recAt`, S.now()); S.set('records/1-2/3/' + L.id, { at: 1, code: 'OLD1', no: L.no, mons: {} }); S.set('school/last/1-2', null); S.set('school/live', null); return L; };
  it('끄면 = 지난 방(서명 없는 옛 방 · 줄 · 마지막 방 아님) 안 건드림', async () => {
    const S = mk(RECFILL_SINCE + 1000, false); const L = old(S);
    expect(await fillRecords(S, PACKS, RECFILL_SINCE, undefined, false)).toBe(0);
    expect(S.get<{ at: number }>('records/1-2/3/' + L.id)!.at).toBe(1);
    S.set('school/last/1-2', { code: 'OLD1' }); expect(await fillRecords(S, PACKS, RECFILL_SINCE, undefined, false)).toBe(0);
  });
  it('기본 = 켬 · 빈칸만 채움 · 있는 칸 그대로 · 두 번 돌려도 같음', async () => {
    expect(RECFILL_BACKFILL).toBe(true);
    const S = mk(RECFILL_SINCE + 1000, false); const L = old(S);
    const gem0 = JSON.stringify(S.get('gem')), xp0 = JSON.stringify(S.get('xp')), gift0 = JSON.stringify(S.get('gifts'));
    expect(await fillRecords(S, PACKS)).toBe(1);
    expect(S.get('records/1-2/3/' + L.id)).toEqual({ at: 1, code: 'OLD1', no: L.no, mons: {} }); // 있는 칸 = 한 글자도 안 바뀜
    const r4 = S.get<{ code: string }>('records/1-2/4/' + L.id); expect(r4?.code).toBe('OLD1'); // 빈칸 = 채움
    const snap = JSON.stringify(S.get('records'));
    expect(await fillRecords(S, PACKS)).toBe(0); // 서명 생김 = 끝남
    S.set(`${roomPath('OLD1')}/state/recSig`, null); await fillRecords(S, PACKS); // 억지로 한 번 더 돌려도
    expect(JSON.stringify(S.get('records'))).toBe(snap);
    expect([JSON.stringify(S.get('gem')), JSON.stringify(S.get('xp')), JSON.stringify(S.get('gifts'))]).toEqual([gem0, xp0, gift0]); // 💎 · EXP · 보상 없음
  });
  it('마지막 방이어도 서명 없는 옛 방 = 빈칸만 · 이 판 전 방은 그래도 안 건드림', async () => {
    const S = mk(RECFILL_SINCE + 1000, false); const L = old(S); S.set('school/last/1-2', { code: 'OLD1' });
    expect(await fillRecords(S, PACKS)).toBe(1);
    expect(S.get<{ at: number }>('records/1-2/3/' + L.id)!.at).toBe(1);
    const S2 = mk(RECFILL_SINCE - 86400e3, false); old(S2); (S2 as TS).tick(2 * 86400e3);
    expect(await fillRecords(S2, PACKS)).toBe(0);
  });
});

describe('D+ 못 보낸 줄 다시 넣기', () => {
  it('규칙이 막은 줄 = 주인 표시 뒤 보관함으로 다시 → 올라감 · 줄마다 3번까지', async () => {
    const st = memSt(), fst = memSt(), { f, remote } = fakeServer(); f.deny = ['rooms/X9/subs'];
    const box = makeOutbox(st, fst), run = makeRunner(box, remote, { who: () => 'u1', ready: () => true, getMs: 20 });
    await run.sendQ(box.put('rooms/X9/subs/m1/s1_2_3/0', [1], null, 'u1', 1), 'rooms/X9/subs/m1/s1_2_3/0', [1]);
    expect(box.failCount('u1')).toBe(1);
    f.deny = []; expect(box.retryFailed('u1', 2)).toBe(1); await run.replay();
    expect(f.tree['rooms/X9/subs/m1/s1_2_3/0']).toEqual([1]); expect(box.count('u1') + box.failCount('u1')).toBe(0);
    f.deny = ['rooms/X9']; box.put('rooms/X9/bossSub/s1_2_3/0', { 0: 0 }, null, 'u1', 3);
    for (let i = 0; i < 5; i++) { await run.replay(); box.retryFailed('u1', 4 + i); }
    await run.replay(); expect(box.failCount('u1')).toBe(1); expect(box.failed('u1')[0]!.tries).toBe(3);
  });
});
