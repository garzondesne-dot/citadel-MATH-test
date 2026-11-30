// 🥏 알까기 렉 재기 (손발 · 11/30): 18명 한 판 → ① 화면 계산(프레임마다) ② 서버 오가는 양(쓰기 · 받기)
//   npx tsx tools/bench/ak-lag.ts
import { AK, botShot, deal, startAk, stepAk, viewAt, viewRunner, type Ak, type Shot } from '../../src/rest/alkkagi';

const N = 18;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const ids = Array.from({ length: N }, (_, i) => `u${String(i).padStart(2, '0')}`);
let f: Ak = deal({ ...startAk(0), go: 1 }, ids, 0, rnd);
let now = AK.readyMs; f = stepAk(f, null, null, now, rnd)!;
const shots: Record<string, Shot> = {};
let writes = 0, stateBytes = 0, beats = 0, shotWrites = 0;
const frameOld: number[] = [], frameNew: number[] = [];
const run = viewRunner();
for (let b = 0; b < 60; b++) {
  // 학생 발사 (쉬는 시간 끝난 알 · 박자 안 아무 때나)
  for (const u of ids) { const s = f.st[u]; if (!s?.on || s.cd > 0) continue; const x = botShot(f.st, u, 0.25, rnd); if (x) { shots[u] = { ...x, n: s.n + 1 }; writes++; shotWrites++; } }
  // 화면: 60fps × 1초 = 60 프레임
  for (let k = 0; k < 60; k++) {
    const t = f.t0 + (k / 60) * f.bm;
    let a = performance.now(); viewAt(f, t); frameOld.push(performance.now() - a);
    a = performance.now(); run(f, t); frameNew.push(performance.now() - a);
  }
  now = f.t0 + f.bm; const nx = stepAk(f, null, shots, now, rnd); if (!nx) break; f = nx; beats++;
  stateBytes += JSON.stringify(f).length; writes++;
}
const q = (a: number[], p: number) => [...a].sort((x, y) => x - y)[Math.floor(a.length * p)]!.toFixed(3);
console.log(JSON.stringify({
  players: N, beats,
  frame_ms_old_viewAt: { p50: q(frameOld, 0.5), p99: q(frameOld, 0.99) },
  frame_ms_now_viewRunner: { p50: q(frameNew, 0.5), p99: q(frameNew, 0.99) },
  shot_writes_per_s: +(shotWrites / beats).toFixed(2),
  state_bytes_per_beat: Math.round(stateBytes / beats),
  // 폰 18대가 방 전체를 받음 → 쓰기 하나가 18대로 퍼짐
  fanout_msgs_per_s: +(((shotWrites + beats) / beats) * N).toFixed(1),
  down_kb_per_s_all_phones: +((stateBytes / beats) * N / 1024).toFixed(1),
}, null, 1));
