// 🔄 새로 고침 전에 보관함 비우기 (🐞 12/21 ⑥) — 새 판 저절로 새로 고침 · 선생님 「새로 고침 보내기」
//   보관함에 줄이 있으면 서버로 보내 보고(최대 8초) 그다음 새로 고침 · 다 못 보내도 줄은 폰 저장 칸에 남음(다음에 다시)
import type { Store } from '../model/types';
type OB = { count(): number; flush(ms?: number): Promise<number> };
let busy = false;
/** 보관함이 빌 때까지 기다림 (ms 넘으면 그냥) → 남은 줄 수 */
export async function flushBefore(S: Store, ms = 8000): Promise<number> {
  const ob = (S as Store & { outbox?: OB }).outbox;
  if (!ob || !ob.count()) return 0;
  try { return await Promise.race([ob.flush(ms), new Promise<number>((r) => setTimeout(() => r(ob.count()), ms + 500))]); } catch { return ob.count(); }
}
/** 비운 뒤 새로 고침 (여러 번 불러도 한 번) */
export async function reloadSafe(S: Store, go: () => void, ms = 8000): Promise<void> {
  if (busy) return; busy = true;
  try { await flushBefore(S, ms); } finally { go(); }
}
export const _resetReload = () => { busy = false; };
