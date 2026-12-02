// 🏰 📜 12/2 선생님 「10개 모두」 D — 숫자 보기 → 숫자 직접 입력 (교사 👁 미리 보기 = 학생 화면 그대로 · 이 기기 저장)
//   eval-3 q14 (12 · 2/3) · q15 (10) → 입력 꼴 · 틀리면 💡 힌트 · 까닭 줄 · 맞으면 처치
//   NODE_PATH=$(npm root -g) node tools/e2e/castleD1202.cjs <그림 폴더> [더 올릴 팩.json …]
const { chromium } = require('playwright');
const path = require('path');
const SHOTS = process.argv[2] || '.', B = 'http://localhost:4173/', DIR = path.join(__dirname, '../pack-upload/castle');
const EXTRA = process.argv.slice(3);
(async () => {
  const b = await chromium.launch(), errs = [], out = [];
  const ok = (n, c, i = '') => { out.push(`${c ? '✅' : '❌'} ${n}${i ? ` · ${i}` : ''}`); if (!c) errs.push(n); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const t = await ctx.newPage(); t.on('pageerror', (e) => errs.push(String(e)));
  await t.goto(B + '?role=teacher'); await t.evaluate(() => localStorage.clear()); await t.reload(); await t.waitForSelector('.tabs');
  await t.click('.tabs button:has-text("차시 팩")'); await t.click('[data-k="castle-go"]'); await t.waitForSelector('[data-k="addons"]');
  const closeTop = async () => { const xs = t.locator('button.x[aria-label="닫기"]:visible'); if (await xs.count()) await xs.last().click().catch(() => {}); else await t.locator('.bg').last().click({ position: { x: 5, y: 5 } }).catch(() => {}); await t.waitForTimeout(250); };
  const toCastle = async () => { if (await t.$('[data-k="addons"]')) return; for (let i = 0; i < 4 && (await t.$('.sheet')); i++) await closeTop(); await t.click('[data-k="castle-go"]'); await t.waitForSelector('[data-k="addons"]'); };
  const up = async (f) => { await toCastle(); await t.click('[data-k="addon-up"]'); await t.waitForSelector('[data-k="packup"]'); await t.setInputFiles('[data-k="packfile"]', f); await t.waitForSelector('[data-k="packsum"]'); await t.waitForTimeout(200); await t.click('.sheet .btn.pmain'); await t.waitForSelector('.sheet .ok'); await closeTop(); };
  const files = [path.join(DIR, 'eval-3.json'), ...EXTRA];
  for (const f of files) await up(f);
  const kind = () => t.evaluate(() => { const d = document.querySelector('.drun'); if (!d) return 'none'; if (d.querySelector('.rune')) return 'number'; if (d.querySelector('input.txt, textarea.txt')) return 'text'; if (d.querySelector('.opts .opt')) return 'choice'; return 'other'; });
  const qtext = () => t.$eval('.drun .q2', (e) => e.textContent.replace(/\s+/g, ' ').trim()).catch(() => '');
  const main = async () => { await t.waitForFunction(() => { const x = document.querySelector('.drun button.pmain'); return x && !x.disabled; }, null, { timeout: 15000 }); await t.click('.drun button.pmain'); await t.waitForTimeout(700); };
  const play = async (pack, rid, tag) => {
    await toCastle(); await t.click(`[data-k="addon-card"][data-id="${pack}"]`); await t.click('.sheet [data-k="addon-look"]'); await t.waitForSelector('[data-k="castle"] [data-room]');
    await t.click(`[data-room="${rid}"]`); await t.waitForSelector('.drun .q2', { timeout: 10000 });
    const seen = [];
    for (let s = 0; s < 8; s++) { // 한 판 = 모두 틀리게 (숫자 99 · 글 7/8 · 고르기 첫 보기)
      const k = await kind(); if (k === 'none' || !(await t.$('.drun .q2'))) break;
      const q = await qtext(); if (seen.length && seen[seen.length - 1].endsWith(q.slice(-28))) break; seen.push(`${k}:${q.slice(-28)}`);
      if (k === 'number' || k === 'text') await t.screenshot({ path: `${SHOTS}/D-${tag}-${s}-input.png` });
      if (k === 'number') { await t.click('.drun .rune[aria-label="룬 9"]'); await t.click('.drun .rune[aria-label="룬 9"]'); } else if (k === 'text') await t.fill('.drun .txt', '7/8'); else if (k === 'choice') await t.click('.drun .opts .opt >> nth=0'); else break;
      const btn = await t.textContent('.drun button.pmain').catch(() => ''); await main(); if (!/다음/.test(btn)) break;
    }
    await t.waitForTimeout(2500); await t.screenshot({ path: `${SHOTS}/D-${tag}-result.png` });
    for (let i = 0; i < 4; i++) { const x = await t.$('.drun button.pmain:has-text("틀린"), .drun button.pmain:has-text("다시")'); if (x) { await x.click().catch(() => {}); await t.waitForTimeout(1200); break; } await t.waitForTimeout(800); }
    const after = (await t.textContent('.drun').catch(() => '')).replace(/\s+/g, ' ');
    const hint = !!(await t.$('.drun [data-k="hint"]:visible, .drun [data-k="hint-nudge"]:visible')), why = (await t.$$eval('.drun .why, .drun [data-k*="why"], .drun [data-k*="sol"]', (x) => x.filter((e) => e.offsetParent).map((e) => e.textContent.trim().slice(0, 40)))).join(' / '), kk = await kind();
    out.push(`   ${tag} 다시 풀기: 꼴 ${kk} · 💡 ${hint ? '단추 있음' : '없음'} · 까닭 「${why}」`);
    await t.screenshot({ path: `${SHOTS}/D-${tag}-retry.png`, fullPage: true });
    void after;
    out.push(`   ${tag} 본 소문항: ${seen.join(' | ')}`);
    await t.click('.drun .quit').catch(() => {}); await t.waitForTimeout(300);
    await t.goto(B + '?role=teacher'); await t.waitForSelector('.tabs'); await t.click('.tabs button:has-text("차시 팩")'); await t.click('[data-k="castle-go"]'); await t.waitForSelector('[data-k="addons"]'); // 다음 방 = 새로 열기 (이 기기 저장 그대로)
    return seen;
  };
  // 소레이드 방(q14) = 다 맞히며 끝까지 → 숫자 · 분수 입력 꼴 + 맞힌 뒤 근거 줄(까닭 고르기)
  const E3 = require(path.join(DIR, 'eval-3.json')), nz = (x) => String(x).replace(/\s+/g, '').replace(/−/g, '-');
  const playRight = async (P, rid, tag) => {
    const room = P.rooms.find((r) => r.id === rid), all = room.vers.flat();
    await toCastle(); await t.click(`[data-k="addon-card"][data-id="${P.id}"]`); await t.click('.sheet [data-k="addon-look"]'); await t.waitForSelector('[data-k="castle"] [data-room]');
    await t.click(`[data-room="${rid}"]`); await t.waitForSelector('.drun .q2', { timeout: 10000 });
    const seen = [], whys = [];
    for (let s = 0; s < 14; s++) {
      await t.waitForTimeout(600);
      const wq = await t.$('.drun .wq'); if (wq) { const wt = await wq.textContent(), w = all.find((q) => q.why && nz(q.why.pre || '').length && nz(wt).includes(nz(q.why.pre).slice(0, 12))); whys.push(wt.trim().slice(0, 30)); await t.screenshot({ path: `${SHOTS}/D-${tag}-why-${s}.png` }); await t.click(`.drun .opts .opt >> nth=${w ? w.why.answer : 0}`); await t.waitForTimeout(600); continue; }
      const k = await kind(); if (k === 'none' || !(await t.$('.drun .q2'))) break;
      const sq = (x) => nz(x).replace(/[①-⑳⑴-⑽\d]/g, ''), qt = sq(await qtext()), q = all.find((x) => qt.endsWith(sq(String(x.q).split('\n').pop()).slice(-14))); if (!q) { seen.push(`${k}:?`); break; }
      const right = nz(q.ch ? q.ch[Number(q.a)] : q.a); seen.push(`${k}:${right}`);
      if (k === 'number') { await t.screenshot({ path: `${SHOTS}/D-${tag}-${s}-input.png` }); if (right.startsWith('-')) await t.click('.drun .rune-neg'); for (const d of right.replace('-', '')) await t.click(`.drun .rune[aria-label="룬 ${d}"]`); }
      else if (k === 'text') { await t.screenshot({ path: `${SHOTS}/D-${tag}-${s}-input.png` }); await t.fill('.drun .txt', right); }
      else if (k === 'choice') { const os = await t.$$eval('.drun .opts .opt', (x) => x.map((e) => e.textContent.replace(/\s+/g, '').replace(/−/g, '-'))); await t.click(`.drun .opts .opt >> nth=${Math.max(0, os.findIndex((o) => o.includes(right)))}`); }
      else break;
      await main();
    }
    await t.screenshot({ path: `${SHOTS}/D-${tag}-end.png` });
    const says = (await t.textContent('.drun').catch(() => '')).replace(/\s+/g, ' ');
    out.push(`   ${tag} 다 맞히기: ${seen.join(' → ')} · 근거 줄 ${whys.length}번 (${whys.join(' / ')})`);
    await t.goto(B + '?role=teacher'); await t.waitForSelector('.tabs'); await t.click('.tabs button:has-text("차시 팩")'); await t.click('[data-k="castle-go"]'); await t.waitForSelector('[data-k="addons"]');
    return { seen, whys, says };
  };
  const r14 = await playRight(E3, 'q14', 'q14');
  ok('q14 숫자 소문항 2개 = 숫자 입력 · 분수 = 글 입력 · 맞힘', r14.seen.includes('number:12') && r14.seen.includes('text:2/3'), r14.seen.join(' → '));
  ok('q14 입력 꼴 소문항 뒤 📜 나의 풀이(까닭 줄) 그대로 쌓임 (≥ 2√36 = 12 · xy = 2/3 · 49)', /2√36 = 12/.test(r14.says) && /xy = 2\/3/.test(r14.says) && /49/.test(r14.says)); // 근거 고르기(why) = 🔥 한 판 더 판에서만 (문항 꼴 상관없음 · raid.ts chainRecord)
  const s15 = await play('eval-3', 'q15', 'q15');
  ok('q15 첫 소문항 = 숫자 입력', /^number:/.test(s15[0] || ''), s15[0]);
  for (const f of EXTRA) { const P = require(path.resolve(f)); for (const r of P.rooms) if (['q06', 'q10', 'q13'].includes(r.id)) { const s = await play(P.id, r.id, `${P.id}-${r.id}`); ok(`${P.id} ${r.id} 첫 소문항 = 숫자 입력`, /^number:/.test(s[0] || ''), s[0]); } }
  console.log(out.join('\n'));
  console.log(errs.length ? `❌ 오류 ${errs.length}\n${errs.join('\n')}` : '✅ 오류 0'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
