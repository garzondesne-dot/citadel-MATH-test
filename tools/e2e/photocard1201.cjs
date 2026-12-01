// 🐞 12/1 교사 📷 사진 카드 (에뮬레이터 · 머리 🔨): 정답 없는 서술형(증명) = 「정답 undefined」 대신 「서술형 · 단계 채점」 · 확신 · 표시 = 한국어
//   소식 → 📷 칩 → 카드 · 「undefined · unclear · medium」 글자 없음
const { chromium } = require('playwright');
const { rest, asAdmin } = require('./_emu.cjs');
const SHOTS = process.argv[2] || '.', B = 'http://localhost:4173/', E = 'emu=127.0.0.1';
(async () => {
  await rest('', 'DELETE');
  const rec = (right, conf, flags) => ({ status: 'check', score: 2, total: 4, pass: 3, conf, at: Date.now(), ask: '시험 증명 문항', right, ans: '-', fb: '시험 피드백', steps: { 0: { id: 'S1', pts: 2, earned: 2 } }, flags });
  await rest('', 'PATCH', { roster: { '1-3': { 3: '시험삼' } }, rosterMask: { '1-3': { 3: '시*삼' } }, photo: { '1-3': { 3: { 'eval-1_q07': { c1: rec('undefined', 'medium', ['unclear', 'blank']) } } } } });
  const b = await chromium.launch(), errs = [], ok = (t, c, d = '') => { console.log(`${c ? '✅' : '❌'} ${t}${d ? ` · ${d}` : ''}`); if (!c) errs.push(t); };
  const t = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); t.on('pageerror', (e) => errs.push(String(e)));
  await t.goto(`${B}?role=teacher&${E}`); await t.waitForSelector('.tabs, .tgate', { timeout: 20000 }); await asAdmin(t, '.tabs');
  await t.click('.tabs button:has-text("소식")'); await t.waitForTimeout(600); await t.click('[data-chip="photo"]'); await t.waitForTimeout(500);
  for (const sel of ['.seg button:has-text("받은 것")', '.nw .nb']) { if (!(await t.$('[data-photo="c1"]'))) { await t.click(sel).catch(() => {}); await t.waitForTimeout(500); } }
  await t.waitForSelector('[data-photo="c1"]', { timeout: 8000 }).catch(() => {});
  const c1 = ((await t.textContent('[data-photo="c1"]').catch(() => '')) || '').replace(/\s+/g, ' ');
  ok('정답 없음 = 「서술형 · 단계 채점」 · 확신 보통 · 글씨 확인 필요 · 빈 답안', /서술형 · 단계 채점/.test(c1) && /확신 보통/.test(c1) && /글씨 확인 필요 · 빈 답안/.test(c1), c1.slice(0, 200));
  ok('영어 · undefined 없음', !/undefined|unclear|medium|blank/.test(c1));
  await t.locator('[data-photo="c1"]').scrollIntoViewIfNeeded().catch(() => {}); await t.screenshot({ path: `${SHOTS}/photocard.png` });
  console.log(errs.length ? `❌ ${errs.length}\n${errs.join('\n')}` : '✅ 모두 통과'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
