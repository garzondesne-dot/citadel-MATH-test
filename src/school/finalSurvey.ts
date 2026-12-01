// 📝 마지막 설문 (📜 11/30 선생님 「차원문 완성 후 영상 시청 후 설문」 → 📜 12/1 「와 섞으니까 오히려 완성도가 떨어지네 · 이전에 특별 배너로 내 캠프에서 설문하던 방식 그대로」)
//   뜨는 때 = 내 캠프 특별 배너(11/17 · 12월 설문과 같은 길) · 모든 반 · 문 열림과 상관없음 · 12월 설문이 남아 있으면 그것 먼저 · 한 번만 · 익명(반 단위)
//   ⚠ 블라인드: 문항 글은 저장소에 없음 → 교사가 리모컨 📦 팩 탭에 드라이브 글을 붙여 넣어 서버 prep/survey/final 에 올림 (parseFinal)
//   답 = surveyF/{반}/{무작위} (이름 · 번호 없음) · 한 번만 = surveyFDone/{반}/{번호} · 12월 마무리 설문(surveyA)과 따로
import type { Store } from '../model/types';
import { ck, rid, cleanWords } from './survey';

export const FINAL_PATH = 'prep/survey/final';
export const answerPath = (c: string, k: string) => `surveyF/${ck(c)}/${k}`;
export const doneFPath = (c: string, n: number | string) => `surveyFDone/${ck(c)}/${n}`;
export const SCALE5 = ['전혀 아니다', '아니다', '보통', '그렇다', '매우 그렇다'] as const;
export const MAXF = 100;

export type FItem = { k: 's5'; q: string } | { k: 'pick'; q: string; opts: string[]; other: number } | { k: 'text'; q: string };
export interface FinalDoc { intro: string; items: FItem[]; at: number }
/** 답: s5 = 1 ~ 5 · pick = 고른 번호 · text = 글 · 「기타(쓰기)」 = o[번호] 글 */
export interface FAnswer { v: (number | string | null)[]; o: Record<number, string> }

/** 교사가 붙여 넣은 글 → 문항 (드라이브 파일 꼴: 「안내: 「…」」 줄 + 「| 번호 | 꼴 | 문항 | 왜 묻나 |」 표 · 고르기 = 「질문 → 보기 / 보기 / 기타(쓰기)」) */
export function parseFinal(text: string, at = 0): { doc: FinalDoc | null; err: string } {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  const introLine = lines.find((l) => /^\s*안내\s*:/.test(l)) || '';
  const intro = (/「(.+)」/.exec(introLine)?.[1] ?? introLine.replace(/^\s*안내\s*:\s*/, '')).trim();
  const items: FItem[] = [];
  for (const l of lines) {
    const m = /^\s*\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|/.exec(l); if (!m) continue;
    const kind = m[2]!.replace(/\s/g, ''), body = m[3]!.trim();
    if (/^5점/.test(kind)) items.push({ k: 's5', q: body });
    else if (/^자유|^쓰기/.test(kind)) items.push({ k: 'text', q: body });
    else if (/^고르기|^선택/.test(kind)) {
      const [q, rest = ''] = body.split(/\s*→\s*/); const opts = rest.split(/\s*\/\s*/).map((s) => s.trim()).filter(Boolean);
      if (opts.length < 2) return { doc: null, err: `${m[1]}번 고르기 보기가 2개보다 적어요` };
      items.push({ k: 'pick', q: q!.trim(), opts: opts.map((o) => o.replace(/\s*\(쓰기\)\s*$/, '')), other: opts.findIndex((o) => /\(쓰기\)\s*$/.test(o)) });
    } else return { doc: null, err: `${m[1]}번 꼴 「${m[2]}」을(를) 몰라요 (5점 · 고르기 · 자유)` };
  }
  if (!items.length) return { doc: null, err: '문항 표를 찾지 못했어요 · 「| 번호 | 꼴 | 문항 |」 줄을 그대로 붙여 넣어 주세요' };
  return { doc: { intro: intro || '성적과 상관없고, 누가 무엇을 답했는지 선생님은 볼 수 없어요.', items, at }, err: '' };
}
/** 서버 글 → 문항 (빈 칸 · 깨진 꼴 걸러 냄 · 서버가 빈 배열을 지움) */
export function finalOf(S: Pick<Store, 'get'>): FinalDoc | null {
  const d = S.get<{ intro?: string; items?: unknown; at?: number }>(FINAL_PATH); if (!d) return null;
  const raw = Array.isArray(d.items) ? d.items : d.items && typeof d.items === 'object' ? Object.values(d.items) : [];
  const items: FItem[] = [];
  for (const x of raw as Record<string, unknown>[]) {
    if (!x || typeof x.q !== 'string') continue;
    if (x.k === 's5' || x.k === 'text') items.push({ k: x.k, q: x.q });
    else if (x.k === 'pick') { const o = Array.isArray(x.opts) ? (x.opts as unknown[]).map(String) : Object.values((x.opts as Record<string, unknown>) || {}).map(String); if (o.length >= 2) items.push({ k: 'pick', q: x.q, opts: o, other: Number.isInteger(x.other) ? Number(x.other) : -1 }); }
  }
  return items.length ? { intro: String(d.intro || ''), items, at: Number(d.at) || 0 } : null;
}
export const blankF = (doc: FinalDoc): FAnswer => ({ v: doc.items.map(() => null), o: {} });
/** 빈칸 = 5점 · 고르기만 (자유는 안 써도 됨 · 「기타」 고르면 짧게 써야 함) */
export function checkF(doc: FinalDoc, a: FAnswer): { err: string; at: number } {
  for (let i = 0; i < doc.items.length; i++) {
    const it = doc.items[i]!, v = a.v[i];
    if (it.k === 's5' && !(typeof v === 'number' && v >= 1 && v <= 5)) return { err: `${i + 1}번을 골라 주세요`, at: i };
    if (it.k === 'pick') { if (typeof v !== 'number') return { err: `${i + 1}번을 골라 주세요`, at: i }; if (v === it.other && !String(a.o[i] || '').trim()) return { err: `${i + 1}번 「기타」를 짧게 써 주세요`, at: i }; }
  }
  return { err: '', at: -1 };
}
/** 서버에 적을 꼴 (욕 · 개인 정보 거름 = 12월 설문과 같은 cleanWords · 100자) */
export function cleanF(doc: FinalDoc, a: FAnswer, at: number): { a: (number | string)[]; o?: Record<string, string>; at: number } {
  const v = doc.items.map((it, i) => { const x = a.v[i]; if (it.k === 'text') return cleanWords(String(x ?? ''), MAXF).text; return typeof x === 'number' ? x : 0; });
  const o: Record<string, string> = {}; doc.items.forEach((it, i) => { if (it.k === 'pick' && a.v[i] === it.other) o[String(i)] = cleanWords(String(a.o[i] || ''), MAXF).text; });
  return { a: v, ...(Object.keys(o).length ? { o } : {}), at };
}
const lsKey = (c: string, n: number | string) => `citadel-final-done-${ck(c)}-${n}`;
export function isDoneF(S: Pick<Store, 'get'>, c: string, n: number | string): boolean {
  if (S.get(doneFPath(c, n)) === true) return true;
  try { return localStorage.getItem(lsKey(c, n)) === '1'; } catch { return false; }
}
type Writer = Store & { trySet?: (path: string, v: unknown) => Promise<boolean> };
export async function submitF(S: Writer, c: string, n: number, doc: FinalDoc, a: FAnswer, at: number): Promise<void> {
  const e = checkF(doc, a).err; if (e) throw Object.assign(new Error(e), { user: true });
  if (isDoneF(S, c, n)) throw Object.assign(new Error('이미 응답했어요. 고마워요!'), { user: true });
  const put = async (path: string, v: unknown) => { if (S.trySet) { if (!(await S.trySet(path, v))) throw Object.assign(new Error('보내지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'), { user: true }); } else S.set(path, v); };
  await put(answerPath(c, rid()), cleanF(doc, a, at)); // 이름 · 번호 없음
  await put(doneFPath(c, n), true);
  try { localStorage.setItem(lsKey(c, n), '1'); } catch { /* 무시 */ }
}
/** 📜 12/1 선생님 「설문이 두 개야? → 합쳐야지」: 12월 설문 끝 26 ~ 30 = 마지막 설문 이 번호(0부터)의 문항 · 글은 서버 칸 그대로(저장소에 글 없음)
 *  답 = surveyF 같은 칸 · 같은 번호 자리(앞서 받은 마지막 설문 응답과 한 묶음) · 이미 마지막 설문을 낸 학생 = 건너뜀 */
export const MERGE12 = [1, 3, 4, 8, 9] as const;
/** 합친 판에 붙일 문항 (서버 문항이 모자라면 붙이지 않음) */
export function mergedItems(doc: FinalDoc | null): FItem[] | null { if (!doc) return null; const it = MERGE12.map((i) => doc.items[i]); return it.every(Boolean) ? (it as FItem[]) : null; }
/** 합친 판 답 쓰기 = a 는 원래 번호 자리에만 ({1: 4, 3: 5, …}) · 한 번만 칸 · 이 기기 표시 */
export async function submitMerged(S: Writer, c: string, n: number, items: FItem[], v: (number | string | null)[], o: Record<number, string>, at: number): Promise<void> {
  if (isDoneF(S, c, n)) return; // 이미 냄 = 그대로 (앞 응답 유효)
  const sub: FinalDoc = { intro: '', items, at: 0 }, e = checkF(sub, { v, o }).err; if (e) throw Object.assign(new Error(e), { user: true });
  const cl = cleanF(sub, { v, o }, at), a: Record<string, number | string> = {}, oo: Record<string, string> = {};
  MERGE12.forEach((src, k) => { a[String(src)] = cl.a[k]!; if (cl.o?.[String(k)]) oo[String(src)] = cl.o[String(k)]!; });
  const put = async (path: string, val: unknown) => { if (S.trySet) { if (!(await S.trySet(path, val))) throw Object.assign(new Error('보내지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'), { user: true }); } else S.set(path, val); };
  await put(answerPath(c, rid()), { a, ...(Object.keys(oo).length ? { o: oo } : {}), at });
  await put(doneFPath(c, n), true);
  try { localStorage.setItem(lsKey(c, n), '1'); } catch { /* 무시 */ }
}
/** 캠프 배너 = 문항이 올라와 있고 아직 안 냄 (📜 12/1 합친 뒤 = 따로 뜨지 않음 · 남겨 둠) */
export const pendingF = (S: Pick<Store, 'get'>, c: string, n: number | string): boolean => !!finalOf(S) && !isDoneF(S, c, n);

// ── 결과 (선생님 · 보고서 방) — 문항별 분포 · 반별 · 자유 응답 원문 ──
export function summaryF(doc: FinalDoc, list: { a?: unknown; o?: Record<string, string> }[]) {
  // 📜 12/1 합친 판 답 = 일부 번호만 있는 칸({1: 4, …}) → 배열로 펴서 같이 셈 · 그 번호에 답이 있는 사람만 그 문항 수에 넣음
  const L = list.filter((x) => x && x.a && typeof x.a === 'object').map((x) => ({ ...x, a: Array.isArray(x.a) ? x.a : Object.assign([], x.a) })) as { a: (number | string)[]; o?: Record<string, string> }[];
  const has = (x: { a: unknown[] }, i: number) => x.a[i] !== undefined && x.a[i] !== null;
  return doc.items.map((it, i) => {
    if (it.k === 's5') { const d = [1, 2, 3, 4, 5].map((k) => L.filter((x) => x.a[i] === k).length), n = d.reduce((s, x) => s + x, 0); return { i: i + 1, k: it.k, q: it.q, n, dist: d, avg: n ? Math.round((d.reduce((s, x, k) => s + x * (k + 1), 0) / n) * 100) / 100 : null }; }
    if (it.k === 'pick') return { i: i + 1, k: it.k, q: it.q, n: L.filter((x) => has(x, i)).length, dist: it.opts.map((_, k) => L.filter((x) => x.a[i] === k).length), opts: it.opts, other: L.map((x) => x.o?.[String(i)]).filter(Boolean) };
    return { i: i + 1, k: it.k, q: it.q, n: L.filter((x) => has(x, i)).length, texts: L.map((x) => String(x.a[i] || '').trim()).filter(Boolean) };
  });
}
