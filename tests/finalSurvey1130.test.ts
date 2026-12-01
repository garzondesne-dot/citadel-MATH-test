// 📝 마지막 설문 (📜 11/30) — 붙여 넣은 글 읽기 · 빈칸 · 익명 저장 · 한 번만 · 뜨는 때
//   ⚠ 블라인드: 진짜 문항 글은 저장소에 넣지 않음 → 아래는 꾸민 시험용 문항
import { describe, expect, it } from 'vitest';
import { answerPath, blankF, checkF, cleanF, doneFPath, finalOf, FINAL_PATH, isDoneF, parseFinal, submitF, summaryF, pendingF } from '../src/school/finalSurvey';
import { memoryStore } from '../src/store/device';

const TXT = `# 시험용
안내: 「시험용 안내 글이에요.」
| 번호 | 꼴 | 문항 | 왜 묻나 |
|---|---|---|---|
| 1 | 5점 | 가 문장 | x |
| 2 | 5점 | 나 문장 | x |
| 3 | 고르기 | 다 질문? → 하나 / 둘 / 기타(쓰기) | x |
| 4 | 고르기 | 라 질문? → 예 / 아니오 | x |
| 5 | 자유 | 마 한마디 | x |
`;

describe('📝 마지막 설문', () => {
  it('붙여 넣은 글 → 안내 · 문항 꼴 · 고르기 보기 · 기타(쓰기) 자리', () => {
    const { doc, err } = parseFinal(TXT, 5);
    expect(err).toBe(''); expect(doc!.intro).toBe('시험용 안내 글이에요.');
    expect(doc!.items.map((x) => x.k)).toEqual(['s5', 's5', 'pick', 'pick', 'text']);
    const p = doc!.items[2]!; expect(p.k === 'pick' && p.opts).toEqual(['하나', '둘', '기타']); expect(p.k === 'pick' && p.other).toBe(2);
    expect(doc!.items[3]!.k === 'pick' && (doc!.items[3] as { other: number }).other).toBe(-1);
    expect(parseFinal('그냥 글').err).toMatch(/문항 표/);
  });
  it('빈칸 = 5점 · 고르기 필수 · 기타 고르면 글 필수 · 자유는 안 써도 됨', () => {
    const doc = parseFinal(TXT).doc!, a = blankF(doc);
    expect(checkF(doc, a).at).toBe(0);
    a.v[0] = 4; a.v[1] = 5; a.v[2] = 2; a.v[3] = 1;
    expect(checkF(doc, a).err).toMatch(/3번 「기타」/);
    a.o[2] = '내 생각'; expect(checkF(doc, a).err).toBe('');
    expect(cleanF(doc, a, 9)).toEqual({ a: [4, 5, 2, 1, ''], o: { '2': '내 생각' }, at: 9 });
  });
  it('보내기 = 이름 · 번호 없는 칸에 답 + 번호 칸에 「냄」만 · 두 번 못 냄 · 서버 꼴 그대로 읽기', async () => {
    const S = memoryStore(), doc = parseFinal(TXT, 1).doc!; S.set(FINAL_PATH, doc);
    expect(finalOf(S)?.items.length).toBe(5);
    const a = blankF(doc); a.v = [3, 3, 0, 0, '좋았다'];
    await submitF(S as never, '1-6', 2, doc, a, 7);
    const all = S.get<Record<string, { a: unknown[] }>>('surveyF/1-6')!; const k = Object.keys(all);
    expect(k.length).toBe(1); expect(JSON.stringify(all)).not.toMatch(/"(n|num|no|uid)"/); expect(answerPath('1-6', k[0]!)).toContain('surveyF/1-6/');
    expect(S.get(doneFPath('1-6', 2))).toBe(true); expect(isDoneF(S, '1-6', 2)).toBe(true);
    await expect(submitF(S as never, '1-6', 2, doc, a, 8)).rejects.toThrow(/이미/);
    const sm = summaryF(doc, Object.values(all) as never);
    expect(sm[0]).toMatchObject({ n: 1, avg: 3 }); expect(sm[4]).toMatchObject({ texts: ['좋았다'] });
  });
  it('📜 12/1 캠프 배너 = 문항이 있고 아직 안 냄 (문 열림과 상관없음)', async () => {
    const S = memoryStore(); try { localStorage.clear(); } catch { /* 없음 */ } expect(pendingF(S, '1-6', 4)).toBe(false); // 문항 없음
    S.set(FINAL_PATH, { intro: 'x', at: 1, items: [{ k: 's5', q: '가' }] }); expect(pendingF(S, '1-6', 4)).toBe(true);
    S.set(doneFPath('1-6', 4), true); expect(pendingF(S, '1-6', 4)).toBe(false);
  });
});
describe('📜 12/1 12월 설문에 합침 (26 ~ 30 = 마지막 설문 2 · 4 · 5 · 9 · 10번)', () => {
  const doc11 = { intro: 'x', at: 1, items: [
    { k: 's5', q: '가' }, { k: 's5', q: '나' }, { k: 's5', q: '다' }, { k: 's5', q: '라' }, { k: 's5', q: '마' }, { k: 's5', q: '바' },
    { k: 'pick', q: '사', opts: ['1', '2', '기타'], other: 2 }, { k: 'pick', q: '아', opts: ['1', '2'], other: -1 }, { k: 'pick', q: '자', opts: ['p', 'q', 'r'], other: -1 }, { k: 'text', q: '차' }, { k: 'text', q: '카' },
  ] };
  it('붙일 문항 = 원래 2 · 4 · 5 · 9 · 10번 · 답 = 그 번호 자리에만 · 한 번만 · 이미 낸 학생 = 그대로', async () => {
    const { MERGE12, mergedItems, submitMerged } = await import('../src/school/finalSurvey');
    expect([...MERGE12]).toEqual([1, 3, 4, 8, 9]);
    const it = mergedItems(doc11 as never)!; expect(it.map((x) => x.q)).toEqual(['나', '라', '마', '자', '차']);
    expect(mergedItems({ ...doc11, items: doc11.items.slice(0, 5) } as never)).toBeNull();
    const S = memoryStore(); try { localStorage.clear(); } catch { /* 없음 */ }
    await expect(submitMerged(S as never, '1-3', 7, it, [4, null, 3, 1, ''], {}, 5)).rejects.toThrow(/27번|2번/);
    await submitMerged(S as never, '1-3', 7, it, [4, 5, 3, 1, '좋았다'], {}, 5);
    const all = S.get<Record<string, { a: Record<string, unknown>; at: number }>>('surveyF/1-3')!, one = Object.values(all)[0]!;
    expect(Object.keys(all).length).toBe(1); expect(one.a).toEqual({ 1: 4, 3: 5, 4: 3, 8: 1, 9: '좋았다' }); expect(S.get(doneFPath('1-3', 7))).toBe(true);
    await submitMerged(S as never, '1-3', 7, it, [1, 1, 1, 0, ''], {}, 6); expect(Object.keys(S.get<Record<string, unknown>>('surveyF/1-3')!).length).toBe(1); // 두 번째 = 그대로
    // 집계 = 앞서 받은 마지막 설문 응답(11칸)과 한 묶음
    const full = { a: [5, 2, 3, 4, 5, 1, 0, 1, 2, '한 문장', ''], at: 1 }, part = { a: Object.assign([], one.a), at: 2 };
    const sm = summaryF(doc11 as never, [full, { a: one.a as never, at: 3 }]);
    expect(sm[1]).toMatchObject({ n: 2, avg: 3 }); expect(sm[0]).toMatchObject({ n: 1, avg: 5 }); expect(sm[8]).toMatchObject({ n: 2, dist: [0, 1, 1] }); expect(sm[6]!.n).toBe(1); expect(part.a.length).toBe(10);
  });
});
