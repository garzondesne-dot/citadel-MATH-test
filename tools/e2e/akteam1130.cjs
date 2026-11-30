// 🥏 알까기 팀전 (📜 11/27 TEAM-FINAL-v1 · 손발 11/30) — 이 기기 저장 · 🧪 테스트 리모컨 + 🤖 5 + 학생 폰 1 + 종합실 = 학생과 같은 길
//   리모컨 🏕 → 🥏 알까기 팀전 → ▶ 시작(모이기) → 폰 🙋 참가 → ▶ 출발(4명부터) → 편 나누기 → 자리 잡기(끌어다 놓기 · 상대 진영 가림막) → 첫 턴 저장 → 공개 → 동시 발사 → 차례 → 끝 · 💎
//   NODE_PATH=$(npm root -g) node tools/e2e/akteam1130.cjs <폴더> [주소]
const { chromium } = require('playwright');
const { testOpen } = require('./_cls.cjs');
const SHOTS = process.argv[2] || '.', B = process.argv[3] || 'http://localhost:4173/';
(async () => {
  const b = await chromium.launch(), errs = [], ok = (t, c, d = '') => { console.log(`${c ? '✅' : '❌'} ${t}${d ? ` · ${d}` : ''}`); if (!c) errs.push(t); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => { window.__AK_SPEED = 0.4; });
  const t = await ctx.newPage(); t.on('pageerror', (e) => errs.push('리모컨 ' + e));
  const txt = async (p, s) => ((await p.textContent(s).catch(() => '')) || '').replace(/\s+/g, ' ').trim();
  const fun = async (code) => t.evaluate((c) => window.__dbGet(`rooms/${c}/fun`), code);
  const until = async (code, pred, ms = 20000) => { const t0 = Date.now(); let f; while (Date.now() - t0 < ms) { f = await fun(code); if (pred(f)) return f; await t.waitForTimeout(150); } return f; };
  await t.goto(B + '?role=teacher'); await t.evaluate(() => localStorage.clear()); await t.reload(); await t.waitForSelector('.tp'); await t.evaluate(() => { window.__botSpeed = 4; });
  await testOpen(t, { no: 6, mode: 'remote', bots: 5 }); await t.waitForSelector('[data-k="bots"]');
  const live = await t.evaluate(() => window.__dbGet('school/live')), me = 's1_6_3';
  const s = await ctx.newPage(); s.on('pageerror', (e) => errs.push('폰 ' + e)); await s.goto(`${B}?role=student&room=${live.code}&as=${live.cls === 'test' ? 'test' : live.cls}:3`); await s.waitForTimeout(2500);
  const tv = await ctx.newPage(); await tv.setViewportSize({ width: 1280, height: 720 }); tv.on('pageerror', (e) => errs.push('TV ' + e));
  await t.bringToFront(); await t.click('.tact .btn'); await t.waitForTimeout(800);
  await t.click('[data-slot="rest"]'); await t.waitForSelector('.game');
  const games = await txt(t, '.games');
  ok('🏕 놀이 목록 = 🥏 알까기(개인전) · 🥏 알까기 팀전 둘 다', /알까기 팀전/.test(games) && (await t.$$('.game:has-text("알까기")')).length === 2, games);
  await t.click('.game:has-text("알까기 팀전")'); await t.click('.rbig'); await t.waitForTimeout(800);
  ok('▶ 시작 = 팀전 모이기', (await fun(live.code))?.kind === 'akt' && (await fun(live.code))?.phase === 'join');
  await s.bringToFront(); await s.waitForSelector('[data-k="akt-join"]', { timeout: 10000 }); await s.click('[data-k="akt-join"]'); await s.waitForTimeout(500);
  ok('폰 🙋 참가 → 「참가했어요」', !!(await s.$('[data-k="akt-joined"]')));
  await tv.goto(`${B}?role=hall&room=${live.code}`); await tv.waitForTimeout(2500);
  ok('종합실 = 팀전 안내 · 참가 n명', /참가 \d+명/.test(await txt(tv, '[data-k="akt-tv-join"]')), await txt(tv, '[data-k="akt-tv-join"]'));
  await t.bringToFront(); await t.waitForTimeout(3500);
  { const mt = await txt(t, '[data-k="main"]'); ok('리모컨 큰 단추 = 「▶ 🥏 출발 n명」', /🥏 출발 \d+명/.test(mt), mt); }
  await t.click('[data-k="main"]'); await t.waitForTimeout(600);
  const f1 = await until(live.code, (f) => f?.phase === 'split');
  const n = Object.keys(f1?.team || {}).length, c = [0, 0]; Object.values(f1?.team || {}).forEach((x) => c[x]++);
  ok('▶ 출발 = 편 나누기 · 반반 (홀수 = 붉은 편 +1)', f1?.phase === 'split' && n >= 4 && c[0] - c[1] >= 0 && c[0] - c[1] <= 1, `${n}명 🔴${c[0]} 🔵${c[1]}`);
  await s.bringToFront(); await s.waitForSelector('[data-k="akt-myteam"]', { timeout: 6000 }).catch(() => {});
  ok('폰 = 「너는 🔴 붉은 편 / 🔵 푸른 편」', /너는 (🔴 붉은|🔵 푸른) 편/.test(await txt(s, '[data-k="akt-myteam"]')), await txt(s, '[data-k="akt-myteam"]'));
  await s.screenshot({ path: `${SHOTS}/akt-1-split.png` });
  const myT = f1.team[me];
  // 자리 잡기 = 끌어다 놓기 (판 가운데 쪽 = 우리 진영 앞줄로)
  await until(live.code, (f) => f?.phase === 'place');
  await s.waitForSelector('[data-k="akt-board"]', { timeout: 6000 });
  const bx = await s.$eval('[data-k="akt-board"]', (cv) => { const r = cv.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width }; });
  await s.mouse.move(bx.x + bx.w * 0.5, bx.y + bx.w * 0.9); await s.mouse.down(); await s.mouse.move(bx.x + bx.w * 0.3, bx.y + bx.w * 0.58, { steps: 5 }); await s.mouse.up(); await s.waitForTimeout(400);
  const pk = await t.evaluate(([c, g, u]) => window.__dbGet(`rooms/${c}/fv/akt${g}_p/${u}`), [live.code, f1.g, me]);
  ok('자리 = 우리 진영 안에만 저장 (끌어다 놓음)', pk && (myT === 0 ? pk.y > 0 : pk.y < 0), JSON.stringify(pk));
  // 상대 진영 = 가림막 (폰 위쪽 절반이 어둡다)
  const dark = await s.$eval('[data-k="akt-board"]', (cv) => { const g = cv.getContext('2d'), d = g.getImageData(Math.round(cv.width * 0.12), Math.round(cv.height * 0.12), 1, 1).data, e = g.getImageData(Math.round(cv.width * 0.5), Math.round(cv.height * 0.8), 1, 1).data; return { top: d[0] + d[1] + d[2], bot: e[0] + e[1] + e[2] }; });
  ok('🙈 폰 = 상대 진영(위) 가림막 · 우리 진영(아래) 보임', dark.top < 120 && dark.bot > 200, JSON.stringify(dark));
  await s.screenshot({ path: `${SHOTS}/akt-2-place.png` });
  await tv.bringToFront(); await tv.waitForTimeout(400); await tv.screenshot({ path: `${SHOTS}/akt-tv-place.png` });
  ok('종합실 자리 잡기 = 「🙈 자리 잡기」', /자리 잡기/.test(await txt(tv, '[data-k="akt-tv-line"]')), await txt(tv, '[data-k="akt-tv-line"]'));
  // 첫 턴 = 겨누기 저장
  const fa = await until(live.code, (f) => f?.phase === 'aim');
  ok('자리 잡기 끝 = 내 알이 고른 자리', fa?.st?.[me] && Math.hypot(fa.st[me].x - pk.x, fa.st[me].y - pk.y) < 0.01, JSON.stringify(fa?.st?.[me]));
  await s.bringToFront();
  const sp = await s.$eval('[data-k="akt-board"]', (cv) => { const r = cv.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; });
  await s.mouse.move(sp.x, sp.y); await s.mouse.down(); await s.mouse.move(sp.x, sp.y + sp.w * 0.2, { steps: 4 }); await s.waitForTimeout(150);
  const dashed = await s.$eval('[data-k="akt-board"]', (cv) => { const g = cv.getContext('2d'), d = g.getImageData(0, 0, cv.width, cv.height).data; let w = 0; for (let i = 0; i < d.length; i += 16) if (d[i] > 240 && d[i + 1] > 240 && d[i + 2] > 240) w++; return w; });
  ok('당기는 동안 = 궤적 점선', dashed > 20, `${dashed}`);
  await s.screenshot({ path: `${SHOTS}/akt-3-aim.png` });
  await s.mouse.up(); await s.waitForTimeout(300);
  const sh = await t.evaluate(([c, g, u]) => window.__dbGet(`rooms/${c}/fv/akt${g}/${u}`), [live.code, f1.g, me]);
  ok('첫 턴 놓음 = 저장만 (각도 · 세기 · 번호)', sh && typeof sh.a === 'number' && [0, 1, 2].includes(sh.p) && sh.n === 1 && (await fun(live.code)).phase === 'aim', JSON.stringify(sh));
  ok('폰 = 「저장됨 · 다시 당기면 바꿔요」', /저장됨/.test(await txt(s, '[data-k="akt-hint"]')), await txt(s, '[data-k="akt-hint"]'));
  const fr = await until(live.code, (f) => f?.phase === 'reveal', 8000);
  ok('6초 뒤 = 👀 조준선 공개 (내 조준 포함)', fr?.phase === 'reveal' && !!fr.aims?.[me], Object.keys(fr?.aims || {}).length + '개');
  await tv.bringToFront(); await tv.waitForTimeout(150); await tv.screenshot({ path: `${SHOTS}/akt-tv-reveal.png` });
  const fs = await until(live.code, (f) => f?.phase === 'turn' && f.st?.[me]?.tk === '1b', 6000);
  ok('공개 1초 뒤 = 동시 발사 (내 알 날아감)', fs?.st?.[me]?.tk === '1b', JSON.stringify(fs?.st?.[me]));
  // 둘째 라운드 = 차례 · 끝까지 (봇이 쏨)
  const ft = await until(live.code, (f) => f?.phase === 'end' || (f?.phase === 'turn' && f.side != null) || f?.phase === 'aim', 30000);
  ok('그 뒤 = 알이 적은 편 차례(또는 같은 수 = 다시 동시 · 또는 끝)', ['turn', 'aim', 'end'].includes(ft?.phase), `${ft?.phase} side=${ft?.side} cnt0=${JSON.stringify(ft?.cnt0)}`);
  if (ft?.phase === 'turn') {
    const lo = ft.cnt0[0] < ft.cnt0[1] ? 0 : 1; ok('📜 먼저 쏘는 편 = 라운드 시작 알이 적은 편', ft.side === lo, `side ${ft.side} · ${JSON.stringify(ft.cnt0)}`);
    await s.bringToFront(); await s.waitForTimeout(300);
    ok('폰 = 내 차례면 「바로 발사」 · 아니면 「지켜봐요」', /바로 발사|지켜봐요|쐈어요|응원석/.test(await txt(s, '[data-k="akt-hint"]')), await txt(s, '[data-k="akt-hint"]'));
    await s.screenshot({ path: `${SHOTS}/akt-4-turn.png` }); await tv.bringToFront(); await tv.waitForTimeout(200); await tv.screenshot({ path: `${SHOTS}/akt-tv-turn.png` });
    // 내 차례면 바로 쏨
    const f2 = await fun(live.code);
    if (f2?.side === myT && f2.st?.[me]?.on) { await s.bringToFront(); await s.mouse.move(sp.x, sp.y); await s.mouse.down(); await s.mouse.move(sp.x, sp.y + sp.w * 0.15, { steps: 3 }); await s.mouse.up(); const f3 = await until(live.code, (f) => f?.st?.[me]?.tk === `${f2.round}${f2.side}`, 4000); ok('내 차례 놓음 = 바로 발사 (다음 박자)', f3?.st?.[me]?.tk === `${f2.round}${f2.side}`); }
  }
  // 끝까지 (봇 · 내 폰은 차례마다 쏨)
  let fe; for (let i = 0; i < 400; i++) { fe = await fun(live.code); if (!fe || fe.phase === 'end') break; if (fe.phase === 'turn' && fe.side === myT && fe.st?.[me]?.on && fe.st[me].tk !== `${fe.round}${fe.side}`) { await s.bringToFront(); await s.mouse.move(sp.x, sp.y); await s.mouse.down(); await s.mouse.move(sp.x + 10, sp.y + sp.w * 0.15, { steps: 3 }); await s.mouse.up(); } if (fe.phase === 'aim' && fe.st?.[me]?.on) { await s.bringToFront(); await s.mouse.move(sp.x, sp.y); await s.mouse.down(); await s.mouse.move(sp.x - 10, sp.y + sp.w * 0.18, { steps: 3 }); await s.mouse.up(); } await t.waitForTimeout(400); }
  const cnt = [0, 0]; Object.entries(fe?.st || {}).forEach(([u, x]) => { if (x.on) cnt[fe.team[u]]++; });
  ok('한쪽 편이 모두 떨어지면 끝 · 이긴 편', fe?.phase === 'end' && (cnt[0] === 0 || cnt[1] === 0) && (cnt[0] + cnt[1] === 0 ? fe.wt == null : fe.wt === (cnt[0] ? 0 : 1)), `${fe?.phase} 🔴${cnt[0]} 🔵${cnt[1]} wt=${fe?.wt} ${fe?.round}라운드`);
  await s.bringToFront(); await s.waitForTimeout(1200);
  ok('폰 결과 = 「우리 편 승리」 · 「○○ 편 승리」 · 「무승부」', /승리|무승부/.test(await txt(s, '[data-k="akt-res"]')), await txt(s, '[data-k="akt-res"]'));
  const gift = await t.evaluate(() => { const g = window.__dbGet('gifts/s1_6_3') || {}; return Object.entries(g).filter(([k]) => k.startsWith('ak')).map(([, v]) => v.g); });
  ok('💎 = 이긴 편 30 · 참가 10 (선물 칸 · 개인전과 같은 하루 3판)', gift.length === 1 && [10, 30].includes(gift[0]) && (gift[0] === 30) === (fe.wt === myT), JSON.stringify(gift));
  await s.screenshot({ path: `${SHOTS}/akt-5-end.png` }); await tv.bringToFront(); await tv.waitForTimeout(500); await tv.screenshot({ path: `${SHOTS}/akt-tv-end.png` });
  ok('종합실 결과 = 「🏆 … 승리!」 · 「무승부」', /승리|무승부/.test(await txt(tv, '[data-k="akt-tv-line"]')), await txt(tv, '[data-k="akt-tv-line"]'));
  console.log(errs.length ? `❌ 오류 ${errs.length}\n${errs.join('\n')}` : '✅ 오류 0'); await b.close();
})();
