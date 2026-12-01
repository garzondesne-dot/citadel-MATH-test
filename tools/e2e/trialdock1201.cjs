// 🐞 12/1 체험판 학생 폰 = 아래 행동 막대(💡 · 공격 · ✍)가 문제 카드 가운데에 떠서 글을 가림 (카톡 인앱 · 머리 🔨)
//   원인 = 학생 폰 칸이 스크롤 상자이자 고정 칸 기준(transform) → 내리면 막대가 내용과 같이 올라옴
//   확인 = 360 · 390 · 412 폭 · 3차시 문제 단계 · 맨 아래까지 내려도 막대 = 진행 막대 바로 위 · 카드 마지막 줄이 막대 위로 보임
//   NODE_PATH=$(npm root -g) node tools/e2e/trialdock1201.cjs <폴더> [주소]
const { chromium } = require('playwright');
const SHOTS = process.argv[2] || '.', B = (process.argv[3] || 'http://localhost:4173/') + 'trial/';
(async () => {
  const b = await chromium.launch(), errs = [], ok = (t, c, d = '') => { console.log(`${c ? '✅' : '❌'} ${t}${d ? ` · ${d}` : ''}`); if (!c) errs.push(t); };
  for (const [w, h] of [[360, 600], [390, 640], [412, 620]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(B); await p.waitForSelector('[data-k="trial"]');
    await p.fill('[data-k="trial-name"]', '체험이'); await p.click('[data-k="trial-stu"]');
    await p.waitForSelector('[data-k="first-hero"]', { timeout: 5000 }).catch(() => {});
    await p.click('[data-k="first-hero"] .ba-main, [data-k="first-hero"] button:has-text("시작")'); await p.waitForTimeout(400);
    await p.click('[data-k="trial-card"] >> nth=1'); await p.waitForSelector('[data-k="stutry"]');
    let got = false;
    for (let i = 0; i < 10 && !got; i++) { await p.click('[data-k="try-next"]'); await p.waitForTimeout(1200); const t = (await p.textContent('[data-k="try-where"]')) || ''; if (/문제/.test(t)) { await p.waitForTimeout(6500); got = !!(await p.$('[data-k="stutry"] .act.dock')); } }
    ok(`${w} 문제 단계 · 아래 막대 있음`, got, ((await p.textContent('[data-k="try-where"]').catch(() => '')) || '').trim());
    if (!got) { await ctx.close(); continue; }
    await p.evaluate(() => { const s = document.querySelector('[data-k="try-scroll"]') || document.querySelector('[data-k="stutry"] .ph'); s.scrollTop = s.scrollHeight; }); await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const ph = document.querySelector('[data-k="stutry"] .ph').getBoundingClientRect(), act = document.querySelector('[data-k="stutry"] .act.dock').getBoundingClientRect(), bar = document.querySelector('[data-k="try-remote"]').getBoundingClientRect(), s = document.querySelector('[data-k="try-scroll"]') || document.querySelector('[data-k="stutry"] .ph');
      return { phB: Math.round(ph.bottom), actB: Math.round(act.bottom), actT: Math.round(act.top), barT: Math.round(bar.top), scrolled: s ? s.scrollTop : -1, canScroll: s ? s.scrollHeight > s.clientHeight : false };
    });
    ok(`${w} 끝까지 내려도 막대 = 진행 막대 바로 위 (카드 가운데로 안 올라옴)`, Math.abs(r.actB - r.phB) <= 2 && r.actB <= r.barT + 2, JSON.stringify(r));
    await p.screenshot({ path: `${SHOTS}/trialdock-${w}.png` });
    await ctx.close();
  }
  console.log(errs.length ? `❌ ${errs.length}\n${errs.join('\n')}` : '✅ 모두 통과'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
