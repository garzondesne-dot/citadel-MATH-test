// 👩‍🏫 12/2 체험판 학생 판 캠프 = 🎯 오늘의 한 걸음 카드(⑤ · ⑥ 성채 1층 · ⑦ 만) + 🎬 차원문 영상 다시 보기 (머리 🔨)
//   NODE_PATH=$(npm root -g) node tools/e2e/trialcamp1202.cjs <폴더> [주소]
const { chromium } = require('playwright');
const SHOTS = process.argv[2] || '.', B = (process.argv[3] || 'http://localhost:4173/') + 'trial/';
(async () => {
  const b = await chromium.launch(), errs = [], ok = (t, c, d = '') => { console.log(`${c ? '✅' : '❌'} ${t}${d ? ` · ${d}` : ''}`); if (!c) errs.push(t); };
  for (const w of [360, 390]) {
    const ctx = await b.newContext({ viewport: { width: w, height: w === 360 ? 740 : 844 } });
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(B); await p.waitForSelector('[data-k="trial"]');
    await p.fill('[data-k="trial-name"]', '체험이'); await p.click('[data-k="trial-stu"]');
    await p.waitForSelector('[data-k="first-hero"]', { timeout: 5000 }).catch(() => {});
    await p.click('[data-k="first-hero"] .ba-main, [data-k="first-hero"] button:has-text("시작")').catch(() => {}); await p.waitForTimeout(400);
    await p.click('[data-k="trial-card"] >> nth=0'); await p.waitForSelector('[data-k="stutry"]');
    await p.click('[data-k="try-close"]'); await p.waitForSelector('.camp', { timeout: 10000 }); await p.waitForTimeout(2000);
    const k = await p.getAttribute('[data-k="step"]', 'data-step').catch(() => null), t = ((await p.textContent('[data-k="step"]').catch(() => '')) || '').replace(/\s+/g, ' ');
    ok(`${w} 카드 있음 · 체험판 칸만(오답노트 · 성채 · 허수아비)`, ['note', 'castle', 'dummy'].includes(k), `${k} · ${t}`);
    const all = await p.$$eval('[data-k="step"] [data-go]', (x) => x.map((e) => e.getAttribute('data-go')));
    ok(`${w} 수업 · 설문 · 모의전 · 꼭 볼 개념 카드 없음`, !all.some((g) => ['raid', 'survey', 'mock', 'focus'].includes(g)), all.join());
    ok(`${w} 🎬 차원문 영상 다시 보기 단추 보임`, await p.isVisible('[data-k="gate-replay"]'));
    ok(`${w} 넘침 0`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.locator('[data-k="step"]').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${SHOTS}/trialcamp-${w}.png` });
    if (w === 390) {
      if (await p.$('[data-k="step-more"]')) { await p.click('[data-k="step-more"]'); await p.waitForTimeout(300); await p.screenshot({ path: `${SHOTS}/trialcamp-more.png` }); await p.click('[data-k="step-more"]'); }
      await p.click('[data-k="gate-replay"]'); await p.waitForTimeout(2500);
      const v = await p.evaluate(() => { const e = document.querySelector('video'); return e ? { t: e.currentTime, paused: e.paused, src: e.currentSrc.split('/').pop() } : null; });
      ok('🎬 누르면 영상 재생', !!v && (!v.paused || v.t > 0), JSON.stringify(v));
      await p.screenshot({ path: `${SHOTS}/trialcamp-replay.png` });
    }
    await ctx.close();
  }
  console.log(errs.length ? `❌ ${errs.length}\n${errs.join('\n')}` : '✅ 모두 통과'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
