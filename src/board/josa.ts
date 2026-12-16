// 🔤 조사 붙이기 (#70 · {기사단} 이(가) · 과(와) · 을(를) · 은(는) · 에게) — 마지막 글자 받침으로 고름 · 한글이 아니면 앞 것(이 · 과 · 을 · 은)
//   📝 12/16 세특: 끝의 따옴표 · 닫는 괄호 묶음 · 공백은 건너뛰고 그 앞 글자로 · 숫자 = 읽는 소리(일 · 삼 … = 받침 · 이 · 사 · 오 · 구 = 없음) · 영문 = 끝 소리 받침(b c k l m n p t) · 기호만 = 앞 것
export type Josa = '이/가' | '과/와' | '을/를' | '은/는' | '이다/다';
const DIGIT_HAS = [true, true, false, true, false, false, true, true, true, false]; // 영 일 이 삼 사 오 육 칠 팔 구
/** 받침이 있는 소리로 끝나나 (모르면 true = 앞 것) */
export function hasBatchim(word: string): boolean {
  let w = String(word).trim();
  for (let i = 0; i < 8; i++) { // 끝 따옴표 · 괄호 묶음 걷기
    const t = w.replace(/[\s'"‘’“”「」『』》〉]+$/u, '').replace(/\s*[(（[][^()（）[\]]*[)）\]]$/u, '');
    if (t === w) break; w = t;
  }
  const ch = w.slice(-1), c = ch.charCodeAt(0);
  if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28 !== 0;
  if (/[0-9]/.test(ch)) return DIGIT_HAS[Number(ch)] as boolean;
  if (/[a-z]/i.test(ch)) return /[bcklmnpt]/i.test(ch);
  return true;
}
export function josa(word: string, j: Josa): string {
  const w = String(word).trim();
  const [a, b] = j.split('/') as [string, string];
  return `${w}${hasBatchim(w) ? a : b}`;
}
