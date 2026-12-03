// 🐞 12/3 「어느 순간부터 몬스터가 일반 공격만」 — 올린 차시 팩(멈춤 기본값)도 그림에 맞는 공격이 나오는지 (이 기기 저장 · 테스트 모드)
//   팩 json(올린 꼴 · 몬스터 attack 모두 'pause' · 보스 공격 없음)을 prep/packs 에 넣고 → 종합실 테스트 모드 + 학생 1 → 첫 몬스터 문제에서 공격을 기다림
//   기대: 장면 띠 공격 글이 「💥 몬스터 공격!」(멈춤)이 아니라 그 그림 공격(예: ☠️ 독 공격!) · TV 도 같은 시각에 공격
//   NODE_PATH=$(npm root -g) node tools/e2e/picatk1203.cjs <그림 폴더> <팩.json> [기대 공격 글]
const { chromium } = require('playwright');
const fs = require('fs');
const SHOTS = process.argv[2] || '.', PACK = JSON.parse(fs.readFileSync(process.argv[3], 'utf8')), WANT = process.argv[4] || '', B = 'http://localhost:4173/';
fs.mkdirSync(SHOTS, { recursive: true });
(async () => {
  const b = await chromium.launch(), errs = [], ok = (t, c, d = '') => { console.log(`${c ? '✅' : '❌'} ${t}${d ? ` · ${d}` : ''}`); if (!c) errs.push(t); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('atb-e2e-nointro', '1'); } catch { /* */ } });
  const t = await ctx.newPage(); t.on('pageerror', (e) => errs.push('교사 ' + e));
  await t.goto(B + '?role=teacher'); await t.evaluate(() => localStorage.clear()); await t.reload(); await t.waitForSelector('.tabs');
  await t.evaluate((p) => window.__dbSet(`prep/packs/${p.id}`, p), PACK); await t.close();
  const room = `PA${Date.now() % 1e5}`;
  const hall = await ctx.newPage(); hall.on('pageerror', (e) => errs.push('TV ' + e)); await hall.setViewportSize({ width: 1000, height: 900 });
  await hall.goto(`${B}?role=hall&mode=test&lesson=${PACK.id}&room=${room}`); await hall.waitForSelector('.dock');
  const s = await ctx.newPage(); s.on('pageerror', (e) => errs.push('학생 ' + e));
  await s.goto(`${B}?role=student&room=${room}`); await s.waitForSelector('.body'); await hall.waitForTimeout(1000);
  const next = async () => { await hall.bringToFront(); await hall.mouse.move(500, 400); await hall.click('.dock .go'); await hall.waitForTimeout(500); };
  await next(); await next();
  for (let g = 0; g < 12; g++) { const tx = await s.textContent('.body'); if (/정찰/.test(tx)) break; await next(); }
  await s.bringToFront(); await s.waitForFunction(() => !/정찰/.test(document.querySelector('.body').textContent), null, { timeout: 20000 });
  ok('첫 몬스터 문제 화면', !!(await s.$('.qwrap')));
  let tag = '';
  for (let i = 0; i < 70 && !tag; i++) { await s.waitForTimeout(1000); tag = await s.evaluate(() => (document.body.innerText.match(/(😡 분노 · )?[^\s]{1,3} ?[가-힣]{1,4} 공격!|💢 강타!|💥 몬스터 공격!/) || [''])[0]); }
  await s.screenshot({ path: `${SHOTS}/picatk-phone.png` });
  ok('공격이 옴(70초 안)', !!tag, tag || '없음');
  ok('멈춤(💥 몬스터 공격!)이 아님', !!tag && !/몬스터 공격!/.test(tag), tag);
  if (WANT) ok(`기대 공격 = ${WANT}`, tag.includes(WANT), tag);
  console.log(errs.length ? `❌ ${errs.length}\n${errs.join('\n')}` : '✅ 모두 통과'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
