// 🎯 캠프 「오늘의 한 걸음」 카드 (📜 2026-12-02 선생님 「캠프 들어가면 해야 할 일이 쏟아져」 · 머리 🔨 · 기말 전 1차)
//   위에서부터 맞는 것 하나 = 카드 · 나머지 = 「다른 할 일 n개 ▾」 · 숫자는 본인 것만 · 말투 혼내지 않음
//   ① 수업 열림 = 카드 없음(아래 입장 단추 하나 · 📜 12/2) ② 설문 ③ 모의전 안 풂 ④ 모의전 「꼭 볼 3가지」 중 안 본 것 ⑤ 오답노트 남은 칸 ⑥ 안 깬 열린 성채 방 ⑦ 그 밖 = 허수아비
//   학교판 = ②③④⑥ 없음(설문 · 모의전 · 성채 숨김 그대로) · 체험판 = 카드 없음(부르는 쪽에서)
import type { MockRec } from './mockExam';

export type StepK = 'raid' | 'survey' | 'mock' | 'focus' | 'note' | 'castle' | 'dummy';
export interface Step { k: StepK; title: string; btn: string; lid?: string; pack?: string }
export interface StepIn {
  school: boolean;
  open: boolean;
  /** 안 낸 설문 (0 = 없음) · twelve = 12월(한 학기 돌아보기) */
  survey: { twelve: boolean } | null;
  /** 모의전 기간(시험 전) 띠 글 · '' = 기간 밖 */
  band: string;
  mock: MockTop | null;
  /** 본 것 판단 = 그 차시 허수아비 판 · 오답 복습 시각 */
  bon: Record<string, unknown>;
  note: number;
  castle: { pack: string; floor: number } | null;
}
/** 모의전 기록 중 카드가 쓰는 것 (서버 bonus/…/mock 또는 이 기기) */
export type MockTop = Pick<MockRec, 'tries' | 'at' | 'top'>;

const isO = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';
/** 그 차시를 모의전 뒤에 봤나 = 허수아비 한 판(그 차시 칸의 at) 또는 오답 복습(review/{차시}/{칸} = 시각) */
export function seenAfter(bon: Record<string, unknown>, lid: string, at: number): boolean {
  const L = bon[lid], rv = isO(bon.review) ? bon.review[lid] : null;
  if (isO(L)) for (const v of Object.values(L)) if (isO(v) && Number(v.at) > at) return true;
  if (isO(rv)) for (const v of Object.values(rv)) if (Number(v) > at) return true;
  return false;
}
/** 꼭 볼 3가지 중 아직 안 본 첫 개념 */
export function focusOf(m: MockTop | null, bon: Record<string, unknown>): { lid: string; concept: string } | null {
  if (!m?.top?.length) return null;
  const at = Number(m.at) || 0;
  for (const t of m.top) if (t?.lid && !seenAfter(bon, t.lid, at)) return { lid: t.lid, concept: t.c };
  return null;
}

/** 해당하는 할 일 전부(순서 = 우선순위) · 첫째 = 카드 · ⑦ 은 다른 것이 없을 때만 */
export function stepsOf(i: StepIn): Step[] {
  const out: Step[] = [];
  if (i.open) return []; // 📜 12/2 선생님 고르기 = 수업 열림 땐 카드 없음 · 아래 「n차시 던전 입장」 단추 하나만 (카드는 ②부터)
  if (!i.school && i.survey) out.push({ k: 'survey', title: i.survey.twelve ? '📝 한 학기를 돌아봐 줘요 · 5분' : '📝 수업 설문 · 3분', btn: '설문하기' });
  if (!i.school && i.band && !(Number(i.mock?.tries) > 0)) out.push({ k: 'mock', title: `${i.band} · 모의전 한 번`, btn: '모의전 도전' });
  const f = !i.school && i.band ? focusOf(i.mock, i.bon) : null;
  if (f) out.push({ k: 'focus', title: `📄 기말 전 꼭 볼 개념: ${f.concept}`, btn: '허수아비로', lid: f.lid });
  if (i.note > 0) out.push({ k: 'note', title: `📒 넘어졌던 문제 ${i.note}개가 기다려요`, btn: '하나 풀기' });
  if (!i.school && i.castle) out.push({ k: 'castle', title: `🏰 ${i.castle.floor}층 방이 열려 있어요`, btn: '도전', pack: i.castle.pack });
  if (!out.length) out.push({ k: 'dummy', title: '🎯 오늘도 한 판, 허수아비', btn: '한 판' });
  return out;
}

/** 🧪 · 시험 계정(서버 기록 없음) = 모의전 기록을 이 기기에 */
export const mockLocalKey = (who: string) => `citadel-v1-mock-${who}`;
export function mockLocalGet(who: string): MockTop | null { try { return JSON.parse(localStorage.getItem(mockLocalKey(who)) || 'null'); } catch { return null; } }
export function mockLocalSet(who: string, m: MockTop) { try { localStorage.setItem(mockLocalKey(who), JSON.stringify(m)); } catch { /* 사생활 창 */ } }
