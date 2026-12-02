// 🎯 12/2 캠프 「오늘의 한 걸음」 카드 (에뮬레이터 · 머리 🔨)
//   학생 1-3 · 3번 · 날짜 12/2(기말 12/10 = D-8) · 상태를 하나씩 바꿔 카드가 ①→②→③→④→⑤→⑥→⑦ 로 바뀌는지
//   + 「다른 할 일 n개 ▾」 펼침 · 설문 · D-day 띠가 따로 안 뜸 · 360 / 390 넘침 0 · ④ 단추 → 허수아비 그 차시 카드
const { chromium } = require('playwright');
const { rest } = require('./_emu.cjs');
const SHOTS = process.argv[2] || '.', B = 'http://localhost:4173/', E = 'emu=127.0.0.1';
const at0 = Date.UTC(2026, 10, 12, 2), NOW = Date.parse('2026-12-02T03:00:00Z');
const CASTLE1 = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../src/subjects/common-math2/trial/castle-1.json'), 'utf8'));
const monsAll = (v) => Object.fromEntries(['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8'].map((m) => [m, v]));
(async () => {
  await rest('', 'DELETE'); await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-citadel-test/accounts', { method: 'DELETE' }).catch(() => {});
  await rest('', 'PATCH', { roster: { '1-3': { 3: '시험삼' } }, rosterMask: { '1-3': { 3: '시*삼' } }, held: { '1-3': { 'set-05': 1 } },
    records: { '1-3': { 3: { 'set-05': { at: at0, code: 'X', no: 5, mons: monsAll('x'), bossM: 'oooooo' } } } },
    school: { live: { cls: '1-3', code: '777777', lesson: 'set-09', at: NOW } }, rooms: { 777777: { meta: { lesson: 'set-09' }, state: { step: 0 } } },
    survey: { '1-3': { open: true, no: 100, at: NOW } }, prep: { addons: { castle: { [CASTLE1.id || 'eval-1']: CASTLE1 } } } });
  const b = await chromium.launch(), errs = [], ok = (t, c, d = '') => { console.log(`${c ? '✅' : '❌'} ${t}${d ? ` · ${d}` : ''}`); if (!c) errs.push(t); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript((T) => { const D0 = Date, off = T - D0.now(); class FD extends D0 { constructor(...a) { super(...(a.length ? a : [D0.now() + off])); } static now() { return D0.now() + off; } } globalThis.Date = FD; }, NOW);
  const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.setDefaultTimeout(15000);
  await p.goto(`${B}?${E}`); await p.waitForSelector('.title', { timeout: 20000 }); await p.waitForTimeout(800);
  await p.selectOption('select >> nth=0', '1-3'); await p.waitForTimeout(200); await p.selectOption('select >> nth=1', '3'); await p.waitForTimeout(400);
  if (!(await p.$('.pw:has(small)'))) await p.click('.lk:has-text("가입")');
  await p.click('.pw >> nth=0'); for (const k of '12341234') await p.click(`.pad button:text-is("${k}")`);
  await p.waitForTimeout(200); await p.click('.title .act .pmain'); await p.waitForTimeout(3500);
  const hero = await p.$('.fh .pmain, [data-k="first-hero"] .pmain'); if (hero) { await hero.click().catch(() => {}); await p.waitForTimeout(800); }
  await p.waitForSelector('.camp'); await p.waitForTimeout(2000);
  for (const s of ['[data-k="exam-cutin"] button', '.stunews button']) { const x = await p.$(s); if (x) { await x.click().catch(() => {}); await p.waitForTimeout(500); } }
  const uid = await p.evaluate(() => window.__uid?.() ?? null);
  const card = async () => ({ k: await p.getAttribute('[data-k="step"]', 'data-step').catch(() => null), t: ((await p.textContent('[data-k="step"]').catch(() => '')) || '').replace(/\s+/g, ' ').trim() });
  const wait = async (k, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if ((await card()).k === k) return true; await p.waitForTimeout(500); } return false; };
  const fit = async () => p.evaluate(() => [...document.querySelectorAll('[data-k="step"], [data-k="step"] *')].every((e) => { const r = e.getBoundingClientRect(); return r.right <= innerWidth + 0.5 && r.left >= -0.5; }) && document.documentElement.scrollWidth <= innerWidth);
  const both = async (name) => { for (const w of [360, 390]) { await p.setViewportSize({ width: w, height: w === 360 ? 740 : 844 }); await p.waitForTimeout(400); await p.locator('[data-k="step"]').scrollIntoViewIfNeeded().catch(() => {}); ok(`   ${name} ${w} 넘침 0`, await fit()); await p.screenshot({ path: `${SHOTS}/${name}-${w}.png` }); } };

  // ① 수업 열림
  ok('① 수업 열림 = 「⚔ 지금 수업 중이에요」', await wait('raid'), (await card()).t);
  ok('   설문 띠 · D-day 띠 따로 안 뜸', !(await p.$('[data-k="sv-band"]')) && !(await p.$('[data-k="exam-band"]')) && !(await p.$('[data-k="sv-open"]')));
  const more = ((await p.textContent('[data-k="step-more"]').catch(() => '')) || '').trim();
  ok('   「다른 할 일 n개 ▾」', /^다른 할 일 \d+개 ▾$/.test(more), more);
  await both('C1-raid');
  await p.click('[data-k="step-more"]'); await p.waitForTimeout(300);
  const list = await p.$$eval('[data-k="step-list"] button', (x) => x.map((e) => e.getAttribute('data-step')));
  ok('   펼침 = 설문 · 모의전 · 오답노트 · 성채 순서', list.join() === 'survey,mock,note,castle', list.join());
  await both('C1-more');
  await p.click('[data-k="step-more"]');

  // ② 설문
  await rest('school/live', 'DELETE'); await p.reload(); await p.waitForSelector('.camp'); await p.waitForTimeout(2500);
  for (const s of ['[data-k="exam-cutin"] button', '.stunews button']) { const x = await p.$(s); if (x) { await x.click().catch(() => {}); await p.waitForTimeout(500); } }
  ok('② 설문 = 「📝 한 학기를 돌아봐 줘요 · 5분」', await wait('survey'), (await card()).t);
  await both('C2-survey');

  // ③ 모의전 안 풂 (설문 닫힘)
  await rest('survey/1-3', 'PATCH', { open: false }); await p.waitForTimeout(500);
  ok('③ 모의전 = 「📄 무지의 마왕까지 D-8 · 모의전 한 번」', await wait('mock') && /무지의 마왕까지 D-8 · 모의전 한 번/.test((await card()).t), (await card()).t);
  await both('C3-mock');
  await p.click('[data-k="step-go"]'); await p.waitForTimeout(800);
  ok('   [모의전 도전] → 모의전 화면', !!(await p.$('[data-k="mock-exam"]')));
  await p.click('[data-k="mock-exam"] .back'); await p.waitForTimeout(800);

  // ④ 꼭 볼 개념 (모의전 기록 · 5차시 안 봄)
  await rest('bonus/1-3/3/mock', 'PUT', { best: 3, tries: 1, at: NOW - 3600e3, top: [{ lid: 'set-05', c: '여집합과 차집합' }] }); await p.waitForTimeout(500);
  ok('④ 꼭 볼 개념 = 「📄 기말 전 꼭 볼 개념: 여집합과 차집합」', await wait('focus') && /기말 전 꼭 볼 개념: 여집합과 차집합/.test((await card()).t), (await card()).t);
  await both('C4-focus');
  await p.click('[data-k="step-go"]'); await p.waitForTimeout(1800);
  ok('   [허수아비로] → 허수아비 5차시 카드 빛남', !!(await p.$('[data-k="dummy-list"] .card.focus[data-lesson="set-05"]')));
  await p.screenshot({ path: `${SHOTS}/C4-go-dummy.png` });
  await p.click('.sheet .x, button.x[aria-label="닫기"]'); await p.waitForTimeout(800);
  ok('   허수아비 닫으면 캠프 (창 없음)', !(await p.$('[data-k="dummy-list"]')));

  // ⑤ 오답노트 (모의전 뒤 5차시 허수아비 한 판 = 본 것)
  await rest('bonus/1-3/3/set-05/m1', 'PUT', { at: NOW - 60e3, tries: 1 }); await p.waitForTimeout(500);
  ok('⑤ 오답노트 = 「📒 넘어졌던 문제 n개가 기다려요」', await wait('note') && /넘어졌던 문제 \d+개가 기다려요/.test((await card()).t), (await card()).t);
  await both('C5-note');

  // ⑥ 성채 (수업 기록 다 맞힘 = 오답 0 · 진도 5 → 성채 방 열림)
  await rest('records/1-3/3/set-05/mons', 'PUT', monsAll('o')); await p.waitForTimeout(500);
  ok('⑥ 성채 = 「🏰 n층 방이 열려 있어요」', await wait('castle') && /🏰 \d+층 방이 열려 있어요/.test((await card()).t), (await card()).t);
  await both('C6-castle');

  // ⑦ 그 밖
  await rest('records/1-3/3', 'DELETE'); await rest('prep/addons/castle', 'DELETE'); await p.reload(); await p.waitForSelector('.camp'); await p.waitForTimeout(2000); // 성채 팩 = 앱 시작 때 받음
  ok('⑦ 그 밖 = 「🎯 오늘도 한 판, 허수아비」 · 다른 할 일 없음', await wait('dummy') && !(await p.$('[data-k="step-more"]')), (await card()).t);
  await both('C7-dummy');
  void uid;
  console.log(errs.length ? `❌ ${errs.length}\n${errs.join('\n')}` : '✅ 모두 통과'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
