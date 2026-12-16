// 📝 #127 세특 초안 = 생기부 낱말: 함수 하나 seteukDraft · 정식 #126 과 같은 문장(기준값 tests/fixtures/memo126.json = 정식 dda3360 memoParts 출력)
//   금지 낱말 0개(상수 SETEUK_BAN) · 순서(참여 → 이해 → 협력 → 오류 수정 → 자기주도 → 성찰) · 본문 최대 6문장 · 500자 · 문장 끝 -함 · -임 · -보임 · 남는 문장 = 더 보기
import { describe, expect, it } from 'vitest';
import fixture from './fixtures/memo126.json';
import { MIS, SETEUK_BAN, seteukDraft, seteukName, type SeteukIn } from '../src/school/seteuk';
import { josa } from '../src/board/josa';
import { memoParts, fakeClass } from '../src/school/dash';
import { CLASSES } from '../src/school/school';
import { memoryStore } from '../src/store/device';
import { ALL, toSheet, view } from '../src/school/views';

const ORDER = [['참여'], ['이해', '성취기준', '형성평가'], ['협력', '친구'], ['바로잡음', '고쳐 씀', '서술함', '단서'], ['단원 평가', '반복 연습', '오답', '기호와 개념', '기호의 뜻'], ['성찰']];
const stage = (t: string) => (t.includes('성찰') ? 5 : ORDER.findIndex((ws) => ws.some((w) => t.includes(w))));
const END = /(함|임|보임|씀|음)(\(.+\))?$/;

describe('세특 초안 (#127)', () => {
  it('정식 #126 과 같은 기록 = 같은 초안 (본문 · 더 보기 글자까지 · 📝 12/16 「을(를)」 자리표시만 받침대로)', () => {
    const fix = (t: string) => t.replace(/초기에 (.+?)을\(를\) 혼동/g, (_, w: string) => `초기에 ${josa(w, '을/를')} 혼동`);
    for (const c of fixture.cases) expect(seteukDraft(c.in as SeteukIn)).toEqual({ main: fix(c.out.main), more: c.out.more.map(fix) });
  });
  it('오개념 문구 = 정식 사전 그대로', () => {
    for (const [k, v] of Object.entries(fixture.misCodes)) expect(MIS[k]?.seteuk).toBe((v as { seteuk: string }).seteuk);
  });
  it('8반 모든 학생: 금지 낱말 0 · 순서 · 6문장 · 500자 · 문장 끝', () => {
    const S = memoryStore();
    let n = 0;
    for (const c of CLASSES) for (const s of fakeClass(S, c).studs) {
      const { main, more } = memoParts(s), all = `${main} ${more.join(' ')}`, sent = main.replace(/\.$/, '').split('. ');
      expect(SETEUK_BAN.filter((w) => all.includes(w)), `${c} ${s.n}`).toEqual([]);
      expect(sent.length).toBeLessThanOrEqual(6); expect(sent.length).toBeGreaterThanOrEqual(s.went ? 3 : 1);
      expect(main.length).toBeLessThanOrEqual(500);
      if (s.went) { expect(sent.every((t) => END.test(t)), main).toBe(true); const st = sent.map(stage); expect(st.every((x, i) => x >= 0 && (i === 0 || x >= st[i - 1]!)), `${st}`).toBe(true); expect(sent[0]!.startsWith('모둠 협동학습 형태의 수학 수업')).toBe(true); }
      n++;
    }
    expect(n).toBe(120);
  });
  it('대시보드 「세특 메모」 · 엑셀 세특 시트 = 같은 함수 (초안 · 더 보기 열)', () => {
    const S = memoryStore(), v = view(S, '1-3', 'memo'), sh = toSheet(v), s0 = fakeClass(S, '1-3').studs[0]!;
    expect(v.memos?.[0]?.text).toBe(memoParts(s0).main);
    expect(sh.rows[0]).toEqual(['반', '번호', '이름', '세특 초안', '더 보기']);
    expect(sh.rows[1]?.[3]).toBe(memoParts(s0).main);
    expect(toSheet(view(S, ALL, 'memo')).rows.flat().join(' ')).not.toMatch(new RegExp(SETEUK_BAN.join('|')));
  });
  // 📝 12/16 머리 🔨 (선생님 정식 b256 엑셀 「세특 메모」 91명): 조사 자리표시 · 학습지 꼬리표 · 큰 횟수
  it('조사 자리표시 0 · 받침대로 (따옴표 · 괄호 · 숫자 · 영문 끝)', () => {
    expect(josa('구분', '을/를')).toBe('구분을');
    expect(josa("'집합의 뜻 · 포함 관계'", '과/와')).toBe("'집합의 뜻 · 포함 관계'와");
    expect(josa("'부분집합'", '과/와')).toBe("'부분집합'과");
    expect(josa('집합 사이의 기호(⊂)', '을/를')).toBe('집합 사이의 기호(⊂)를');
    expect(josa('A', '과/와')).toBe('A와'); expect(josa('n', '을/를')).toBe('n을'); expect(josa('2', '을/를')).toBe('2를'); expect(josa('3', '을/를')).toBe('3을');
    const big: SeteukIn = { went: 3, heldN: 3, mis: Object.fromEntries(Object.keys(MIS).map((k) => [k, [3, 1]])), std: { a: [9, 10], b: [8, 10] }, fixed: 2 };
    for (const k of Object.keys(MIS)) { const d = seteukDraft({ ...big, mis: { [k]: [3, 1] } }, (id) => (id === 'a' ? '집합의 뜻 · 포함 관계' : '부분집합')); const all = [d.main, ...d.more].join(' ');
      expect(all).not.toMatch(/\((을|를|과|와)\)/); expect(all).toContain("'집합의 뜻 · 포함 관계'와 '부분집합' 성취기준"); }
  });
  it('개념 이름 = 학습지 꼬리표 없이 (STEP · 예제 · 이모지 0)', () => {
    expect(seteukName('STEP 2 · 수를 문자로 나타내기')).toBe('수를 문자로 나타내기');
    expect(seteukName('√2 는 유리수가 아니다 (예제 2)')).toBe('√2 는 유리수가 아님');
    expect(seteukName('🔭 생각 넓히기 — 세 조건')).toBe('세 조건');
    expect(seteukName('꼭 기억할 두 가지 · 서로 같은 집합')).toBe('서로 같은 집합');
    expect(seteukName('➕ 개념 플러스 · 📐 사각형의 포함 관계')).toBe('사각형의 포함 관계');
    expect(seteukName('합집합의 원소의 개수 · 이런 표현도')).toBe('합집합의 원소의 개수');
    expect(seteukName('집합 한 장 정리 (중단원 마무리)')).toBe('집합 한 장 정리');
    expect(seteukName('📝 오늘 정리')).toBe('');
    expect(seteukName('부분집합')).toBe('부분집합');
    for (const raw of ['STEP 2 · 수를 문자로 나타내기', '√2 는 유리수가 아니다 (예제 2)', '🔭 생각 넓히기 — 세 조건', '꼭 기억할 두 가지 · 서로 같은 집합', '📝 오늘 정리']) {
      const d = seteukDraft({ went: 2, heldN: 2, conc: { x: { name: raw, ok: 5, total: 5 } } }); const all = [d.main, ...d.more].join(' ');
      expect(all).not.toMatch(/STEP|예제|생각 넓히기|꼭 기억할|오늘 정리|\p{Extended_Pictographic}/u);
    }
  });
  it('큰 횟수(30 넘음) = 숫자 대신 꾸준히 · 30 이하 = 숫자 그대로', () => {
    const d = seteukDraft({ went: 3, heldN: 3, tryEval: 184, cards: 54, trySet: 40, noteDone: 31, fixed: 35, photoRev: 33 }); const all = [d.main, ...d.more].join(' ');
    expect(all).not.toMatch(/\d{2,}\s*(회|개|문항)/); expect(all).toContain('꾸준히');
    expect(all).not.toMatch(/(3[1-9]|[4-9]\d|\d{3,})/);
    const s2 = seteukDraft({ went: 3, heldN: 3, tryEval: 30, cards: 12 }); const a2 = [s2.main, ...s2.more].join(' ');
    expect(a2).toContain('30회 도전'); expect(a2).toContain('12회 완료');
  });
  it('기록 없음 = 그대로', () => { expect(seteukDraft({ went: 0 })).toEqual({ main: '저장된 수업 기록이 없음.', more: [] }); });
});
