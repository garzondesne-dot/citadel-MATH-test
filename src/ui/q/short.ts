import type { Question } from '../../model/types';
// 채점표의 「문제 짧게」 = 묻는 부분만(「… 일 때」 앞 조건 · (n) 번호 · 끝의 「~을 모두 고르시오」 꼴 뺌) · 넘치면 표가 … 으로 줄임
//   일반 몬스터 · 형성평가 · 소레이드가 같이 씀 · 예시는 tests/short.test.ts
import { SUBJ } from '../../engine/subject';
const plain = (t: string) => (SUBJ.rich ? SUBJ.rich.plain(t) : t);
export function shortQ(x: Question): string {
  const s = shortRaw(x);
  const noFig = SUBJ.rich ? SUBJ.rich.parts(s).map((p) => ('text' in p ? p.text : ' ')).join('').replace(/\s+/g, ' ') : s; // 글 안 그림 빼기
  return plain(noFig).trim() || plain(s);
}
function shortRaw(x: Question): string {
  if (x.type === 'blanks') return `${x.items[0]?.left ?? ''} □ ${x.items[0]?.right ?? ''}`.trim();
  const t = x.question.replace(/^\s*\(\d+\)\s*/, '').replace(/^\d+\.\s*/, '');
  const cut = [' 일 때, ', ' 일 때 ', '에 대하여 '].map((m) => { const k = t.lastIndexOf(m); return k > 0 ? k + m.length : -1; }).reduce((a, b) => Math.max(a, b), -1);
  const ask = cut > 0 ? t.slice(cut) : t, head = ask.replace(/\s+(의|을|를|은|는)(\s.*|\?)?$/, '');
  return head.length >= 2 ? head : ask;
}
// 화면 점검 #12: 묻는 부분이 모두 같으면(「p 는 q 이기 위한 무슨 조건인가?」 ×n) 어느 소문제인지 모름 → 겹치는 줄만 「… 일 때」 앞 조건으로
function condRaw(x: Question): string {
  if (x.type === 'blanks') return '';
  const t = x.question.replace(/^\s*\(\d+\)\s*/, '').replace(/^\d+\.\s*/, '');
  const at = [' 일 때, ', ' 일 때 ', '에 대하여 '].map((m) => t.lastIndexOf(m)).reduce((a, b) => Math.max(a, b), -1);
  return at > 0 ? t.slice(0, at).trim() : '';
}
export function shortQs(xs: Question[]): string[] {
  const out = xs.map(shortQ), n = new Map<string, number>();
  out.forEach((s) => n.set(s, (n.get(s) ?? 0) + 1));
  return out.map((s, i) => {
    if ((n.get(s) ?? 0) < 2) return s;
    const c = condRaw(xs[i]!);
    return c ? plain(c).trim() || s : s;
  });
}
