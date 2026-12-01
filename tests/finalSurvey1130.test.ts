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
