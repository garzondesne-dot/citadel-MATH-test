// 🏰 축제 디펜스 다듬기 확인 (🔨 #2 · 12/6) — 지도 5개 TV 그림 · 손맛(알림 · 흔들림 · 멈춤 · 떨어짐) · 폰 320px 퀴즈 긴 보기 · 느린 폰(CPU 4배 느리게) 프레임
//   NODE_PATH=$(npm root -g) node tools/e2e/td2look.cjs <그림 폴더> [주소]
const { chromium } = require('playwright');
const { testOpen } = require('./_cls.cjs');
const SHOTS = process.argv[2] || '.', B = process.argv[3] || 'http://localhost:4173/', SPEED = 3;
(async () => {
  const b = await chromium.launch(), errs = [], ok = (t, c, d = '') => { console.log(`${c ? '✅' : '❌'} ${t}${d ? ` · ${d}` : ''}`); if (!c) errs.push(t); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); await ctx.addInitScript((sp) => { window.__TD_SPEED = sp; }, SPEED);
  const t = await ctx.newPage(); t.on('pageerror', (e) => errs.push('리모컨 ' + e));
  await t.goto(B + '?role=teacher'); await t.evaluate(() => localStorage.clear()); await t.reload(); await t.waitForSelector('.tp');
  await testOpen(t, { no: 6, mode: 'remote', bots: 12 }); await t.waitForSelector('[data-k="bots"]');
  const live = await t.evaluate(() => window.__dbGet('school/live')), FP = `rooms/${live.code}/fun`;
  const ph = await b.newPage({ viewport: { width: 320, height: 640 }, deviceScaleFactor: 2 }); await ph.addInitScript((sp) => { window.__TD_SPEED = sp; }, SPEED); ph.on('pageerror', (e) => errs.push('폰 ' + e));
  // (폰은 다른 창 = 같은 이 기기 저장을 못 봄 → 같은 ctx 로)
  const s = await ctx.newPage(); await s.setViewportSize({ width: 320, height: 640 }); s.on('pageerror', (e) => errs.push('폰 ' + e)); await ph.close();
  await s.goto(`${B}?role=student&room=${live.code}&as=${live.cls === 'test' ? 'test' : live.cls}:3`);
  const tv = await ctx.newPage(); await tv.setViewportSize({ width: 1280, height: 720 }); tv.on('pageerror', (e) => errs.push('TV ' + e)); await tv.goto(`${B}?role=hall&room=${live.code}`); await tv.waitForTimeout(2500);
  await t.bringToFront(); await t.click('.tact .btn'); await t.waitForTimeout(800); await t.click('[data-slot="rest"]'); await t.waitForSelector('.game'); await t.click('.game:has-text("디펜스")'); await t.click('.rbig'); await t.waitForTimeout(500);
  const fun = () => t.evaluate((p) => window.__dbGet(p), FP), tdl = (g) => t.evaluate((p) => window.__dbGet(p), `rooms/${live.code}/tdl/${g}`);
  const waitT = async (g, sec, k) => { for (let i = 0; i < 600; i++) { const L = await tdl(g); if (L && L.t >= sec && (!k || L.k === k)) return L; await t.waitForTimeout(200); } return null; };
  const waitPlay = async () => { for (let i = 0; i < 100; i++) { const f = await fun(); if (f?.phase === 'play') return f; await t.waitForTimeout(300); } return null; };
  // ── 지도 1: 손맛 · 폰 ──
  let f = await waitPlay(); ok('판 시작', !!f);
  await waitT(f.g, 10.2); await tv.bringToFront(); await tv.waitForTimeout(150);
  ok('🌊 웨이브 시작 알림 (TV 가운데 큰 글자)', /웨이브 1/.test(await tv.textContent('.bn').catch(() => '')));
  await tv.screenshot({ path: `${SHOTS}/look-wave-banner.png` });
  // 폰 느리게 (CPU 4배) → 프레임 재기
  await s.bringToFront(); const cdp = await ctx.newCDPSession(s); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const fps = await s.evaluate(() => new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else ok(Math.round(n / ((performance.now() - t0) / 1000))); }; requestAnimationFrame(f); }));
  ok('느린 폰(CPU 4배) 반짝 화면 30fps 넘음', fps >= 30, `${fps}fps`); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await s.screenshot({ path: `${SHOTS}/look-phone-320.png` });
  // 퀴즈 1 = 가장 긴 보기로 바꿔 폰 320px 잘림 확인
  await t.evaluate((p) => { const f = window.__dbGet(p); f.qz[0] = { k: 'cm', q: '우리 몸에서 가장 단단한 곳은? (아주 긴 문제 글이 두 줄이 되어도 괜찮은지)', c: ['치아 겉면(법랑질)', '아프리카코끼리', '진공(우주)'], a: 0 }; window.__dbSet(p, f); }, FP);
  await waitT(f.g, 50.5, 'quiz'); await s.bringToFront(); await s.waitForSelector('.quiz .opt', { timeout: 10000 }).catch(() => {});
  const clip = await s.$$eval('.quiz .opt', (bs) => bs.map((b) => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= innerWidth + 0.5));
  ok('폰 320px 퀴즈 긴 보기 잘림 없음', clip.length === 3 && clip.every(Boolean), JSON.stringify(clip)); await s.screenshot({ path: `${SHOTS}/look-phone-quiz-320.png` });
  await tv.bringToFront(); await tv.waitForTimeout(200); await tv.screenshot({ path: `${SHOTS}/look-tv-quiz.png` });
  await waitT(f.g, 66, 'wave'); await tv.bringToFront(); await tv.waitForTimeout(1500);
  const st = await tv.$eval('.td2 .tick', (e) => ({ ...e.dataset }));
  ok('손맛: 짧은 멈춤 · 떨어지는 보급(🧱) 있었음', +st.stops >= 1 && +st.drops >= 1, JSON.stringify(st));
  // 성 위험 경고 = 성 25 로 만들어 봄 (TV 계산을 직접 못 바꾸니 = 폰 · TV 모두 tdl 을 따름 → 화면 시험은 보스까지 기다림 대신 생략 가능) → 보스 웨이브로 건너뜀
  // ── 지도 2 ~ 5: 그림만 (길 대비 · 글자) ──
  for (let i = 1; i < 5; i++) {
    const cur = await fun(), maps = ['forest', 'volcano', 'ice', 'desert', 'crypt'];
    await t.evaluate(([p, m]) => { const f = window.__dbGet(p); window.__dbSet(p, { ...f, g: Date.now(), map: m, phase: 'cal', tw: null, hp0: null, t0: null, res: null }); }, [FP, maps[i]]);
    f = await waitPlay(); await waitT(f.g, 22); await tv.bringToFront(); await tv.waitForTimeout(300); await tv.screenshot({ path: `${SHOTS}/look-map-${maps[i]}.png` });
    ok(`지도 ${maps[i]} 그림`, f.map === maps[i]);
  }
  // 보스 등장 알림
  await waitT(f.g, 230.3, 'boss'); await tv.bringToFront(); await tv.waitForTimeout(400);
  ok('👑 보스 등장 알림 · 어둡게', /훼방꾼/.test(await tv.textContent('.bn').catch(() => '')) && !!(await tv.$('.bossin')));
  await tv.screenshot({ path: `${SHOTS}/look-boss-in.png` });
  console.log(errs.length ? `❌ 오류 ${errs.length}\n${errs.join('\n')}` : '✅ 오류 0'); await b.close();
})();
