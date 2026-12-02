// 📄 모의전 「나의 약점 보고서」 (📜 2026-12-02 선생님 · 머리 🔨 · DECISIONS 3762c4d)
//   틀린 문항마다 = 개념 · n차시 + 내 기록(수업 · 오답노트 · 허수아비 · 성채) 한 줄씩 + 바로 가기
//   맨 위 「기말 전 꼭 볼 3가지」 = 내 기록에서도 넘어졌던 개념 먼저 → 그다음 기록 없는 개념 · 개념이 같으면 한 번
//   숫자는 본인 것만 · 다른 학생 · 순위 없음 · 보상 · 저장 없음(화면만)
import type { LessonPack } from '../model/types';
import type { Bon, Rec as Rec0 } from './dummy';
type Rec = Rec0 & { at?: number };
import { noteOf } from './dummy';
import type { CastlePack, CastleRoom } from './castle';
import type { MockQ, Slot } from './mockExam';

type CastleRec = { clear?: boolean; tries?: number } | undefined;
export interface Link { lid: string; no: number; cid: string; concept: string; rooms: { pack: string; floor: number; room: CastleRoom }[] }
export type Mark = 'trip' | 'ok' | 'none';
export interface Line { k: 'class' | 'note' | 'dummy' | 'castle'; text: string; mark: Mark }
export interface Card { i: number; link: Link; lines: Line[]; tripped: boolean; none: boolean; say: string; go: { dummy: boolean; castle: { pack: string; title: string } | null } }
export interface Report { top: { lid: string; concept: string; no: number; why: string }[]; cards: Card[] }

const strip = (t: string) => t.replace(/^(개념\s*\d+|➕\s*개념 플러스)\s*·\s*/, '').trim();
const kst = (t: number) => { const d = new Date(t + 9 * 3600e3); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };

/** 수업 기록 한 칸 → 맞힘 · 고쳐 맞힘 · 넘어짐 · 없음 (모의전 약점 보고서 · 🌀 세트 오답 피드백 같이 씀) */
export type ClassMark = 'ok' | 'fixed' | 'trip' | 'none';
export const classMark = (st: unknown): ClassMark => (st === 'o' ? 'ok' : st === 'f' ? 'fixed' : st === 'x' ? 'trip' : 'none');
/** 내 수업 기록 찾기 (나눈 차시 = 원래 차시 기록도) */
export const recOfLesson = (packs: readonly LessonPack[], recs: Record<string, Rec | undefined>, lid: string): Rec | undefined => { const L = packs.find((x) => x.id === lid); return recs[lid] ?? (L?.partOf ? recs[L.partOf] : undefined); };

/** 칸 → 차시 · 개념 · 성채 방 (연결표 · 모든 문항에 개념 1개 이상) */
export function linkOf(packs: readonly LessonPack[], castles: readonly CastlePack[], s: Slot): Link {
  const byId = new Map(packs.map((L) => [L.id, L])), L = byId.get(s.lid)!, base = (L?.partOf && byId.get(L.partOf)) || L;
  const conc = (id: string) => base.steps.find((x) => x.kind === 'concept' && x.id === id);
  let cid = '';
  if (s.kind === 'boss') cid = String(((L.boss as { tags?: string[] } | undefined)?.tags ?? [])[s.k] ?? '');
  else { let cur = ''; for (const st of base.steps) { if (st.kind === 'concept') cur = st.id; if (st.id === s.mid) break; } cid = cur; }
  const c = conc(cid) ?? base.steps.find((x) => x.kind === 'concept');
  const concept = c ? strip(c.title) : strip(s.title || L.title);
  const rooms = castles.flatMap((P) => P.rooms.filter((r) => !r.boss && (r.no === L.no || (!!L.partOf && r.no === base.no))).map((room) => ({ pack: P.id, floor: P.floor, room })));
  return { lid: L.id, no: L.no, cid: c?.id ?? cid, concept, rooms };
}

export interface Mine { recs: Record<string, Rec | undefined>; bon: Record<string, unknown>; castleOpen?: (pack: string, room: CastleRoom) => boolean }

/** 틀린 문항 하나의 카드 */
export function cardOf(packs: readonly LessonPack[], castles: readonly CastlePack[], m: MockQ, i: number, me: Mine): Card {
  const link = linkOf(packs, castles, m.slot), byId = new Map(packs.map((L) => [L.id, L])), L = byId.get(m.slot.lid)!;
  const rec = recOfLesson(packs, me.recs, L.id), lines: Line[] = [];
  // 수업
  if (rec?.at) {
    const d = kst(rec.at);
    if (m.slot.kind === 'boss') {
      const c = String(rec.bossM ?? '')[m.slot.k];
      if (c === 'o') lines.push({ k: 'class', text: `수업(${d}) 형성평가 이 문항은 맞혔어요`, mark: 'ok' });
      else if (c === 'x') lines.push({ k: 'class', text: `수업(${d}) 형성평가 이 문항에서 넘어졌어요`, mark: 'trip' });
      else lines.push({ k: 'class', text: `수업(${d}) 형성평가 이 문항은 못 풀었어요`, mark: 'none' });
    } else {
      const st = classMark((rec.mons || {})[m.slot.mid]);
      if (st === 'ok') lines.push({ k: 'class', text: `수업(${d})에서 한 번에 맞혔어요`, mark: 'ok' });
      else if (st === 'fixed') lines.push({ k: 'class', text: `수업(${d})에서 처음엔 틀렸지만 다시 고쳐 맞혔어요`, mark: 'trip' });
      else if (st === 'trip') lines.push({ k: 'class', text: `수업(${d})에서 넘어졌고 아직 다 못 고쳤어요`, mark: 'trip' });
      else lines.push({ k: 'class', text: `수업(${d})에서는 이 문제를 못 풀었어요`, mark: 'none' });
    }
  }
  // 오답노트 (차시 단위)
  const bonL = { ...((me.bon[L.id] as Bon) || {}) } as Bon, rv = ((me.bon.review as Record<string, Record<string, unknown>>) || {})[L.id] || {};
  for (const mid of Object.keys(rv)) (bonL as Record<string, unknown>)[mid] = { ...((bonL as Record<string, { clear?: boolean }>)[mid] || {}), clear: true };
  if (rec) {
    const x = noteOf(L.partOf ? (byId.get(L.partOf) ?? L) : L, rec, bonL), fixedN = x.mons.filter((s) => s === 'p').length + x.boss.filter((s) => s === 'p').length;
    if (x.left > 0) lines.push({ k: 'note', text: `📒 오답노트에 이 차시 남은 칸 ${x.left}개`, mark: 'trip' });
    else if (fixedN > 0) lines.push({ k: 'note', text: `📒 오답노트 이 차시 복습 완료 (${fixedN}칸)`, mark: 'ok' });
  }
  // 허수아비
  const dm = Object.values((me.bon[L.id] as Record<string, { tries?: number; clear?: boolean } | undefined>) || {}).filter((v) => v && typeof v === 'object');
  const dTries = dm.reduce((a, v) => a + (Number(v!.tries) || 0), 0);
  if (dTries > 0) lines.push({ k: 'dummy', text: `🎯 허수아비로 이 차시 연습 ${dTries}번`, mark: 'ok' });
  // 성채
  const rs = link.rooms.map((r) => ({ ...r, rec: ((me.bon[r.pack] as Record<string, CastleRec>) || {})[r.room.id] }));
  const cl = rs.filter((r) => r.rec?.clear), tr = rs.filter((r) => !r.rec?.clear && (r.rec?.tries || 0) > 0);
  if (cl.length) lines.push({ k: 'castle', text: `🏰 성채 같은 차시 방 ${cl.length}개 처치`, mark: 'ok' });
  if (tr.length) lines.push({ k: 'castle', text: `🏰 성채 같은 차시 방 ${tr.length}개 도전 중`, mark: 'trip' });
  if (!cl.length && !tr.length && rs.length) lines.push({ k: 'castle', text: '🏰 성채 같은 차시 방은 아직 안 열어 봤어요', mark: 'none' });
  const tripped = lines.some((l) => l.k === 'class' && l.mark === 'trip'), // 「이 문항에서 넘어졌던 기록」 = 수업 기록만 (오답노트 · 성채 = 차시 단위라 참고 줄)
    none = !lines.some((l) => l.k !== 'castle' || l.mark !== 'none');
  const okClass = lines.some((l) => l.k === 'class' && l.mark === 'ok');
  const say = none ? '이 개념은 기록이 없어요 → 🎯 허수아비로 한 번 풀어 봐요'
    : tripped ? '예전에도 여기서 넘어졌지만 다시 일어났어요 · 이번에도 한 번만 더'
    : okClass ? '수업 때는 맞혔는데 이번엔 헷갈렸어요 · 한 번만 더 보면 돌아와요'
    : '한 번만 더 풀어 보면 내 것이 돼요';
  const open = rs.find((r) => me.castleOpen?.(r.pack, r.room) ?? false);
  return { i, link, lines, tripped, none, say, go: { dummy: true, castle: open ? { pack: open.pack, title: open.room.title } : null } };
}

/** 보고서 = 틀린 문항 카드 + 맨 위 3가지 */
export function reportOf(packs: readonly LessonPack[], castles: readonly CastlePack[], qs: readonly MockQ[], ok: readonly boolean[], me: Mine): Report {
  const cards = qs.map((m, i) => (ok[i] ? null : cardOf(packs, castles, m, i, me))).filter((c): c is Card => !!c);
  const seen = new Set<string>(), top: Report['top'] = [];
  const pick = (c: Card, why: string) => { const k = `${c.link.lid}|${c.link.cid}`; if (seen.has(k) || top.length >= 3) return; seen.add(k); top.push({ lid: c.link.lid, concept: c.link.concept, no: c.link.no, why }); };
  for (const c of cards) if (c.tripped) pick(c, '전에도 넘어졌던 개념');
  for (const c of cards) if (c.none) pick(c, '아직 기록이 없는 개념');
  for (const c of cards) pick(c, '이번에 헷갈린 개념');
  return { top, cards };
}
