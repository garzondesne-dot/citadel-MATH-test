// 📝 12월 설문 + 마지막 설문 합침 (에뮬레이터 · 📜 12/1 선생님 「설문이 두 개야? → 합쳐야지」)
//   ① 캠프 = 12월 설문 단추 하나만 (마지막 설문 따로 뜨지 않음)
//   ② 안 낸 학생 = 1 ~ 25 + 「F. 한 학기 돌아보기」 체크 한 줄 → 26 ~ 30(서버 마지막 설문 2 · 4 · 5 · 9 · 10번) → 보내기 = surveyA 1건 + surveyF 그 번호 자리만 + surveyFDone
//   ③ 이미 마지막 설문을 낸 학생 = 26 ~ 30 안 보임 · 12월 몫만 (문항 글 = 시험용 꾸민 글)
const { chromium } = require('playwright');
const { rest } = require('./_emu.cjs');
const SHOTS = process.argv[2] || '.', B = 'http://localhost:4173/', E = 'emu=127.0.0.1';
const DOC = { intro: '시험용 안내', at: 1, items: [
  { k: 's5', q: '시험 1' }, { k: 's5', q: '시험 2' }, { k: 's5', q: '시험 3' }, { k: 's5', q: '시험 4' }, { k: 's5', q: '시험 5' }, { k: 's5', q: '시험 6' },
  { k: 'pick', q: '시험 7', opts: ['가', '나', '기타'], other: 2 }, { k: 'pick', q: '시험 8', opts: ['가', '나'], other: -1 }, { k: 'pick', q: '시험 9', opts: ['좋다', '같다', '싫다'], other: -1 }, { k: 'text', q: '시험 10' }, { k: 'text', q: '시험 11' },
] };
(async () => {
  await rest('', 'DELETE'); await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-citadel-test/accounts', { method: 'DELETE' }).catch(() => {});
  await rest('', 'PATCH', { roster: { '1-3': { 3: '시험삼', 4: '시험사' } }, rosterMask: { '1-3': { 3: '시*삼', 4: '시*사' } }, prep: { survey: { final: DOC } }, survey: { '1-3': { open: true, no: 100 } } });
  const b = await chromium.launch(), errs = [], log = (...a) => console.log(...a), ok = (t, c, d = '') => { log(`${c ? '✅' : '❌'} ${t}${d ? ` · ${d}` : ''}`); if (!c) errs.push(t); };
  async function login(num) {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.setDefaultTimeout(15000); p.on('dialog', (d) => d.accept());
    await p.goto(`${B}?${E}`); await p.waitForSelector('.title', { timeout: 20000 }); await p.waitForTimeout(800);
    await p.selectOption('select >> nth=0', '1-3'); await p.waitForTimeout(200); await p.selectOption('select >> nth=1', String(num)); await p.waitForTimeout(400);
    if (!(await p.$('.pw:has(small)'))) await p.click('.lk:has-text("가입")');
    await p.click('.pw >> nth=0'); for (const k of '12341234') await p.click(`.pad button:text-is("${k}")`);
    await p.waitForTimeout(200); await p.click('.title .act .pmain'); await p.waitForTimeout(3500);
    const hero = await p.$('[data-k="first-hero"], .fh'); if (hero) { const go = await p.$('.fh .pmain, [data-k="first-hero"] .pmain'); if (go) await go.click().catch(() => {}); await p.waitForTimeout(800); }
    await p.waitForSelector('[data-k="sv-open"]', { timeout: 10000 }).catch(() => {});
    return p;
  }
  async function fill12(p) {
    for (const i of [0, 1]) await p.click(`[data-k="sv-ack-${i}"] input`);
    for (let n = 1; n <= 20; n++) if (n !== 12) await p.click(`[data-sv="${n}-${n === 13 ? 0 : 4}"]`);
    for (const [n, k] of [[12, 0], [21, 1], [22, 0]]) await p.click(`[data-pk="${n}-${k}"]`);
    await p.click('[data-mk="25-2"]');
  }
  // ② 안 낸 학생 (3번)
  const p = await login(3);
  ok('① 캠프 = 12월 설문 단추 하나만 (마지막 설문 단추 없음)', !!(await p.$('[data-k="sv-open"]')) && !(await p.$('[data-k="fv-open"]')) && !(await p.$('[data-k="fv-band"]')));
  await p.click('[data-k="sv-open"]'); await p.waitForSelector('[data-k="survey12"]'); await p.waitForSelector('[data-k="sv12-x"]', { timeout: 8000 }).catch(() => {});
  const xq = await p.$$eval('[data-k="sv12-x"] [data-q]', (x) => x.map((e) => `${e.getAttribute('data-q')}:${e.querySelector('p')?.textContent?.replace(/\s+/g, ' ').trim()}`));
  ok('② 26 ~ 30 = 서버 마지막 설문 2 · 4 · 5 · 9 · 10번 글 · 「F. 한 학기 돌아보기」', xq.length === 5 && /^26:26\. 시험 2/.test(xq[0]) && /^29:29\. 시험 9/.test(xq[3]) && /^30:30\. 시험 10/.test(xq[4]) && /F\. 한 학기 돌아보기/.test(await p.textContent('[data-k="survey12"]')), xq.join(' | '));
  await fill12(p);
  await p.click('.sheet button:has-text("보내기")'); await p.waitForTimeout(500);
  ok('② 「한 학기를 돌아보며」 체크 전 보내기 = 막힘', !(await rest('surveyA/1-3')) && /한 학기를 돌아보며/.test(await p.$eval('.sheet', (x) => x.textContent)));
  await p.click('[data-k="sv12-x"] [data-xv="26-5"]'); ok('② 체크 전 26번 누름 = 안 고름', !(await p.$('[data-xv="26-5"].on')));
  await p.locator('[data-k="sv-acks"]').last().locator('input').click();
  await p.click('[data-xv="26-5"]'); await p.click('[data-xv="27-4"]'); await p.click('[data-xv="28-3"]'); await p.click('[data-xp="29-0"]'); await p.fill('[data-k="sv12-x-30"]', '시험 한 문장');
  await p.locator('[data-q="26"]').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${SHOTS}/merge-x.png` });
  await p.click('.sheet button:has-text("보내기")'); await p.waitForTimeout(2500);
  const A = (await rest('surveyA/1-3')) || {}, F = (await rest('surveyF/1-3')) || {}, f1 = Object.values(F)[0] || {};
  ok('② surveyA 1건(12월 v4) + surveyF 1건 = 원래 번호 자리만 {1:5,3:4,4:3,8:0,9:글} + surveyFDone', Object.keys(A).length === 1 && Object.values(A)[0].v === 4 && Object.keys(F).length === 1 && JSON.stringify([1, 3, 4, 8, 9].map((i) => (f1.a || {})[i])) === JSON.stringify([5, 4, 3, 0, '시험 한 문장']) && [0, 2, 5, 6, 7, 10].every((i) => (f1.a || {})[i] == null) && (await rest('surveyFDone/1-3/3')) === true, JSON.stringify(f1));
  ok('② 보낸 뒤 단추 사라짐', !(await p.$('[data-k="sv-open"]')));
  // ③ 이미 마지막 설문을 낸 학생 (4번) = 26 ~ 30 건너뜀
  await rest('surveyFDone/1-3/4', 'PUT', true);
  const q = await login(4);
  await q.click('[data-k="sv-open"]'); await q.waitForSelector('[data-k="survey12"]'); await q.waitForTimeout(2500);
  ok('③ 이미 마지막 설문 낸 학생 = 26 ~ 30 안 보임 · 25문항', !(await q.$('[data-k="sv12-x"]')) && (await q.$$eval('[data-k="survey12"] [data-q]', (x) => x.length)) === 25);
  await fill12(q); await q.click('.sheet button:has-text("보내기")'); await q.waitForTimeout(2500);
  ok('③ 12월 몫만 저장 (surveyA 2건 · surveyF 그대로 1건)', Object.keys((await rest('surveyA/1-3')) || {}).length === 2 && Object.keys((await rest('surveyF/1-3')) || {}).length === 1);
  ok('가로 넘침 0', await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  console.log(errs.length ? `❌ ${errs.length}\n${errs.join('\n')}` : '✅ 모두 통과'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
