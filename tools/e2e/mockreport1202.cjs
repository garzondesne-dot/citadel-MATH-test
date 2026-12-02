// 📄 12/2 모의전 「나의 약점 보고서」 (에뮬레이터 · 머리 🔨 · DECISIONS 3762c4d)
//   학생 1-3 · 3번 · 수업 기록 = 5차시 모두 「고쳐 맞힘(f)」 · 8차시 형성평가 「넘어짐」 · 허수아비 4차시 연습 → 모의전 다 비우고 제출
//   ① 결과 아래 보고서 · 꼭 볼 3가지 (넘어졌던 개념 먼저) ② 카드 = 기록 있는 개념 · 없는 개념 둘 다 ③ 360 · 390 넘침 0 ④ 🎯 단추 → 허수아비 그 차시 카드
const { chromium } = require('playwright');
const { rest } = require('./_emu.cjs');
const SHOTS = process.argv[2] || '.', B = 'http://localhost:4173/', E = 'emu=127.0.0.1';
(async () => {
  await rest('', 'DELETE'); await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-citadel-test/accounts', { method: 'DELETE' }).catch(() => {});
  const at = Date.UTC(2026, 10, 12, 2);
  const mons5 = Object.fromEntries(['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8'].map((m) => [m, 'f']));
  await rest('', 'PATCH', { roster: { '1-3': { 3: '시험삼' } }, rosterMask: { '1-3': { 3: '시*삼' } },
    records: { '1-3': { 3: { 'set-05': { at, code: 'X', no: 5, mons: mons5, bossM: 'xxxxxx' }, 'set-08': { at, code: 'Y', no: 8, mons: {}, bossM: 'xxxxxxxx' } } } },
    bonus: { '1-3': { 3: { 'set-04': { m1: { at, tries: 3, clear: true } } } } }, held: { '1-3': { 'set-02': 1, 'set-03': 1, 'set-04': 1, 'set-05': 1, 'set-06': 1, 'set-08': 1, 'set-09': 1, 'set-10': 1 } } });
  const b = await chromium.launch(), errs = [], ok = (t, c, d = '') => { console.log(`${c ? '✅' : '❌'} ${t}${d ? ` · ${d}` : ''}`); if (!c) errs.push(t); };
  let page;
  const w = 390; {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 } });
    await ctx.addInitScript(() => { const T = Date.parse('2026-12-02T03:00:00Z'), D0 = Date, off = T - D0.now(); class FD extends D0 { constructor(...a) { super(...(a.length ? a : [D0.now() + off])); } static now() { return D0.now() + off; } } globalThis.Date = FD; });
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.setDefaultTimeout(15000); page = p;
    await p.goto(`${B}?${E}`); await p.waitForSelector('.title', { timeout: 20000 }); await p.waitForTimeout(800);
    await p.selectOption('select >> nth=0', '1-3'); await p.waitForTimeout(200); await p.selectOption('select >> nth=1', '3'); await p.waitForTimeout(400);
    if (!(await p.$('.pw:has(small)'))) await p.click('.lk:has-text("가입")');
    await p.click('.pw >> nth=0'); for (const k of '12341234') await p.click(`.pad button:text-is("${k}")`);
    await p.waitForTimeout(200); await p.click('.title .act .pmain'); await p.waitForTimeout(3500);
    const hero = await p.$('.fh .pmain, [data-k="first-hero"] .pmain'); if (hero) { await hero.click().catch(() => {}); await p.waitForTimeout(800); }
    await p.waitForSelector('.camp'); await p.waitForTimeout(1500);
    await p.click('[data-k="bands"]'); await p.waitForTimeout(300); await p.click('[data-k="exam-band"]'); await p.waitForTimeout(300);
    await p.click('[data-k="exam-go-mock"]'); await p.waitForTimeout(500);
    const main = () => p.locator('[data-k="mock-exam"] button').last();
    for (let t = 0; t < 12; t++) { // 기록 있는 차시(5 · 8)가 섞인 판이 나올 때까지
      await main().click(); await p.waitForTimeout(400); await main().click(); await p.waitForTimeout(300); await main().click(); await p.waitForTimeout(1500);
      const nos = await p.$$eval('[data-k="mx-rcard"] .rt small', (x) => x.map((e) => e.textContent));
      if (nos.some((s) => /\b(5|8)차시/.test(s)) && nos.some((s) => !/\b(5|8)차시/.test(s))) break;
    }
    const cards = await p.$$eval('[data-k="mx-rcard"]', (x) => x.map((e) => ({ trip: e.getAttribute('data-trip'), none: e.getAttribute('data-none'), t: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 140) })));
    const top = ((await p.textContent('[data-k="mx-top"]').catch(() => '')) || '').replace(/\s+/g, ' ');
    if (w === 390) {
      ok('① 결과 아래 보고서 · 틀린 10문항 카드 10장', !!(await p.$('[data-k="mx-report"]')) && cards.length === 10, `${cards.length}`);
      ok('① 꼭 볼 3가지 = 넘어졌던 개념 먼저', /가지/.test(top) && /전에도 넘어졌던 개념/.test(top.split(/\d\./)[0] + top), top.slice(0, 160));
      const tr = cards.find((c) => c.trip === '1'), no = cards.find((c) => c.none === '1');
      ok('② 기록 있는 개념 카드 (넘어졌던 · 다시 일어났어요)', !!tr && /다시 일어났어요/.test(tr.t), tr?.t);
      ok('② 기록 없는 개념 카드 (→ 🎯 허수아비로 한 번)', !!no && /기록이 없어요/.test(no.t), no?.t);
      ok('④ 「순위 · 평균 · 친구」 낱말 없음', !/순위|평균|친구보다/.test(await p.textContent('[data-k="mx-report"]')));
      await p.locator('[data-k="mx-top"]').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${SHOTS}/report-top-${w}.png` });
      await p.locator('[data-k="mx-rcard"][data-trip="1"]').first().scrollIntoViewIfNeeded(); await p.screenshot({ path: `${SHOTS}/report-trip-${w}.png` });
      await p.locator('[data-k="mx-rcard"][data-none="1"]').first().scrollIntoViewIfNeeded(); await p.screenshot({ path: `${SHOTS}/report-none-${w}.png` });
    }
    ok(`③ ${w} 가로 넘침 0`, await p.evaluate(() => { const m = document.querySelector('.mx'); return m.scrollWidth <= m.clientWidth && [...document.querySelectorAll('[data-k="mx-report"] *')].every((e) => e.getBoundingClientRect().right <= innerWidth + 0.5); }));
    await p.setViewportSize({ width: 360, height: 800 }); await p.waitForTimeout(600);
    ok('③ 360 가로 넘침 0', await p.evaluate(() => { const m = document.querySelector('.mx'); return m.scrollWidth <= m.clientWidth && [...document.querySelectorAll('[data-k="mx-report"] *')].every((e) => e.getBoundingClientRect().right <= innerWidth + 0.5); }));
    await p.locator('[data-k="mx-rcard"][data-trip="1"]').first().scrollIntoViewIfNeeded(); await p.screenshot({ path: `${SHOTS}/report-trip-360.png` });
    {
      const lid = await p.$eval('[data-k="mx-rcard"] [data-k="mx-go-dummy"]', (e) => e.textContent);
      await p.click('[data-k="mx-rcard"] [data-k="mx-go-dummy"] >> nth=0'); await p.waitForTimeout(1500);
      ok('④ 🎯 단추 → 허수아비 그 차시 카드 빛남', !!(await p.$('[data-k="dummy-list"] .card.focus')), lid);
      await p.screenshot({ path: `${SHOTS}/report-go-dummy.png` });
    }
    await ctx.close();
  }
  console.log(errs.length ? `❌ ${errs.length}\n${errs.join('\n')}` : '✅ 모두 통과'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
