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
