// 📝 마지막 설문 문항 올리기 (📜 11/30 · 교사 📦 팩 탭) — 꾸민 글 붙여 넣기 → 미리 보기 → 💾 저장 = prep/survey/final
//   NODE_PATH=$(npm root -g) node tools/e2e/finalset1130.cjs <폴더> [주소]
const { chromium } = require('playwright');
const SHOTS = process.argv[2] || '.', B = process.argv[3] || 'http://localhost:4173/';
const TXT = '안내: 「시험용 안내」\n| 번호 | 꼴 | 문항 | 왜 |\n|---|---|---|---|\n| 1 | 5점 | 시험 가 | x |\n| 2 | 고르기 | 시험 나 → 예 / 아니오 / 기타(쓰기) | x |\n| 3 | 자유 | 시험 다 | x |\n';
(async () => {
  const b = await chromium.launch(), errs = [], ok = (t, c, d = '') => { console.log(`${c ? '✅' : '❌'} ${t}${d ? ` · ${d}` : ''}`); if (!c) errs.push(t); };
  const t = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); t.on('pageerror', (e) => errs.push(String(e)));
  const txt = async (s) => ((await t.textContent(s).catch(() => '')) || '').replace(/\s+/g, ' ').trim();
  await t.goto(B + '?role=teacher'); await t.evaluate(() => localStorage.clear()); await t.reload(); await t.waitForSelector('.tp');
  await t.click('[data-tab="packs"], button:has-text("차시 팩")').catch(() => {}); await t.waitForSelector('[data-k="packs-tab"]', { timeout: 8000 });
  ok('📦 팩 탭 = 「📝 마지막 설문」 칸', !!(await t.$('[data-k="final-go"]')));
  await t.click('[data-k="final-go"]'); await t.waitForSelector('[data-k="final-set"]');
  ok('처음 = 「아직 없음」', /아직 없음/.test(await txt('[data-k="final-set"]')));
  await t.fill('[data-k="final-paste"]', '아무 글'); ok('표 없는 글 = 알림 · 저장 못 함', /문항 표/.test(await txt('[data-k="final-err"]')) && (await t.$eval('[data-k="final-save"]', (e) => e.disabled)));
  await t.fill('[data-k="final-paste"]', TXT);
  ok('붙여 넣기 = 미리 보기 3문항(5점 · 고르기 · 자유)', /시험 가/.test(await txt('[data-k="final-preview"]')) && /기타\(쓰기\)/.test(await txt('[data-k="final-preview"]')), await txt('[data-k="final-preview"]'));
  await t.screenshot({ path: `${SHOTS}/final-set.png` });
  await t.click('[data-k="final-save"]'); await t.waitForTimeout(400);
  const d = await t.evaluate(() => window.__dbGet('prep/survey/final'));
  ok('💾 저장 = 서버 prep/survey/final', d && d.items.length === 3 && d.intro === '시험용 안내' && d.items[1].other === 2, JSON.stringify(d).slice(0, 160));
  ok('저장 뒤 = 「지금 서버: 3문항」', /3문항/.test(await txt('[data-k="final-cur"]')));
  console.log(errs.length ? `❌ 오류 ${errs.length}\n${errs.join('\n')}` : '✅ 오류 0'); await b.close();
})();
