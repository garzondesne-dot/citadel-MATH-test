// 🎬 12/1 차원문 영상 다시 보기 (에뮬레이터 · 머리 🔨): 학생 캠프 「🎬 차원문 영상」 단추
//   ① 그 반이 문을 열기 전 = 단추 없음 ② 교사 「🌀 문 열기」 뒤(school/gate/door/{반}) = 단추 · 누르면 화면 가득 영상 · ✕ 닫기 ③ 영상 파일 = 게임 서버 mp4
const { chromium } = require('playwright');
const { rest } = require('./_emu.cjs');
const SHOTS = process.argv[2] || '.', B = 'http://localhost:4173/', E = 'emu=127.0.0.1';
(async () => {
  await rest('', 'DELETE'); await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-citadel-test/accounts', { method: 'DELETE' }).catch(() => {});
  await rest('', 'PATCH', { roster: { '1-3': { 3: '시험삼' } }, rosterMask: { '1-3': { 3: '시*삼' } } });
  const b = await chromium.launch(), errs = [], ok = (t, c, d = '') => { console.log(`${c ? '✅' : '❌'} ${t}${d ? ` · ${d}` : ''}`); if (!c) errs.push(t); };
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.setDefaultTimeout(15000);
  await p.goto(`${B}?${E}`); await p.waitForSelector('.title', { timeout: 20000 }); await p.waitForTimeout(800);
  await p.selectOption('select >> nth=0', '1-3'); await p.waitForTimeout(200); await p.selectOption('select >> nth=1', '3'); await p.waitForTimeout(400);
  if (!(await p.$('.pw:has(small)'))) await p.click('.lk:has-text("가입")');
  await p.click('.pw >> nth=0'); for (const k of '12341234') await p.click(`.pad button:text-is("${k}")`);
  await p.waitForTimeout(200); await p.click('.title .act .pmain'); await p.waitForTimeout(3500);
  const hero = await p.$('.fh .pmain, [data-k="first-hero"] .pmain'); if (hero) { await hero.click().catch(() => {}); await p.waitForTimeout(800); }
  await p.waitForSelector('.camp'); await p.waitForTimeout(1500);
  ok('① 문 열기 전 = 🎬 단추 없음', !(await p.$('[data-k="gate-replay"]')));
  await p.screenshot({ path: `${SHOTS}/replay-before.png` });
  await rest('school/gate/door/1-3', 'PUT', Date.now()); await p.waitForTimeout(2000);
  ok('② 교사 문 열기 뒤 = 🎬 단추 (새로 고침 없이)', !!(await p.$('[data-k="gate-replay"]')));
  await p.locator('[data-k="gate-replay"]').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${SHOTS}/replay-after.png` });
  await p.click('[data-k="gate-replay"]'); await p.waitForSelector('[data-k="gate-replay-video"]'); await p.waitForTimeout(2500);
  const v = await p.$eval('[data-k="gate-replay-video"]', (x) => ({ src: x.currentSrc || x.src, rs: x.readyState, dur: Math.round(x.duration || 0), w: x.videoWidth }));
  ok('누르면 화면 가득 영상 · 서버 mp4 · 길이 118초 · 720p', /video\/gate-ending-v1\.mp4$/.test(v.src) && v.dur === 118 && v.w === 1280, JSON.stringify(v));
  await p.screenshot({ path: `${SHOTS}/replay-play.png` });
  await p.click('[data-k="gate-replay-close"]'); await p.waitForTimeout(500);
  ok('✕ 닫기 = 캠프로', !(await p.$('[data-k="gate-replay-view"]')) && !!(await p.$('.camp')));
  const r = await fetch(`${B}video/gate-ending-v1.mp4`, { method: 'HEAD' }); ok('③ 파일 = 게임 서버 · mp4', r.ok && /mp4/.test(r.headers.get('content-type') || ''), `${r.status} ${r.headers.get('content-type')} ${r.headers.get('content-length')}`);
  console.log(errs.length ? `❌ ${errs.length}\n${errs.join('\n')}` : '✅ 모두 통과'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
