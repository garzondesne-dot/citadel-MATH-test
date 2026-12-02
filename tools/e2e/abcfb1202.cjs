// 🌀 12/2 세트 A·B·C 오답 피드백 (q1202-08) — 이 기기 저장 · 폰 390 × 844 · 배율 2
//   학생 1-1 3번 기록: 2차시 조건제시법 칸 = 넘어짐(x) · 5차시 차집합 칸 = 고쳐 맞힘(f) → A세트 1 · 4 · 5번 틀림 (⑥ 11 · ⑦ 14차시 서버 팩 = 단위 시험)
//   → 틀린 번호마다 「이 문제 = 개념 · 차시」 · 💡 힌트 · 📒 내 기록 (고침 · 넘어짐 · 처음) · 정답 안 보임 · 바로 가기 단추 없음
//   → 새로 고침(✋ 확인 기다림 카드)에도 같은 피드백 · TV 에는 없음
//   NODE_PATH=$(npm root -g) node tools/e2e/abcfb1202.cjs <그림 폴더> [주소]
const { chromium } = require('playwright');
const fs = require('fs');
const SHOTS = process.argv[2] || '.', B = process.argv[3] || 'http://localhost:4173/';
const K = { A: '1234123', B: '2222222', C: '3412341' };
fs.mkdirSync(SHOTS, { recursive: true });
(async () => {
  const b = await chromium.launch(), errs = [], ok = (t, c, d = '') => { console.log(`${c ? '✅' : '❌'} ${t}${d ? ` · ${d}` : ''}`); if (!c) errs.push(t); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { try { localStorage.setItem('atb-e2e-nointro', '1'); for (const w of ['me', 'teacher', '1-1|3']) localStorage.setItem(`citadel-exam-cut|${w}|2026-12-10`, '1'); } catch { /* */ } });
  const txt = async (p, s) => ((await p.textContent(s).catch(() => '')) || '').replace(/\s+/g, ' ').trim();
  const t = await ctx.newPage(); t.on('pageerror', (e) => errs.push('교사 ' + e)); t.on('dialog', (d) => d.accept());
  await t.goto(B + '?role=teacher'); await t.evaluate(() => localStorage.clear()); await t.reload(); await t.waitForSelector('.tabs');
  await t.evaluate((k) => {
    window.__dbSet('school/abc/key', k); window.__dbSet('held/1-1/set-06', true);
    window.__dbSet('records/1-1/3/set-05', { at: Date.UTC(2026, 10, 3, 2), code: 'X', no: 5, mons: { m1: 'o', m2: 'o', m3: 'f', m5: 'o' } });
    window.__dbSet('records/1-1/3/set-02', { at: Date.UTC(2026, 9, 20, 2), code: 'Y', no: 2, mons: { m1: 'x', m2: 'o', m3: 'o', m4: 'o' } });
  }, K);
  await t.reload(); await t.waitForSelector('.tabs');
  await t.click('[data-k="cls-row"] [data-cls="1-1"]'); await t.waitForSelector('.pk3 [data-no="0"]');
  await t.click('.pk3 [data-no="0"]'); await t.click('[data-k="open-go"]'); await t.click('[data-k="open-yes"]'); await t.waitForTimeout(800);
  const live = await t.evaluate(() => window.__dbGet('school/live'));
  const s = await ctx.newPage(); s.on('pageerror', (e) => errs.push('학생 ' + e));
  await s.goto(`${B}?role=student&room=${live.code}&as=1-1:3`); await s.waitForTimeout(2000);
  const tv = await ctx.newPage(); await tv.setViewportSize({ width: 1280, height: 720 }); tv.on('pageerror', (e) => errs.push('TV ' + e));
  await tv.goto(`${B}?role=hall&room=${live.code}`); await tv.waitForTimeout(1500);
  await t.bringToFront(); await t.waitForSelector('.tact .btn:not([disabled])', { timeout: 10000 }); await t.click('.tact .btn'); await t.waitForTimeout(1200);
  await t.click('[data-k="main"]'); await t.waitForTimeout(800);
  await s.bringToFront(); await s.waitForSelector('[data-k="abc-paper"]', { timeout: 8000 });
  const ans = [...K.A].map(Number); for (const i of [0, 3, 4]) ans[i] = (ans[i] % 4) + 1; // 1 · 4 · 5번 일부러 틀림
  const rows = await s.$$('[data-k="abc-row"]'); for (let i = 0; i < rows.length; i++) await (await rows[i].$(`[data-k="abc-opt"][data-v="${ans[i]}"]`)).click();
  for (let i = 0; i < 2; i++) { await s.click('.ab .bact button, .ab button.pmain'); await s.waitForTimeout(300); }
  await s.waitForSelector('[data-k="abc-fb"]', { timeout: 6000 }).catch(() => {});
  const cards = async () => s.$$eval('[data-k="abc-fb"]', (x) => x.map((e) => ({ n: e.dataset.n, mine: e.dataset.mine, t: e.textContent.replace(/\s+/g, ' ').trim() })));
  const c1 = await cards();
  ok('틀린 번호 1 · 4 · 5 = 카드 3장', c1.map((c) => c.n).join() === '1,4,5', c1.map((c) => c.n).join());
  ok('1번 = x축 대칭이동 · 도형의 이동(1학기) · 처음 보는 자리', /이 문제 = x축 대칭이동 · 도형의 이동\(1학기\)/.test(c1[0]?.t) && c1[0]?.mine === 'none' && /처음 보는 자리예요/.test(c1[0]?.t), c1[0]?.t);
  ok('4번 = 원소와 집합(약수) · 2차시 · 이번에 일어나 봐요', /원소와 집합\(약수\) · 2차시/.test(c1[1]?.t) && c1[1]?.mine === 'trip' && /이번에 일어나 봐요/.test(c1[1]?.t), c1[1]?.t);
  ok('5번 = 차집합 · 5차시 · 넘어졌다가 다시 맞혔어요', /차집합 · 5차시/.test(c1[2]?.t) && c1[2]?.mine === 'fixed' && /다시 맞혔어요/.test(c1[2]?.t), c1[2]?.t);
  ok('💡 힌트 3줄 · 정답 · 보기 번호 안 보임', (await s.$$('[data-k="abc-hint"]')).length === 3 && !/[①②③④]|정답은 /.test(c1.map((c) => c.t).join(' ')));
  ok('바로 가기 단추 없음 (카드 안 단추 0)', (await s.$$('[data-k="abc-fb"] button')).length === 0);
  const fit = await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('[data-k="abc-fb"] *')].every((e) => e.getBoundingClientRect().right <= innerWidth + 0.5));
  ok('390 가로 넘침 0', fit);
  await s.screenshot({ path: `${SHOTS}/fb-1-result.png`, fullPage: true });
  await s.setViewportSize({ width: 360, height: 740 }); await s.waitForTimeout(300);
  ok('360 가로 넘침 0', await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await s.screenshot({ path: `${SHOTS}/fb-1-result-360.png`, fullPage: true });
  await s.setViewportSize({ width: 390, height: 844 });
  await s.reload(); await s.waitForTimeout(3000);
  const c2 = await cards();
  ok('새로 고침(✋ 확인 기다림) = 같은 피드백 3장', !!(await s.$('[data-k="abc-wait"]')) && c2.map((c) => `${c.n}${c.mine}`).join() === '1none,4trip,5fixed', c2.map((c) => `${c.n}${c.mine}`).join());
  await s.screenshot({ path: `${SHOTS}/fb-2-wait.png`, fullPage: true });
  await tv.bringToFront(); await tv.waitForTimeout(800);
  ok('TV = 피드백 · 힌트 글 없음', !(await tv.$('[data-k="abc-fb"]')) && !/힌트를 따라가|이 문제 =/.test(await txt(tv, 'body')));
  console.log(errs.length ? `❌ ${errs.length}\n${errs.join('\n')}` : '✅ 모두 통과'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
