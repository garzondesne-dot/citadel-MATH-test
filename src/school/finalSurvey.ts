// 📝 마지막 설문 (📜 11/30 선생님 「차원문 완성 후 영상 시청 후 설문 · 대략 이번 주」 · DECISIONS 2793779 「이대로 확정」)
//   뜨는 때 = 🌀 문 열기 영상(또는 그림 전환)이 끝난 뒤 학생 폰 · 「나중에」 = 캠프 🌀 차원문에서 다시 · 한 번만 · 익명(반 단위)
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
/** 🌀 문 열기 영상이 끝난 때 (TV 가 적음 · 안 오면 문 열린 뒤 2분) — 이때부터 폰에 설문 */
export const SHOW_AFTER_MS = 120_000;
export function surveyDue(R: { state?: { gateOpen?: number | null; gateShown?: number | null } } | null | undefined, now: number): boolean {
  const o = Number(R?.state?.gateOpen) || 0; if (!o) return false;
  return !!Number(R?.state?.gateShown) || now - o >= SHOW_AFTER_MS;
}
/** 반별 문 열림 (캠프 🌀 「나중에」 다시 들어가기) */
export const doorDonePath = (c: string) => `school/gate/door/${ck(c)}`;

// ── 결과 (선생님 · 보고서 방) — 문항별 분포 · 반별 · 자유 응답 원문 ──
export function summaryF(doc: FinalDoc, list: { a?: unknown; o?: Record<string, string> }[]) {
  const L = list.filter((x) => x && Array.isArray(x.a)) as { a: (number | string)[]; o?: Record<string, string> }[];
  return doc.items.map((it, i) => {
    if (it.k === 's5') { const d = [1, 2, 3, 4, 5].map((k) => L.filter((x) => x.a[i] === k).length), n = d.reduce((s, x) => s + x, 0); return { i: i + 1, k: it.k, q: it.q, n, dist: d, avg: n ? Math.round((d.reduce((s, x, k) => s + x * (k + 1), 0) / n) * 100) / 100 : null }; }
    if (it.k === 'pick') return { i: i + 1, k: it.k, q: it.q, n: L.length, dist: it.opts.map((_, k) => L.filter((x) => x.a[i] === k).length), opts: it.opts, other: L.map((x) => x.o?.[String(i)]).filter(Boolean) };
    return { i: i + 1, k: it.k, q: it.q, n: L.length, texts: L.map((x) => String(x.a[i] || '').trim()).filter(Boolean) };
  });
}
