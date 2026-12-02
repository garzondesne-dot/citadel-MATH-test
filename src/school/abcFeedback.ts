// 🌀 세트 A·B·C 오답 피드백 (📜 12/2 머리 🔨 · q1202-08) — 틀린 번호마다
//   ① 「이 문제 = ○○ 개념 · n차시」 ② 힌트 한 줄(정답 · 풀이 · 숫자 없음 — 종이에서 다시 풀기) ③ 내 기록 한 줄
//   내 기록 = 모의전 약점 보고서와 같은 함수(recOfLesson · classMark) · 바로 가기 단추 없음(수업 중) · TV 에는 안 보임
//   문항표(개념 · 게임 차시 · 힌트) = 과목 팩 SUBJ.abcItems · 문제 원문은 선생님 종이(저장소에 없음)
import type { LessonPack } from '../model/types';
import type { AbcItem } from '../model/subject';
import { SUBJ } from '../engine/subject';
import type { AbcSet } from './abcSheet';
import type { Rec } from './dummy';
import { classMark, recOfLesson } from './mockReport';

export const ABC_ITEMS: readonly AbcItem[] = SUBJ.abcItems ?? [];

export const ABC_FB = {
  fixed: '수업 때도 여기서 넘어졌다가 다시 맞혔어요',
  trip: '수업 때 넘어졌던 자리예요 · 이번에 일어나 봐요',
  none: '처음 보는 자리예요 · 힌트를 따라가 봐요',
  ok: '수업 때는 맞혔던 자리예요 · 한 번만 더 보면 돌아와요',
} as const;

export type AbcMine = 'fixed' | 'trip' | 'none' | 'ok';
export interface AbcFb { n: number; concept: string; where: string; hint: string; mine: AbcMine; mineText: string }

/** 개념 단계 뒤 ~ 다음 개념 앞 몬스터 칸 (서버 팩 차시 = 올라와 있을 때만 · 없으면 기록 없음) */
export function midsOf(L: LessonPack, cid?: string): string[] {
  const out: string[] = []; let on = !cid; // cid 없음 = 그 차시 몬스터 전부
  for (const s of L.steps) { if (s.kind === 'concept') { if (cid) on = s.id === cid; } else if (on && s.kind === 'monster') out.push(s.id); }
  return out;
}

/** 내 기록 한 줄: 넘어졌다 고침(수업 「f」 또는 넘어진 칸을 오답노트에서 복습) > 넘어짐 > 맞힘 > 없음 */
export function mineOf(packs: readonly LessonPack[], it: AbcItem, recs: Record<string, Rec | undefined>, bon: Record<string, unknown>): AbcMine {
  const L = it.lid ? packs.find((x) => x.id === it.lid) : undefined;
  if (!L) return 'none';
  const rec = recOfLesson(packs, recs, L.id), rv = ((bon.review as Record<string, Record<string, unknown>> | undefined) || {})[L.id] || {};
  const ms = midsOf(L, it.cid).map((mid) => { const m = classMark((rec?.mons || {})[mid]); return m === 'trip' && rv[mid] ? 'fixed' : m; });
  return ms.includes('fixed') ? 'fixed' : ms.includes('trip') ? 'trip' : ms.includes('ok') ? 'ok' : 'none';
}

/** 틀린 번호(1~7) → 카드 · 「C세트 다시」(R) = C 힌트 · 문항표에 없는 번호 = 번호만 */
export function abcFeedback(packs: readonly LessonPack[], set: AbcSet | 'R', wrong: readonly number[], recs: Record<string, Rec | undefined> = {}, bon: Record<string, unknown> = {}): AbcFb[] {
  const s: AbcSet = set === 'R' ? 'C' : set;
  return wrong.map((n): AbcFb | null => {
    const it = ABC_ITEMS[n - 1];
    if (!it) return { n, concept: '', where: '', hint: '', mine: 'none', mineText: '' }; // 문항표 없는 과목 팩 = 번호만 (예전 그대로)
    const mine = mineOf(packs, it, recs, bon);
    return { n, concept: it.concept, where: it.no ? `${it.no}차시` : (it.unit ?? ''), hint: it.hint[s], mine, mineText: ABC_FB[mine] };
  }).filter((x): x is AbcFb => !!x);
}
