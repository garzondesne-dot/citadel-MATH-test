// 🧩 반 기록 채울 방 줄 (🐞 12/21 「대시보드 기록 누락」 ① 열기 경주) — school/recq/{방} = 넣은 시각
//   원인 = 다음 수업을 열면 openLesson 이 school/last/{반} · school/live 를 새 방으로 바로 덮음 → 채우기(fillRecords)가 서버를 기다린 뒤 읽으면 앞 방이 후보에서 빠짐
//   고침 = 덮기 「전에」 그 자리에서(기다림 없이) 앞 방 코드를 이 줄에 넣음 → 채우기가 이 줄도 후보로 봄 · 7일 뒤(학생 폰 보관함 한도와 같음) 지움
//   쓰는 기기 = 수업을 여는 기기(교사 폰 · 교사 로그인 종합실 PC = 규칙상 school 쓰기 가능) · TV 가 닫은 방은 다음 수업을 열 때 여기 들어옴
import type { Store } from '../model/types';

export const RECQ = 'school/recq';
/** 줄에 남겨 두는 때 (늦게 올라온 학생 답을 다시 셈 · 폰 보관함 7일과 같음) */
export const RECQ_KEEP = 7 * 86400e3;
const ok = (c: unknown): c is string => typeof c === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(c);
export const recqPath = (code: string) => `${RECQ}/${code}`;
/** 방 하나 넣기 (이미 있으면 그대로) */
export function queueFill(S: Store, code: string | null | undefined): void {
  if (!ok(code) || S.get(recqPath(code))) return;
  S.set(recqPath(code), S.now());
}
/** 📌 덮기 전에 부름: 그 반 마지막 수업 방 · 지금 열린 수업 방(새 방 빼고) → 줄에 넣음 (기다림 없음 = 거울 값 그대로) */
export function queuePrev(S: Store, cls: string, next?: string): string[] {
  const out: string[] = [];
  const last = S.get<{ code?: string }>(`school/last/${cls}`)?.code, live = S.get<{ code?: string; test?: boolean }>('school/live');
  for (const c of [last, live && !live.test ? live.code : null]) if (ok(c) && c !== next && !out.includes(c)) out.push(c);
  out.forEach((c) => queueFill(S, c));
  return out;
}
