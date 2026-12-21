// 📮 보관함 보내기 · 다시 보내기 (🐞 12/21 server.ts 에서 떼어 냄 = 서버 없이 시험) — 뜻은 #81 B 그대로
//   보내기 = 서버 확인 → 줄 지움 · 다시 보내기 = 그 경로 서버 값을 먼저 받고(못 받으면 다음에) 세 갈래 합치기
//   🐞 12/21 ③ 수업 방 답 칸(isRoomRaw) = 합치지 않음: 서버에 없으면 보냄 · 같으면 지움 · 다르면 서버 그대로(다른 기기가 먼저 씀)
import { deepEq, incMark, isRoomRaw, merge3, txFn, type OutItem, type Outbox } from './outbox';

/** 서버 쪽 (Firebase 또는 시험용 가짜) — 모두 약속 · 막히면 reject (code 에 PERMISSION_DENIED) */
export interface Remote {
  set(path: string, v: unknown): Promise<void>;
  get(path: string): Promise<unknown>;
  /** 더하기 + 표시 칸을 한 번에 */
  inc(path: string, n: number, mark: string): Promise<void>;
  tx(path: string, fn: (cur: unknown) => unknown): Promise<boolean>;
}
export interface RunOpts { who(): string | null; /** 보내도 되는 때 (로그인 학생 · 연결됨) */ ready(): boolean; /** 서버 값 받기 기다림 ms */ getMs?: number; /** 규칙이 막은 줄 알림 (줄은 못 보낸 줄 칸으로 옮김) */ denied?(it: OutItem, e: unknown): void }
export const permDenied = (e: unknown) => /permission|PERMISSION_DENIED/i.test(String((e as { code?: string })?.code || e));
const split = (p: string) => p.split('/').filter(Boolean);

export function makeRunner(box: Outbox, r: Remote, o: RunOpts) {
  const flying = new Set<string>(); // 이번 세션에 보낸 뒤 확인을 기다리는 줄 (SDK 가 스스로 다시 보냄 → 다시 보내기에서 뺌)
  // 🐞 12/21 ④ 규칙이 막은 줄 = 지우지 않음 → 못 보낸 줄 칸(이 폰 · 최근 100줄) · 화면 「⚠ 아직 안 보냄」 · 교사 pend 에 셈
  const deny = (id: string, e: unknown) => { const it = box.list().find((x) => x.id === id); console.warn('보관함: 규칙이 막음 → 못 보낸 줄 칸', it?.path); if (it) { o.denied?.(it, e); box.fail(id, 'denied'); } };
  const sendQ = (id: string, path: string, v: unknown) => {
    flying.add(id);
    return r.set(split(path).join('/'), v).then(() => { flying.delete(id); box.done(id); return true; }, (e) => { flying.delete(id); if (permDenied(e)) deny(id, e); return false; });
  };
  const sendInc = (id: string, path: string, n: number, mark: string) => {
    flying.add(id);
    return r.inc(split(path).join('/'), n, mark).then(() => { flying.delete(id); box.done(id); return true; }, (e) => { flying.delete(id); if (permDenied(e)) deny(id, e); return false; });
  };
  const sendTx = (id: string, path: string, v: unknown, kind: string) => {
    const fn = txFn(kind); if (!fn) { box.done(id); return Promise.resolve(true); }
    flying.add(id);
    return r.tx(split(path).join('/'), (cur) => fn(cur ?? null, v)).then((ok) => { flying.delete(id); if (ok) box.done(id); return ok; }, (e) => { flying.delete(id); if (permDenied(e)) deny(id, e); return false; });
  };
  const ms = o.getMs ?? 8000;
  /** 서버 값 받기 → { v } · 시간 넘음 = null · 막힘 = 'deny' */
  const peek = async (path: string): Promise<{ v: unknown } | null | 'deny'> => {
    try { const got = await Promise.race([r.get(path).then((v) => ({ v })), new Promise<null>((res) => setTimeout(() => res(null), ms))]); return got; } catch (e) { return permDenied(e) ? 'deny' : null; }
  };
  let replaying = false;
  async function replay() {
    const who = o.who(); if (replaying || !who || !o.ready()) return;
    replaying = true;
    try {
      for (const it of box.list(who)) {
        if (flying.has(it.id)) continue;
        if (it.tx) { if (!(await sendTx(it.id, it.path, it.v, it.tx))) break; continue; }
        if (it.inc) {
          const mark = incMark(it.path, it.id); if (!mark) { box.done(it.id); continue; }
          const m = await peek(mark); if (m === null) break; if (m === 'deny') { deny(it.id, 'PERMISSION_DENIED'); continue; }
          if (m.v) { box.done(it.id); continue; }
          if (!(await sendInc(it.id, it.path, it.inc, mark))) break;
          continue;
        }
        const g = await peek(it.path); if (g === null) break; if (g === 'deny') { deny(it.id, 'PERMISSION_DENIED'); continue; }
        const s = g.v;
        if (deepEq(s, it.v)) { box.done(it.id); continue; } // 이미 올라가 있음
        if (isRoomRaw(it.path)) { if (s !== null && s !== undefined) { box.done(it.id); continue; } if (!(await sendQ(it.id, it.path, it.v))) break; continue; } // 🐞 12/21 ③ 답 칸 = 서버에 있으면 서버 그대로
        let out = merge3(s, it.base, it.v);
        if (/^records\/[^/]+\/[^/]+\/[^/]+$/.test(it.path) && s && it.v) { const { mergeRow } = await import('../school/records'); out = mergeRow(s as never, it.v as never); } // 수업 기록 = 더 좋은 쪽 (#39 와 같은 합치기)
        if (deepEq(out, s)) { box.done(it.id); continue; }
        if (!(await sendQ(it.id, it.path, out))) break;
      }
    } finally { replaying = false; }
  }
  return { sendQ, sendInc, sendTx, replay, flying };
}
