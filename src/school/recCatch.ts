// 🧩 학생 폰이 내 수업 기록 채우기 (🐞 12/21 ⑤ 「결과 화면을 못 보면 내 기록이 안 남음」)
//   예전 = 그 방 결과 · 닫힘 화면에 있을 때만 records/{반}/{번호}/{차시} 를 씀 → 중간에 나감 · 폰 꺼짐 · 교사 기기 채우기 전 = 대시보드 빈칸
//   고침 = 캠프에 들어오면(그 학생으로 로그인한 폰만) 내가 들어간 방(이 폰 기억 + 내 반 마지막 수업)이 닫혔는데 내 기록이 없거나 그 방 몫이 모자라면
//          끝 화면과 같은 함수(summaryOf · carryRecords)로 씀 · 💎 · EXP 보상은 여기서 안 줌(rewardCatch 가 같은 받음 칸으로 따로) · 점수 · 답 계산 그대로
//   두 번 안 셈 = 같은 방 = mergeRow 「이번 몫만」 · 값이 같으면 안 씀 · 다른 방(더 나중 방) 기록이 있으면 안 건드림
import type { LessonPack, Room, Store } from '../model/types';
import { carryStates, recBase, recPath, summaryOf, type RecRow } from './records';
import { carryOfRoom, carryRecords, withCarry } from './carry';
import { isLobby } from '../raid/raid';
import { isGatePack } from './gate';
import { deepEq } from '../store/outbox';
import { isReady } from '../store/atomic';

const KEY = (cls: string, num: number) => `citadel-played-${cls}-${num}`;
const KEEP = 8 * 86400e3, MAX = 20;
type Played = { c: string; at: number }[];
const load = (cls: string, num: number): Played => { try { const x = JSON.parse(localStorage.getItem(KEY(cls, num)) || '[]'); return Array.isArray(x) ? x : []; } catch { return []; } };
/** 이 폰이 들어간 방 기억 (수업 화면에서 · 8일 · 20개) */
export function notePlayed(cls: string, num: number, code: string, now: number): void {
  if (!cls || !code) return;
  try { const l = load(cls, num).filter((x) => x.c !== code && now - x.at < KEEP); l.push({ c: code, at: now }); localStorage.setItem(KEY(cls, num), JSON.stringify(l.slice(-MAX))); } catch { /* 저장 칸 막힘 */ }
}
export const playedCodes = (cls: string, num: number, now: number) => load(cls, num).filter((x) => now - x.at < KEEP).map((x) => x.c);
const startOf = (R: Room) => Number((R.meta as { t0?: number }).t0) || Number(R.state?.stepAt) || 0;
/** 이 방에 내 답이 있나 (일반 · 소레이드 · 형성평가) */
export function playedIn(R: Room, uid: string): boolean {
  const X = R as Room & { chain?: Record<string, Record<string, unknown>>; bossTry?: Record<string, unknown>; bossSub?: Record<string, unknown> };
  return Object.values(X.subs || {}).some((m) => !!(m as Record<string, unknown>)?.[uid]) || Object.values(X.chain || {}).some((m) => !!m?.[uid]) || !!X.bossTry?.[uid] || !!X.bossSub?.[uid];
}
const noAt = (r: unknown) => { const o = { ...(r as Record<string, unknown>) }; delete o.at; return o; };
/** 한 방 → 쓸 기록 (안 써도 되면 null) */
export function catchRow(L: LessonPack, R: Room, uid: string, code: string, prev: (Partial<RecRow> & Record<string, unknown>) | null, now: number): RecRow | null {
  if (prev && String(prev.code ?? '') !== String(code) && Number(prev.at) >= startOf(R)) return null; // 더 나중 방 기록 = 안 건드림
  const row = summaryOf(L, R, uid, code, now, prev);
  if (prev && String(prev.code) === String(code) && deepEq(noAt(row), noAt(prev))) return null; // 이미 같음
  return row;
}
/** 캠프에 들어올 때 → 쓴 방 수 (서버 값을 받기 전이면 안 씀) */
export async function recCatchUp(S: Store, cls: string, num: number, uid: string, packs: readonly LessonPack[], now: number, extra: string[] = []): Promise<number> {
  const base = recBase(cls, num);
  if (!isReady(S, base)) return 0;
  const last = S.get<{ code?: string }>(`school/last/${cls}`)?.code;
  const mine = S.get<Record<string, { code?: string } | null>>(base) || {}, has = new Set(Object.values(mine).map((r) => String(r?.code ?? '')));
  const codes = [...new Set([...playedCodes(cls, num, now), ...(last ? [last] : []), ...extra])].filter((c) => !has.has(String(c))); // 이미 그 방 기록이 있음 = 방을 받지 않음(늦은 답은 교사 기기가 서명으로 다시 셈)
  let n = 0;
  for (const code of codes) {
    const R = (S.fetch ? await S.fetch<Room>(`rooms/${code}`).catch(() => null) : S.get<Room>(`rooms/${code}`)) as Room | null;
    if (!R?.meta || !R.state?.closed || isLobby(R) || R.meta.cls !== cls || R.meta.profile === 'test' || !playedIn(R, uid)) continue;
    const L0 = packs.find((p) => p.id === R.meta.lesson); if (!L0 || isGatePack(L0)) continue;
    const L = withCarry(L0, carryOfRoom(S, code), packs as LessonPack[]);
    const path = recPath(cls, num, L.id);
    if (!isReady(S, path)) continue;
    const row = catchRow(L, R, uid, code, S.get(path), now); if (!row) continue;
    S.set(path, row); // 학생 기록 = 보관함 줄 (끊겨도 남음)
    if (L.carryOf) carryRecords(L, carryStates(L, R, uid, now), base, (p) => S.get(p), (p, v) => S.set(p, v));
    n++;
  }
  return n;
}
