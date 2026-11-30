// 🥏 알까기 팀전 · 모서리 알 쏘기 (🐞 11/30 선생님 「스마트폰에서 튕기는 거 모서리에 몰리면 잘 안 된다」)
//   390 폰 · 내 알을 판 아래 왼쪽 모서리로 끌어다 놓음 → 겨누기 = 내 알을 누르고 화면 모서리 쪽(바깥)으로 끝까지 당김
//   → 저장된 세기(p) · 알과 화면 끝 거리 · 푸른 편(180°)이어도 방향이 맞는지
//   NODE_PATH=$(npm root -g) node tools/e2e/akedge1130.cjs <폴더> [주소]
const { chromium } = require('playwright');
const { testOpen } = require('./_cls.cjs');
const SHOTS = process.argv[2] || '.', B = process.argv[3] || 'http://localhost:4173/';
(async () => {
  const b = await chromium.launch(), errs = [], ok = (t, c, d = '') => { console.log(`${c ? '✅' : '❌'} ${t}${d ? ` · ${d}` : ''}`); if (!c) errs.push(t); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { window.__AK_SPEED = 0.6; });
  const t = await ctx.newPage(); t.on('pageerror', (e) => errs.push('리모컨 ' + e));
  const fun = async (code) => t.evaluate((c) => window.__dbGet(`rooms/${c}/fun`), code);
  const until = async (code, pred, ms = 20000) => { const t0 = Date.now(); let f; while (Date.now() - t0 < ms) { f = await fun(code); if (pred(f)) return f; await t.waitForTimeout(150); } return f; };
  await t.goto(B + '?role=teacher'); await t.evaluate(() => localStorage.clear()); await t.reload(); await t.waitForSelector('.tp');
  await testOpen(t, { no: 6, mode: 'remote', bots: Number(process.env.BOTS || 7) }); await t.waitForSelector('[data-k="bots"]');
  const live = await t.evaluate(() => window.__dbGet('school/live')), me = 's1_6_3';
  const s = await ctx.newPage(); s.on('pageerror', (e) => errs.push('폰 ' + e)); await s.goto(`${B}?role=student&room=${live.code}&as=${live.cls === 'test' ? 'test' : live.cls}:3`); await s.waitForTimeout(2500);
  await t.bringToFront(); await t.click('.tact .btn'); await t.waitForTimeout(800);
  await t.click('[data-slot="rest"]'); await t.waitForSelector('.game');
  await t.click('.game:has-text("알까기 팀전")'); await t.click('.rbig'); await t.waitForTimeout(800);
  await s.bringToFront(); await s.waitForSelector('[data-k="akt-join"]', { timeout: 10000 }); await s.click('[data-k="akt-join"]');
  await t.bringToFront(); await t.waitForTimeout(3500); await t.click('[data-k="main"]');
  const f1 = await until(live.code, (f) => f?.phase === 'place'); const myT = f1.team[me];
  await s.bringToFront(); await s.waitForSelector('[data-k="akt-board"]');
  const bx = await s.$eval('[data-k="akt-board"]', (c) => { const r = c.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width }; });
  // 아래 왼쪽 모서리로 (화면 = 우리 편 늘 아래)
  await s.mouse.move(bx.x + bx.w * 0.5, bx.y + bx.w * 0.8); await s.mouse.down(); await s.mouse.move(bx.x + 2, bx.y + bx.w - 2, { steps: 6 }); await s.mouse.up(); await s.waitForTimeout(300);
  const fa = await until(live.code, (f) => f?.phase === 'aim');
  const st = fa.st[me], h = fa.h; ok('자리 = 우리 진영 모서리 (가장자리에서 알 반지름)', Math.abs(Math.abs(st.x) - (h - fa.ar)) < 0.05 && Math.abs(Math.abs(st.y) - (h - fa.ar)) < 0.05, `${myT ? '🔵' : '🔴'} ${JSON.stringify([st.x, st.y])} h=${h}`);
  // 내 알의 화면 자리 = 캔버스에서 금빛 테두리 중심 (판 좌표 → 화면: 앱과 같은 식을 쓰지 않고 그림에서 찾음)
  const pos = await s.$eval('[data-k="akt-board"]', (c) => { const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data; let sx = 0, sy = 0, n = 0; for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) { const i = (y * c.width + x) * 4; if (d[i] > 240 && d[i + 1] > 195 && d[i + 1] < 225 && d[i + 2] < 100) { sx += x; sy += y; n++; } } const r = c.getBoundingClientRect(); return n ? { x: r.left + (sx / n) * r.width / c.width, y: r.top + (sy / n) * r.height / c.height } : null; });
  ok('내 알 화면 자리 찾음', !!pos, JSON.stringify(pos));
  ok('📱 내 알 ↔ 화면 왼쪽 끝 ≥ 40px (안드로이드 뒤로 가기 끌기 자리 밖)', pos && pos.x >= 40, `${pos && Math.round(pos.x)}px`);
  await s.screenshot({ path: `${SHOTS}/edge-1-corner.png` });
  // 화면 아래 왼쪽 모서리로 끝까지 (손가락이 화면 끝에서 멈춤)
  await s.mouse.move(pos.x, pos.y); await s.mouse.down(); await s.mouse.move(1, Math.min(843, pos.y + pos.x), { steps: 8 }); await s.waitForTimeout(150);
  await s.screenshot({ path: `${SHOTS}/edge-2-pull.png` }); await s.mouse.up(); await s.waitForTimeout(400);
  const sh = await t.evaluate(([c, g, u]) => window.__dbGet(`rooms/${c}/fv/akt${g}/${u}`), [live.code, f1.g, me]);
  ok('모서리에서 바깥으로 끝까지 당김 = 가장 센 힘(p 2)', sh && sh.p === 2, JSON.stringify(sh));
  // 방향 = 화면 위 오른쪽(판 가운데 쪽) · 푸른 편이면 판 좌표가 180° 돌아감
  if (sh) { const dx = Math.cos(sh.a), dy = Math.sin(sh.a), sx = myT === 1 ? -dx : dx, sy = myT === 1 ? -dy : dy; ok(`방향 = 화면 오른쪽 위로 날아감 (${myT ? '🔵 180° 화면' : '🔴'})`, sx > 0.3 && sy < -0.3, `${sx.toFixed(2)},${sy.toFixed(2)}`); }
  console.log(errs.length ? `❌ 오류 ${errs.length}\n${errs.join('\n')}` : '✅ 오류 0'); await b.close();
})();
