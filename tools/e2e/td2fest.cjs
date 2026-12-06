// 🏰 축제 디펜스 (📜 2026-12-06 22d654a1 · 7cfbffb6) — 이 기기 저장 · 🧪 테스트 리모컨 + 🤖 가상 학생 + 학생 폰 1 + 종합실(TV)
//   리모컨 🏕 → 🏰 디펜스 → ▶ 시작 → cal(난이도) → 준비 → 웨이브 ↔ 퀴즈 → 👑 보스 → 결과 → 리모컨 「▶ 다음 판」 = 다음 지도
//   폰 = ⚡ 반짝일 때 톡(Perfect 노림) · 퀴즈 = 정답 고름 · 그림 = 폰 · TV · 리모컨 단계마다
//   NODE_PATH=$(npm root -g) node tools/e2e/td2fest.cjs <그림 폴더> [주소]   (BOTS=29 = 30명 · SPEED=2 = 2배속)
const { chromium } = require('playwright');
const { testOpen } = require('./_cls.cjs');
const SHOTS = process.argv[2] || '.', B = process.argv[3] || 'http://localhost:4173/', SPEED = +(process.env.SPEED || 2), BOTS = +(process.env.BOTS || 4);
(async () => {
  const b = await chromium.launch(), errs = [], ok = (t, c, d = '') => { console.log(`${c ? '✅' : '❌'} ${t}${d ? ` · ${d}` : ''}`); if (!c) errs.push(t); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript((sp) => { window.__TD_SPEED = sp; }, SPEED);
  const t = await ctx.newPage(); t.on('pageerror', (e) => errs.push('리모컨 ' + e));
  const txt = async (p, s) => ((await p.textContent(s).catch(() => '')) || '').replace(/\s+/g, ' ').trim();
  await t.goto(B + '?role=teacher'); await t.evaluate(() => localStorage.clear()); await t.reload(); await t.waitForSelector('.tp'); await t.evaluate(() => { window.__botSpeed = 4; });
  await testOpen(t, { no: 6, mode: 'remote', bots: BOTS }); await t.waitForSelector('[data-k="bots"]');
  const live = await t.evaluate(() => window.__dbGet('school/live'));
  const fun = () => t.evaluate((c) => window.__dbGet(`rooms/${c}/fun`), live.code), tdl = (g) => t.evaluate(([c, g]) => window.__dbGet(`rooms/${c}/tdl/${g}`), [live.code, g]);
  const s = await ctx.newPage(); s.on('pageerror', (e) => errs.push('폰 ' + e)); await s.goto(`${B}?role=student&room=${live.code}&as=${live.cls === 'test' ? 'test' : live.cls}:3`); await s.waitForTimeout(2500);
  const tv = await ctx.newPage(); await tv.setViewportSize({ width: 1280, height: 720 }); tv.on('pageerror', (e) => errs.push('TV ' + e));
  await tv.goto(`${B}?role=hall&room=${live.code}`); await tv.waitForTimeout(2500);
  await t.bringToFront(); await t.click('.tact .btn'); await t.waitForTimeout(800);
  await t.click('[data-slot="rest"]'); await t.waitForSelector('.game');
  ok('🏕 놀이 목록에 🏰 디펜스 (다시 보임)', /디펜스/.test(await txt(t, '.games')), await txt(t, '.games'));
  await t.click('.game:has-text("디펜스")'); await t.waitForTimeout(200); await t.click('.rbig'); await t.waitForTimeout(600);
  const f0 = await fun();
  ok('▶ 시작 = 축제 디펜스 v2 · cal · 퀴즈 4 (넌센스 · 상식 · 넌센스 · 상식)', f0?.kind === 'td' && f0.v === 2 && (f0.phase === 'cal' || f0.phase === 'play') && (f0.qz || []).map((q) => q.k).join() === 'aj,cm,aj,cm', `${f0?.kind} v${f0?.v} ${f0?.phase}`);
  await tv.bringToFront(); await tv.waitForTimeout(300); await tv.screenshot({ path: `${SHOTS}/td2-tv-cal.png` });
  for (let i = 0; i < 40; i++) { const f = await fun(); if (f?.phase === 'play') break; await t.waitForTimeout(500); }
  const f1 = await fun(), nTw = (f1.tw || []).length;
  ok('난이도 맞춘 뒤 play · 용사 = 들어온 학생 + 선생님 · hp0 > 0', f1.phase === 'play' && nTw >= 3 && nTw <= BOTS + 2 && f1.hp0 > 0, `tw ${nTw} hp0 ${f1.hp0}`);
  // ── 폰: 준비 → 웨이브 · ⚡ 톡 (가운데 노림) ──
  await s.bringToFront(); await s.waitForTimeout(300); await s.screenshot({ path: `${SHOTS}/td2-phone-prep.png` });
  await s.waitForSelector('.tap', { timeout: 30000 });
  const tapRun = (ms) => s.evaluate((ms) => new Promise((done) => { // 반짝 중 + 고리 ≈ 1 = 톡 · 고리가 안 보이면 반짝 끝에 Good 노림
    const t0 = performance.now(), log = []; let lastGlow = false;
    const tick = () => { const el = document.querySelector('.tap'); if (performance.now() - t0 > ms) { done(log); return; }
      if (el) { const g = el.classList.contains('glow'), r = el.querySelector('.ring'), sc = r ? Number((r.style.transform.match(/scale\(([\d.]+)\)/) || [])[1]) : 9;
        if (g && sc <= 1.02 && sc > 0.9 && !lastGlow) { el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); lastGlow = true; setTimeout(() => { const said = document.querySelector('.said'); log.push(said ? said.textContent : '?'); }, 40); }
        if (!g) lastGlow = false; }
      requestAnimationFrame(tick); };
    tick(); }), ms);
  const early = await s.evaluate(() => { const el = document.querySelector('.tap'); if (!el || el.classList.contains('glow')) return 'skip'; el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return new Promise((ok) => setTimeout(() => ok(document.querySelector('.said')?.textContent || ''), 80)); });
  ok('반짝 전 톡 = 「아직!」 (벌 없음)', early === 'skip' || /아직/.test(early), early);
  const got = await tapRun(16000 / SPEED);
  ok('⚡ 반짝일 때 톡 = PERFECT / GOOD', got.length >= 1 && got.every((x) => /PERFECT|GOOD/.test(x)), got.join(' '));
  ok('가운데 노리면 Perfect 가 나옴', got.some((x) => /PERFECT/.test(x)), got.join(' '));
  await s.waitForTimeout(200); await s.screenshot({ path: `${SHOTS}/td2-phone-tap.png` });
  const g = f1.g; let L = await tdl(g);
  ok('TV 가 폰 톡을 받아 Perfect · Good 셈 (tdl)', (L?.pf?.[`${live.cls === 'test' ? 'test' : live.cls}:3`] || 0) + (L?.gd?.[`${live.cls === 'test' ? 'test' : live.cls}:3`] || 0) >= 1 || Object.keys(L?.pf || {}).length >= 1, JSON.stringify(L?.pf));
  await tv.bringToFront(); await tv.waitForTimeout(400); await tv.screenshot({ path: `${SHOTS}/td2-tv-wave.png` });
  const tvTier = await tv.$eval('.td2 .tick', (e) => e.dataset.tier).catch(() => '');
  ok('TV PixiJS 장면 · 화질 단계 있음', tvTier !== '' && tvTier !== '-1', tvTier);
  // ── 퀴즈 1 ──
  for (let i = 0; i < 80; i++) { L = await tdl(g); if (L?.k === 'quiz') break; await t.waitForTimeout(500); }
  ok('웨이브 1 뒤 퀴즈', L?.k === 'quiz', L?.k);
  await s.bringToFront(); await s.waitForSelector('.quiz .opt', { timeout: 8000 }).catch(() => {});
  const Q = (await fun()).qz[0];
  ok('폰 퀴즈 = 문제 · 보기 3', (await txt(s, '.quiz h3')) === Q.q && (await s.$$('.quiz .opt')).length === 3, await txt(s, '.quiz h3'));
  await s.click(`.quiz .opt >> nth=${Q.a}`); await s.waitForTimeout(300); await s.screenshot({ path: `${SHOTS}/td2-phone-quiz.png` });
  let ansTxt = ''; for (let i = 0; i < 60; i++) { ansTxt = await txt(s, '.quiz .tm'); if (/정답/.test(ansTxt)) break; await s.waitForTimeout(150); }
  ok('폰 = ⭕ 정답 알림 (정답 공개 3초)', /⭕ 정답/.test(ansTxt), ansTxt); await s.screenshot({ path: `${SHOTS}/td2-phone-quiz-ans.png` });
  await tv.bringToFront(); await tv.screenshot({ path: `${SHOTS}/td2-tv-quiz.png` });
  for (let i = 0; i < 40; i++) { L = await tdl(g); if (L?.q && (L.q[0] || L.q['0'])) break; await t.waitForTimeout(400); }
  const q0 = L?.q?.[0] || L?.q?.['0'];
  ok('퀴즈 마감 = 정답자 수 · 🧱 보급', !!q0 && q0.r >= 1 && q0.s === 'brick', JSON.stringify(q0));
  await tv.bringToFront(); await tv.waitForTimeout(200); await tv.screenshot({ path: `${SHOTS}/td2-tv-quiz-ans.png` });
  // ── 남은 퀴즈 = 폰이 정답 · 보스까지 ──
  await t.bringToFront(); await t.waitForTimeout(200); await t.screenshot({ path: `${SHOTS}/td2-remote-play.png` });
  ok('리모컨 쉼터 줄 = 축제 디펜스 단계 한 줄', /디펜스 · (웨이브|퀴즈|👑 보스|곧 시작)/.test(await txt(t, '[data-k="rest-band"]')), await txt(t, '[data-k="rest-band"]'));
  let bossShot = false, done = null;
  for (let i = 0; i < 600; i++) {
    const f = await fun(); if (f?.phase === 'end') { done = f; break; }
    L = await tdl(g);
    if (L?.k === 'quiz') { await s.bringToFront(); const qi = [50, 105, 160, 215].findIndex((a) => L.t >= a && L.t < a + 15); const Qi = f.qz[qi]; if (Qi && (await s.$('.quiz .opt:not([disabled])'))) await s.click(`.quiz .opt >> nth=${Qi.a}`).catch(() => {}); }
    if (L?.k === 'boss' && !bossShot && L.t > 236) { bossShot = true; await tv.bringToFront(); await tv.waitForTimeout(200); await tv.screenshot({ path: `${SHOTS}/td2-tv-boss.png` }); await s.bringToFront(); await s.screenshot({ path: `${SHOTS}/td2-phone-boss.png` }); }
    await t.waitForTimeout(500);
  }
  ok('한 판 끝 (결과 = 이김/짐 · 남은 성 · 반 Perfect)', !!done && done.res && typeof done.res.win === 'boolean' && done.res.pf >= 0, JSON.stringify(done?.res));
  ok('👑 보스 웨이브를 봄', bossShot || (done?.res?.t ?? 0) < 236);
  await tv.bringToFront(); await tv.waitForTimeout(600); await tv.screenshot({ path: `${SHOTS}/td2-tv-end.png` });
  await s.bringToFront(); await s.waitForTimeout(600); await s.screenshot({ path: `${SHOTS}/td2-phone-end.png` });
  ok('폰 결과 = 내 Perfect · Good · 남은 성 (순위 없음)', /Perfect/.test(await txt(s, '.msg.end')) && !/🥇|등/.test(await txt(s, '.msg.end')), await txt(s, '.msg.end'));
  await t.bringToFront(); await t.waitForTimeout(600); await t.screenshot({ path: `${SHOTS}/td2-remote-end.png` });
  ok('리모컨 = ▶ 다음 판 (쉼터 줄)', !!(await t.$('[data-k="td2-next"]')));
  await t.click('[data-k="td2-next"]'); await t.waitForTimeout(800);
  const f2 = await fun();
  ok('▶ 다음 판 = 새 판 · 다음 지도 · 새 퀴즈', f2?.v === 2 && f2.g !== g && f2.map !== f1.map && f2.qz[0].q !== f1.qz[0].q, `${f1.map} → ${f2?.map}`);
  console.log(errs.length ? `❌ 오류 ${errs.length}\n${errs.join('\n')}` : '✅ 오류 0'); await b.close();
})();
