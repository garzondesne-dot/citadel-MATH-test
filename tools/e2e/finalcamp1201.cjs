// 📝 마지막 설문 = 내 캠프 특별 배너 (에뮬레이터 · 📜 12/1 「이전에 특별 배너로 내 캠프에서 설문하던 방식 그대로」)
//   ① 12월 마무리 설문이 열려 있고 안 냈으면 = 12월 먼저(마지막 설문 단추 없음) ② 12월을 냈거나 없으면 = 📝 마지막 설문 띠 · 단추 · 할 일 줄
//   ③ 빈칸 보내기 막힘 → 채워 보내기 = surveyF 익명 1건 + surveyFDone ④ 단추 사라짐 · 새로 고침 뒤에도 (문항은 시험용 꾸민 글)
const { chromium } = require('playwright');
const { rest } = require('./_emu.cjs');
const SHOTS = process.argv[2] || '.', B = 'http://localhost:4173/', E = 'emu=127.0.0.1';
(async () => {
  await rest('', 'DELETE'); await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-citadel-test/accounts', { method: 'DELETE' }).catch(() => {});
  await rest('', 'PATCH', { roster: { '1-3': { 3: '시험삼', 4: '시험사' } }, rosterMask: { '1-3': { 3: '시*삼', 4: '시*사' } }, prep: { survey: { final: { intro: '시험용 안내', at: 1, items: [{ k: 's5', q: '시험 가' }, { k: 's5', q: '시험 나' }, { k: 'pick', q: '시험 다', opts: ['하나', '둘', '기타'], other: 2 }, { k: 'text', q: '시험 라' }] } } }, survey: { '1-3': { open: true, no: 100 } } });
  const b = await chromium.launch(), errs = [], log = (...a) => console.log(...a), ok = (t, c, d = '') => { log(`${c ? '✅' : '❌'} ${t}${d ? ` · ${d}` : ''}`); if (!c) errs.push(t); };
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.setDefaultTimeout(15000); p.on('dialog', (d) => d.accept());
  await p.goto(`${B}?${E}`); await p.waitForSelector('.title', { timeout: 20000 }); await p.waitForTimeout(800);
  await p.selectOption('select >> nth=0', '1-3'); await p.waitForTimeout(200); await p.selectOption('select >> nth=1', '3'); await p.waitForTimeout(400);
  if (!(await p.$('.pw:has(small)'))) await p.click('.lk:has-text("가입")');
  await p.click('.pw >> nth=0'); for (const k of '12341234') await p.click(`.pad button:text-is("${k}")`);
  await p.waitForTimeout(200); await p.click('.title .act .pmain'); await p.waitForTimeout(3500);
  const hero = await p.$('[data-k="first-hero"], .fh'); if (hero) { const go = await p.$('.fh .pmain, [data-k="first-hero"] .pmain'); if (go) await go.click().catch(() => {}); await p.waitForTimeout(800); }
  await p.waitForSelector('[data-k="sv-open"]', { timeout: 8000 }).catch(() => {});
  ok('① 12월 설문이 남아 있으면 = 12월 먼저 · 마지막 설문 단추 없음', !!(await p.$('[data-k="sv-open"]')) && !(await p.$('[data-k="fv-open"]')));
  await rest('xp/1-3/3/log/survey12', 'PUT', { xp: 5, at: 1 }); // 12월 설문 냄 (보상 기록 = 「했음」)
  await p.reload(); await p.waitForTimeout(3500);
  await p.waitForSelector('[data-k="fv-open"]', { timeout: 8000 }).catch(() => {});
  ok('② 12월을 낸 뒤 = 📝 마지막 설문 단추 (제출 모드면 할 일 줄)', !(await p.$('[data-k="sv-open"]')) && !!(await p.$('[data-k="fv-open"]')));
  ok('② 처음 들어올 때 띠 「마지막 설문이 있어요」', !!(await p.$('[data-k="fv-band"]')));
  await p.screenshot({ path: `${SHOTS}/fv-camp.png` });
  await p.click('[data-k="fv-open"]'); await p.waitForSelector('[data-k="final-survey"]', { timeout: 5000 }).catch(() => {});
  ok('③ 단추 = 마지막 설문 창 · 안내 글', /시험용 안내/.test(await p.$eval('[data-k="final-survey"]', (x) => x.textContent).catch(() => '')));
  ok('③ 체크 칸 3개 · 체크 전 문항 누름 = 안 고름', (await p.$$('[data-k^="sv-ack-"]')).length === 3 && (await (async () => { await p.click('[data-fv="0-4"]'); return !(await p.$('[data-fv="0-4"].on')); })()));
  for (const i of [0, 1, 2]) await p.click('[data-k="sv-ack-' + i + '"] input');
  await p.click('.sheet button:has-text("보내기")'); await p.waitForTimeout(500);
  ok('③ 빈칸 보내기 = 막힘', !(await rest('surveyF/1-3')) && /1번을 골라/.test(await p.$eval('.sheet', (x) => x.textContent)));
  await p.click('[data-fv="0-4"]'); await p.click('[data-fv="1-5"]'); await p.click('[data-fp="2-2"]'); await p.fill('[data-k="final-other-2"]', '시험 기타'); await p.fill('[data-k="final-text-3"]', '시험 한마디');
  await p.screenshot({ path: `${SHOTS}/fv-sheet.png` });
  await p.click('.sheet button:has-text("보내기")'); await p.waitForTimeout(2000);
  const fa = (await rest('surveyF/1-3')) || {}, one = Object.values(fa)[0] || {};
  ok('③ surveyF 익명 1건(번호 · 이름 없음) + surveyFDone 1-3/3', Object.keys(fa).length === 1 && JSON.stringify(one.a) === JSON.stringify([4, 5, 2, '시험 한마디']) && one.o?.['2'] === '시험 기타' && !/"(n|num|no|uid|name)"/.test(JSON.stringify(one)) && (await rest('surveyFDone/1-3/3')) === true, JSON.stringify(one));
  const gone = !(await p.$('[data-k="fv-open"]')); await p.reload(); await p.waitForTimeout(3500); const gone2 = !(await p.$('[data-k="fv-open"]')) && !(await p.$('[data-todo="final-survey"]'));
  ok('④ 단추 사라짐 · 새로 고침 뒤에도', gone && gone2);
  ok('가로 넘침 0', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  console.log(errs.length ? `❌ ${errs.length}\n${errs.join('\n')}` : '✅ 모두 통과'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
