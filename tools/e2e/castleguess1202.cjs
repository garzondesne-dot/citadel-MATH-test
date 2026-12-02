// 🏰 📜 12/2 성채 찍기 막기 A + B (castle.cjs 앞부분 = 팩 올리기 · 진도 6 준비 그대로) · 390 × 844 · 이 기기 저장
//   ① 교사: 준비 → ➕ 추가 팩 → 「📦 팩 올리기」에 eval-1 · eval-2 = 오류 0 · 저장 → 카드 2장 · 같은 id 다시 = 「새 판으로 바꿀까요?」
//   ② 진도 6 → 학생 캠프 성채 시트 = 층 2개(층 순서) → 1층 = no ≤ 6 방 열림 · 👑 잠김 · 2층 = 모두 잠김
//   ③ 03번 방: 소문제 1 틀림 → 틀린 것만 새 숫자(판 1) · 맞힌 것은 잠김 → 다시 공격 = 처치 · 기록 bonus/1-1/3/eval-1/q03
//   ④ 6방 더 처치(기록) → 👑 보스 방 열림 (11방 × 60% = 7) ⑤ 교사 👁 미리 보기 = 같은 방 화면 · 기록 없음
// 사용: npx vite build → npx vite preview --port 4173 → NODE_PATH=$(npm root -g) node tools/e2e/castle.cjs <그림 폴더>
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const SHOTS = process.argv[2] || '.', B = 'http://localhost:4173/', DIR = path.join(__dirname, '../pack-upload/castle');
const E1 = JSON.parse(fs.readFileSync(path.join(DIR, 'eval-1.json'), 'utf8'));
const stab = (v) => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x)); // 키 순서 상관없이
const norm = (t) => String(t).replace(/\s+/g, '').replace(/^\d+[⑴⑵⑶⑷⑸⑹]?/, '');
(async () => {
  const b = await chromium.launch(), errs = [], out = [];
  const ok = (n, c, i = '') => { out.push(`${c ? '✅' : '❌'} ${n}${i ? ` · ${i}` : ''}`); if (!c) errs.push(n); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const t = await ctx.newPage(); t.on('pageerror', (e) => errs.push(String(e)));
  await t.goto(B + '?role=teacher'); await t.evaluate(() => localStorage.clear()); await t.reload(); await t.waitForSelector('.tabs');
  await t.click('.tabs button:has-text("차시 팩")'); await t.click('[data-k="castle-go"]'); await t.waitForSelector('[data-k="addons"]'); // 📦 #22 차시 팩 탭 → 🏰 성채 팩
  const closeTop = async () => { const xs = t.locator('button.x[aria-label="닫기"]:visible'); if (await xs.count()) await xs.last().click().catch(() => {}); else await t.locator('.bg').last().click({ position: { x: 5, y: 5 } }).catch(() => {}); await t.waitForTimeout(250); };
  const toCastle = async () => { if (await t.$('[data-k="addons"]')) return; for (let i = 0; i < 4 && (await t.$('.sheet')); i++) await closeTop(); await t.click('[data-k="castle-go"]'); await t.waitForSelector('[data-k="addons"]'); };
  const openRow = async (id) => { await toCastle(); await t.click(`[data-k="addon-card"][data-id="${id}"]`); await t.waitForSelector('.sheet [data-k="addon-vis"]'); }; // 📦 팩 탭: 층 줄 → 시트
  const over = async (p, w) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) errs.push(`가로 넘침 ${o}px · ${w}`); };
  // ① 올리기
  const up = async (f) => { if (!(await t.$('[data-k="addon-up"]'))) { for (let i = 0; i < 4 && (await t.$('.sheet')); i++) await closeTop(); await t.click('[data-k="castle-go"]'); } await t.click('[data-k="addon-up"]'); /* 📦 #22 올리기 = 성채 시트 → 올리기 시트 */ await t.waitForSelector('[data-k="packup"]'); await t.setInputFiles('[data-k="packfile"]', path.join(DIR, f)); await t.waitForSelector('[data-k="packup"][data-kind="castle"] [data-k="packsum"]'); await t.waitForTimeout(200); };
  for (const f of ['eval-1.json', 'eval-2.json']) {
    await up(f);
    const sum = (await t.textContent('[data-k="packsum"]')).trim(), errN = await t.$$eval('[data-k="packiss"] li.err', (x) => x.length).catch(() => 0);
    ok(`① ${f} 검사 = 오류 0`, /✔ 검사 통과/.test(sum) && errN === 0, sum);
    if (f === 'eval-1.json') { await t.screenshot({ path: `${SHOTS}/castle-1-upload.png` }); await over(t, '올리기'); }
    await t.click('.sheet .btn.pmain'); await t.waitForSelector('.sheet .ok'); ok(`① ${f} 저장`, true, (await t.textContent('.sheet .ok')).trim());
    await closeTop(); await t.waitForTimeout(200);
  }
  await toCastle(); const cards = await t.$$eval('[data-k="addon-card"]', (x) => x.map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
  ok('① 📦 팩 탭 층 줄 2개 (층 순서 · 12방 · 11방 · 처치 n)', cards.length === 2 && /1층.*12방 · 처치 0/.test(cards[0]) && /2층.*11방/.test(cards[1]), cards.join(' | '));
  await openRow('eval-1'); ok('① eval-1~3 = 🗑 지우기 없음(숨김만) · 시트 = 해금 · 미리 보기 · 보임 · 내려받기', (await t.$$('[data-k="addon-del"]')).length === 0 && !!(await t.$('.sheet [data-k="addon-unlock"]')) && !!(await t.$('.sheet [data-k="addon-dl"]'))); await t.screenshot({ path: `${SHOTS}/castle-2b-sheet.png` }); await closeTop(); await t.waitForTimeout(150);
  await t.$eval('[data-k="addons"]', (e) => e.scrollIntoView()); await t.waitForTimeout(150);
  await t.screenshot({ path: `${SHOTS}/castle-2-cards.png` }); await over(t, '카드');
  await up('eval-1.json');
  ok('① 같은 id 다시 = 「새 판으로 바꿀까요?」 · 방 기록 그대로 12', /새 판으로 바꿀까요/.test(await t.textContent('[data-k="castle-replace"]').catch(() => '')) && /12개/.test(await t.textContent('[data-k="castle-replace"]').catch(() => '')) && /새 판으로 바꾸기/.test(await t.textContent('.sheet .btn.pmain')));
  await t.screenshot({ path: `${SHOTS}/castle-3-replace.png` });
  await t.click('.sheet .btn.pmain'); await t.waitForSelector('.sheet .ok'); await closeTop();
  // 👀 숨김 → 다시 보임
  await openRow('eval-2'); await t.click('.sheet [data-k="addon-vis"]'); await t.waitForTimeout(200);
  const hid = await t.evaluate(() => window.__dbGet('prep/addons/castle/eval-2/hide'));
  await t.click('.sheet [data-k="addon-vis"]'); await t.waitForTimeout(200); await closeTop(); await t.waitForTimeout(150);
  ok('① 👀 보임/숨김 스위치 = 서버 hide 칸', hid === true && (await t.evaluate(() => window.__dbGet('prep/addons/castle/eval-2/hide'))) == null);
  // ② 진도 6
  await t.evaluate(() => window.__dbSet('school/last/1-1', { lesson: 'x', no: 6, at: Date.now(), done: true, code: '1' }));
  await t.evaluate(() => window.__dbSet('school/gate/opened/1-1', Date.now())); // ⚡ 📜 12/1 차원문이 열린 반 = 캠프 🏰 성채 입구에서 깨도 ⚡ +1
  const s = await ctx.newPage(); s.on('pageerror', (e) => errs.push(String(e)));
  await s.goto(B); await s.evaluate(() => { localStorage.setItem('citadel-v1-login', JSON.stringify({ cls: '1-1', num: 3 })); }); await s.reload(); await s.waitForSelector('.stage');
  await s.click('button[aria-label="성채"]'); await s.waitForSelector('.sheet .floor');
  const fl = await s.$$eval('.sheet .floor', (x) => x.map((e) => e.getAttribute('data-floor')).filter(Boolean)); // 🌀 차원문 칸(data-floor 없음 · 11/28) 빼고
  ok('② 캠프 성채 시트 = 보이는 층 (층 순서)', fl.join(',') === 'eval-1,eval-2', fl.join(','));
  await s.screenshot({ path: `${SHOTS}/castle-4-camp-sheet.png` });
  await s.click('.sheet .floor[data-floor="eval-1"]'); await s.waitForSelector('[data-k="castle"] [data-room]');
  const rooms = await s.$$eval('[data-k="castle"] [data-room]', (x) => x.map((e) => `${e.getAttribute('data-room')}:${e.getAttribute('data-open')}`));
  ok('② 1층 = no ≤ 6 방 모두 열림 · 👑 q12 잠김 (처치 0 / 7)', rooms.filter((r) => r.endsWith(':1')).length === 11 && rooms.includes('q12:0'), rooms.join(' '));
  await s.screenshot({ path: `${SHOTS}/castle-5-rooms.png` }); await over(s, '방 목록');
  // ③ q03 = 소문제 1 틀림 · 2 맞힘
  const room = E1.rooms.find((r) => r.id === 'q03');
  const findQ = (txt) => { for (const [k, v] of room.vers.entries()) for (const q of v) if (norm(txt).endsWith(norm(q.q).slice(-24))) return { q, k }; return null; };
  const curQ = async () => findQ(await s.$eval('.drun .q2', (e) => e.textContent));
  const pick = async (k) => { await s.click(`.drun .opts .opt >> nth=${k}`); await s.waitForTimeout(150); };
  const pickText = async (tx) => { const os = await s.$$eval('.drun .opts .opt', (x) => x.map((e) => e.textContent.replace(/\s+/g, ''))); const k = os.findIndex((o) => o.includes(String(tx).replace(/\s+/g, ''))); await pick(k < 0 ? 0 : k); };
  const main = async () => { await s.waitForFunction(() => { const x = document.querySelector('.drun button.pmain'); return x && !x.disabled; }, null, { timeout: 15000 }); await s.click('.drun button.pmain'); await s.waitForTimeout(250); };
  // 🏰 📜 12/2 선생님 「A + B」 찍기 막기: q03(고르기 2문항 · 보기 4) = 1번째 · 2번째 다 틀림 → 3번째 맞힘
  const nz = (x) => String(x).replace(/\s+/g, '');
  const findQ0 = (txt) => { for (const q of room.vers[0]) if (norm(txt).endsWith(norm(q.q).slice(-24))) return q; return null; };
  const curQ0 = async () => findQ0(await s.$eval('.drun .q2', (e) => e.textContent));
  const opts = async () => s.$$eval('.drun .opts .opt', (x) => x.map((e) => e.textContent.replace(/\s+/g, '')));
  const wrongOf = async (q) => { const os = await opts(), right = nz(q.ch[Number(q.a)]); return os.findIndex((o) => !o.includes(right)); };
  const rightOf = async (q) => { const os = await opts(), right = nz(q.ch[Number(q.a)]); return os.findIndex((o) => o.includes(right)); };
  const round = async (good) => { for (let i = 0; i < 2; i++) { await s.waitForSelector('.drun .q2', { timeout: 15000 }); const q = await curQ0(); await pick(good ? await rightOf(q) : await wrongOf(q)); await main(); } };
  const g0 = await s.evaluate(() => window.__dbGet('bonus/1-1/3/gate/e') || 0), w0 = await s.evaluate(() => JSON.parse(localStorage.getItem('citadel-v1-me') || sessionStorage.getItem('citadel-v1-me') || '{}').wallet?.gem ?? null);
  await s.click('[data-room="q03"]'); await s.waitForSelector('.drun .q2', { timeout: 10000 });
  const o1 = await opts(); await s.screenshot({ path: `${SHOTS}/cg-1-first.png` });
  ok('A 첫 시도 = 학습지 보기 순서', o1.join('|') === room.vers[0][0].ch.map(nz).join('|') || o1.join('|') === room.vers[0][1].ch.map(nz).join('|'), o1.join(' / '));
  await round(false); await s.waitForTimeout(1500); await main(); await s.waitForSelector('.drun .q2', { timeout: 15000 });
  const q2 = await curQ0(), o2 = await opts(); await s.screenshot({ path: `${SHOTS}/cg-2-second.png` });
  ok('A 2번째 시도 = 같은 문제 · 같은 보기 글 · 자리만 바뀜', !!q2 && o2.slice().sort().join() === q2.ch.map(nz).sort().join() && o2.join('|') !== q2.ch.map(nz).join('|'), `${o2.join(' / ')}`);
  ok('B 2번째 시도 중 = 안내 줄 없음', !(await s.$('[data-k="castle-late-tip"]')));
  await round(false); await s.waitForTimeout(1500); await main(); await s.waitForSelector('.drun .q2', { timeout: 15000 }); await s.waitForTimeout(600);
  const tip = (await s.textContent('[data-k="castle-late-tip"]').catch(() => '')) || '';
  ok('B 2번째 틀린 뒤 = 「다음은 보상 없이 처치예요 · 천천히 풀어 봐요」', /다음은 보상 없이 처치예요 · 천천히 풀어 봐요/.test(tip), tip);
  await s.screenshot({ path: `${SHOTS}/cg-3-tip.png` });
  await round(true);
  await s.waitForSelector('[data-k="castle-res"]', { timeout: 15000 });
  const res = await s.$eval('[data-k="castle-res"]', (e) => ({ c: e.getAttribute('data-clear'), t: e.textContent.replace(/\s+/g, ' ') }));
  const got = await s.$$eval('[data-k="castle-got"] li', (xs) => xs.map((x) => x.textContent.trim())).catch(() => []);
  const rec = await s.evaluate(() => window.__dbGet('bonus/1-1/3/eval-1/q03'));
  ok('B 3번째 맞힘 = 처치 · 「이번엔 보상 없이 처치」 · 💎 · EXP 없음', res.c === '1' && /이번엔 보상 없이 처치/.test(res.t) && !got.length, `${res.t.slice(0, 80)} · got ${got.join(',')}`);
  ok('B 기록 = clear · tries 3 (벌 · 잠금 없음)', rec && rec.clear === true && rec.tries === 3, JSON.stringify(rec));
  const lg = rec && (Array.isArray(rec.lg) ? rec.lg : Object.values(rec.lg || {}));
  ok('풀이 기록 = 제출 3번 · 걸린 초 · 고른 답 · 마지막만 맞음', !!lg && lg.length === 3 && lg.every((x) => typeof x.s === 'number' && typeof x.g === 'string' && x.g.length > 0) && lg.map((x) => x.o).join('') === '001', JSON.stringify(lg));
  ok('B ⚡ 차원문 에너지 = 그대로', (await s.evaluate(() => window.__dbGet('bonus/1-1/3/gate/e') || 0)) === g0, `${g0}`);
  await s.screenshot({ path: `${SHOTS}/cg-4-res.png` });
  console.log(out.join('\n')); console.log(errs.length ? `❌ ${errs.length}\n${errs.join('\n')}` : '✅ 모두 통과'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
