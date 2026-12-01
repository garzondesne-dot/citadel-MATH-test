// 🏁 반 마무리용 서버 사본 (운영 서버 읽기만 · GET 만 · 쓰기 0) — node tools/ops/class-snap.mjs <토큰 머리 파일> <반> <출력.json>
//   토큰 머리 파일 = 「Authorization: Bearer …」 한 줄 (저장소 밖 비공개 칸 · 값은 찍지 않음)
//   읽는 칸 = 대시보드 · 세특 · 백업에 필요한 반 칸 + 그 반 학생 선물 칸(gifts/s1_{반}_{번호}) · 설문은 익명 칸 그대로
import { readFileSync, writeFileSync } from 'node:fs';
const [hdrFile, cls, out] = process.argv.slice(2);
if (!hdrFile || !cls || !out) { console.log('사용: class-snap.mjs <토큰 머리 파일> <반> <출력.json>'); process.exit(2); }
const DB = 'https://citadel-math-test-c6a9b-default-rtdb.asia-southeast1.firebasedatabase.app';
const [hk, hv] = readFileSync(hdrFile, 'utf8').trim().split(': ');
const get = async (p) => { const r = await fetch(`${DB}/${p}.json`, { headers: { [hk]: hv } }); if (!r.ok) throw new Error(`${p} ${r.status}`); return r.json(); };
const P = [`records/${cls}`, `bonus/${cls}`, `gem/${cls}`, `xp/${cls}`, `cards/${cls}`, `roster/${cls}`, `rosterMask/${cls}`, `accounts/${cls}`, `tester/${cls}`, `held/${cls}`,
  `surveyDone/${cls}`, `surveyA/${cls}`, `surveyF/${cls}`, `surveyFDone/${cls}`, `photo/${cls}`, `quest/${cls}`, `act/${cls}`,
  `school/gate/tally/${cls}`, `school/gate/opened/${cls}`, `school/roster/${cls}`, `school/last/${cls}`, `school/excluded/${cls}`, 'school/features', 'prep/packs', 'prep/addons/castle'];
const snap = {};
for (const p of P) { try { const v = await get(p); if (v != null) snap[p] = v; } catch (e) { console.log('못 읽음', p, String(e.message || e).slice(-3)); } }
const n = cls.split('-')[1], gifts = (await get('gifts?shallow=true').catch(() => null)) || {};
for (const k of Object.keys(gifts)) if (k.startsWith(`s1_${n}_`)) { const v = await get(`gifts/${k}`).catch(() => null); if (v != null) snap[`gifts/${k}`] = v; }
writeFileSync(out, JSON.stringify(snap), { mode: 0o600 });
console.log('사본', Object.keys(snap).length, '칸');
