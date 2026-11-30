// 🥏 알까기 렉 재기 · 폰 (손발 11/30): 18명(🤖 17 + 폰 1) · 폰 CPU 4배 느리게(보급형 폰 어림) · 놀이 중 10초
//   rAF 콜백 시간(= 판 계산 + 그리기) · 프레임 간격 · 방 상태가 바뀐 횟수(= 받은 쓰기)
//   NODE_PATH=$(npm root -g) node tools/e2e/ak-lag-phone.cjs [주소]
const { chromium } = require('playwright');
const { testOpen } = require('./_cls.cjs');
const B = process.argv[2] || 'http://localhost:4173/';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const t = await ctx.newPage();
  await t.goto(B + '?role=teacher'); await t.evaluate(() => localStorage.clear()); await t.reload(); await t.waitForSelector('.tp'); await t.evaluate(() => { window.__botSpeed = 1; });
  await testOpen(t, { no: 6, mode: 'remote', bots: 17 }); await t.waitForSelector('[data-k="bots"]');
  const live = await t.evaluate(() => window.__dbGet('school/live'));
  const s = await ctx.newPage();
  await s.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window); window.__fr = []; window.__gap = []; let last = 0;
    window.requestAnimationFrame = (cb) => raf((ts) => { if (last) window.__gap.push(ts - last); last = ts; const a = performance.now(); cb(ts); window.__fr.push(performance.now() - a); });
  });
  await s.goto(`${B}?role=student&room=${live.code}&as=test:3`); await s.waitForTimeout(2500);
  await t.bringToFront(); await t.click('.tact .btn'); await t.waitForTimeout(800);
  await t.click('[data-slot="rest"]'); await t.waitForSelector('.game');
  await t.click('.game:has-text("알까기")'); await t.click('.rbig'); await t.waitForTimeout(800);
  await s.bringToFront(); await s.waitForSelector('[data-k="ak-join"]', { timeout: 10000 }); await s.click('[data-k="ak-join"]');
  await t.bringToFront(); await t.waitForTimeout(4000);
  if (!(await t.$('[data-k="ak-go"]'))) await t.click('[data-slot="rest"]').catch(() => {});
  await t.click('[data-k="ak-go"]', { timeout: 5000 });
  await s.bringToFront(); await s.waitForSelector('[data-k="ak-board"]', { timeout: 15000 }); await s.waitForTimeout(7000);
  const cdp = await ctx.newCDPSession(s);
  const res = {};
  for (const rate of [1, 4]) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    await s.evaluate(() => { window.__fr = []; window.__gap = []; });
    const n0 = await t.evaluate((c) => (window.__dbGet(`rooms/${c}/fun`) || {}).beat, live.code);
    await s.waitForTimeout(10000);
    const n1 = await t.evaluate((c) => (window.__dbGet(`rooms/${c}/fun`) || {}).beat, live.code);
    const m = await s.evaluate(() => { const q = (a, p) => { const x = [...a].sort((u, v) => u - v); return +(x[Math.floor(x.length * p)] || 0).toFixed(2); }; return { frames: window.__fr.length, cb_p50: q(window.__fr, 0.5), cb_p95: q(window.__fr, 0.95), gap_p50: q(window.__gap, 0.5), gap_p95: q(window.__gap, 0.95), fps: +(1000 / (window.__gap.reduce((a, b) => a + b, 0) / Math.max(1, window.__gap.length))).toFixed(1) }; });
    const shots = await t.evaluate(([c, g]) => Object.keys(window.__dbGet(`rooms/${c}/fv/ak${g}`) || {}).length, [live.code, (await t.evaluate((c) => window.__dbGet(`rooms/${c}/fun`), live.code)).g]);
    res[`cpu_x${rate}`] = { ...m, beats: n1 - n0, shooters: shots };
  }
  console.log(JSON.stringify(res, null, 1));
  await b.close();
})();
