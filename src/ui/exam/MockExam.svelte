<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import type { Given, LessonPack, Store } from '../../model/types';
  import type { Me } from '../../store/me.svelte';
  import QItem from '../q/QItem.svelte';
  import BottomAction from '../battle/BottomAction.svelte';
  import { EXAM_TXT } from '../../school/examEvent';
  import { EXAM_ART } from '../manifest';
  import { MOCK_GEM, MOCK_MS, MOCK_N, bankOf, drawMock, gradeMock, mergeMock, mockPath, type MockQ, type MockRec } from '../../school/mockExam';
  import { answerOf } from '../../raid/raid';
  import { earnDaily } from '../../model/wallet';
  import { GEM, kstDay } from '../../board/board';
  import { sfx } from '../sound.svelte';
  import { TEST_ADDR } from '../../channel';
  import { reportOf, type Report } from '../../school/mockReport';
  import { visibleCastles } from '../../school/castles.svelte';
  import { castleState, manualOf, progressOf, type CastlePack, type CastleRoom } from '../../school/castle';
  import { mockLocalGet, mockLocalSet } from '../../school/campStep';
  // 📄 모의 시험지 마왕전 (📜 2026-11-25 · 머리 🔨): 시작 화면(안내 고정 문구) → 시험지(흰 종이 · 번호 · 25:00 · 문항 사이 자유 이동 · 맨 끝 제출)
  //   → 한꺼번에 채점 → 마왕 체력이 맞힌 수만큼 깎임 · 10/10 = 쓰러짐 → 틀린 문항 = 정답 · 풀이 · 「그 차시 허수아비로」 → 🔥 다시 도전(새 숫자)
  //   힌트 · 근거 줄 · 기술 · 정찰 · 몬스터 공격 없음 · 기록 = 나만(base 가 있을 때 · bonus/…/mock) · 💎 = 허수아비 복습과 같은 값
  const { S, packs, reach, base = null, cls = '', num = 0, me, save, onclose, onreview, oncastle }: { S: Store; packs: readonly LessonPack[]; reach: number; base?: string | null; /** 📄 12/2 약점 보고서 = 내 기록 (반 · 번호 없으면 기록 없음) */ cls?: string; num?: number; me: Me; save: () => void; onclose: () => void; onreview: (lid: string) => void; /** 🏰 성채 그 층으로 */ oncastle?: (pack: string) => void } = $props();
  const T = EXAM_TXT.mock, bank = untrack(() => bankOf(packs, reach)), byId = untrack(() => new Map(packs.map((L) => [L.id, L])));
  let phase = $state<'intro' | 'paper' | 'result'>('intro'), qs = $state<MockQ[]>([]), given = $state<Given[]>([]), t0 = $state(0), now = $state(Date.now()), ask = $state(false);
  let res = $state<{ ok: boolean[]; n: number; gem: number } | null>(null), hp = $state(1);
  const localWho = untrack(() => (cls && num ? `${cls}-${num}` : 'me')); // 🧪 · 시험 계정 = 이 기기 기록 (캠프 카드용)
  let rec = $state<MockRec | null>(untrack(() => (base ? S.get<MockRec>(mockPath(base)) : (mockLocalGet(localWho) as MockRec | null))));
  const tick = setInterval(() => (now = Date.now()), 500); onDestroy(() => clearInterval(tick));
  const left = $derived(Math.max(0, MOCK_MS - (now - t0))), over = $derived(phase === 'paper' && now - t0 >= MOCK_MS);
  const mmss = (ms: number) => `${String(Math.floor(ms / 60e3)).padStart(2, '0')}:${String(Math.floor((ms % 60e3) / 1e3)).padStart(2, '0')}`;
  const blanks = $derived(given.filter((g) => g == null || g === '' || (Array.isArray(g) && !g.length)).length);
  function start() { sfx('mon-appear-boss', 0.6); qs = drawMock(packs, bank, Math.random, MOCK_N, `m${Date.now().toString(36)}`); given = qs.map(() => null); t0 = Date.now(); now = t0; ask = false; res = null; hp = 1; phase = 'paper'; scrollTo?.({ top: 0 }); }
  function submit() {
    if (blanks && !ask) { ask = true; return; }
    const g = gradeMock(qs, given), at = Date.now();
    let gem = 0;
    if (base && g.n > 0) { const day = kstDay(at), log = S.get<Record<string, unknown>>(`${base.replace(/^bonus\//, 'gem/')}/log`) || {}, done = Object.keys(log).filter((k) => k.startsWith(`mock_${day}_`)).length; if (done < MOCK_GEM.dayMax) { gem = earnDaily(me.wallet, MOCK_GEM.per, day, GEM.dayCap); if (gem) { S.set(`${base.replace(/^bonus\//, 'gem/')}/log/mock_${day}_${done}`, { g: gem, at, why: '📄 모의 시험지' }); save(); } } }
    rep = weak(g.ok); const top = rep.top.map((t) => ({ lid: t.lid, c: t.concept })); // 🎯 12/2 꼭 볼 3가지 = 캠프 「오늘의 한 걸음」 ④
    if (base) { const r = mergeMock(rec, g.n, g.wrongBy, at, top); S.set(mockPath(base), r); rec = r; } else { rec = mergeMock(rec, g.n, g.wrongBy, at, top); mockLocalSet(localWho, { tries: rec.tries, at, top }); }
    res = { ok: g.ok, n: g.n, gem }; phase = 'result'; scrollTo?.({ top: 0 });
    hp = 1; setTimeout(() => { hp = 1 - g.n / qs.length; sfx(g.n === qs.length ? 'finish' : 'smash', 0.6); }, 500);
  }
  if (TEST_ADDR) (globalThis as { __mock?: unknown }).__mock = { fill: (n = MOCK_N) => { given = qs.map((m, i) => (i < n ? answerOf(m.q) : null)); return given.filter((g) => g != null).length; } }; // 🧪 시험 주소만: 앞 n 문항 정답 채우기 → 채운 수(과목 고유 꼴 = 답을 못 만들어 빔)
  const jump = (i: number) => document.querySelector(`[data-k="mx-q"][data-i="${i}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const lessonName = (lid: string) => { const L = byId.get(lid); return L ? `${L.no}차시 ${L.title}` : lid; };
  // 📄 12/2 나의 약점 보고서 (DECISIONS 3762c4d): 틀린 문항마다 내 기록 한 줄씩 · 맨 위 꼭 볼 3가지 · 숫자는 본인 것만 · 저장 없음
  let rep = $state<Report | null>(null);
  // 학생 폰 = 기록 칸은 처음 닿을 때 받기 시작 → 시험지 여는 동안 미리 받아 둠 (채점 때 비어 있지 않게)
  untrack(() => { if (cls && num) { const un = [S.watch(`records/${cls}/${num}`, () => {}), ...(base ? [S.watch(base, () => {})] : [])]; onDestroy(() => un.forEach((u) => u())); } });
  function weak(ok: boolean[]): Report {
    const recs = (cls && num ? S.get<Record<string, never>>(`records/${cls}/${num}`) : null) || {}, bon = (base ? S.get<Record<string, unknown>>(base) : null) || {}, cs: CastlePack[] = visibleCastles();
    const upto = cls && num ? progressOf(S, cls, recs, false) : 0;
    const st = new Map(cs.map((P) => [P.id, castleState(P, upto, (bon[P.id] as Record<string, never>) || {}, false, manualOf(S, P.id, cls))]));
    return reportOf(packs, cs, qs, ok, { recs, bon, castleOpen: (pk: string, r: CastleRoom) => !!cls && !!num && !!st.get(pk)?.isOpen(r) });
  }
  const frame = $derived(phase === 'result' && res && res.n === qs.length ? 3 : phase === 'result' && hp < 1 ? 2 : 0);
</script>

<div class="mx" data-k="mock-exam" data-phase={phase} style:--bg="url({EXAM_ART.bg})">
  <header class="top">
    <button type="button" class="back" aria-label="닫기" onclick={onclose}>‹</button>
    <b class="ttl">{T.name}</b>
    {#if phase === 'paper'}<span class="tm" class:over data-k="mx-time">{over ? T.timeUp : `⏱ ${mmss(left)}`}</span>{/if}
  </header>

  {#if phase === 'intro'}
    <section class="intro">
      <i class="boss" style="background-image:url({EXAM_ART.boss})" aria-hidden="true"></i>
      <p class="notice" data-k="mx-notice">{T.notice}</p>
      <p class="sub" data-k="mx-bank">{T.head(bank.length, Math.min(MOCK_N, bank.length))} · 25분 · 시간이 지나도 계속 풀 수 있어요</p>
      {#if rec?.tries}<p class="sub" data-k="mx-rec">내 기록 · 최고 {rec.best ?? 0} / {MOCK_N} · 도전 {rec.tries}번</p>{/if}
    </section>
    <BottomAction dock={false} mainLabel="📄 시험지 받기" text="📄 시험지 받기" disabled={bank.length < 1} why={bank.length < 1 ? '아직 문제 은행이 비어 있어요' : ''} onmain={start} />
  {:else if phase === 'paper'}
    <div class="paper" data-k="mx-paper">
      <p class="head" data-k="mx-head">{T.head(bank.length, qs.length)}</p>
      <nav class="nums" aria-label="문항으로 가기">{#each qs as _, i (i)}<button type="button" class:on={given[i] != null && given[i] !== ''} onclick={() => jump(i)}>{i + 1}</button>{/each}</nav>
      {#each qs as m, i (i)}
        <div class="q" data-k="mx-q" data-i={i}>
          <b class="no">{i + 1}.</b>
          <div class="qb">{#key m.q}<QItem q={m.q} {i} value={given[i] ?? null} runeLen={4} showNo={false} onchange={(v) => { given[i] = v; ask = false; }} />{/key}</div>
        </div>
      {/each}
    </div>
    <BottomAction dock={false} mainLabel={ask ? `빈칸 ${blanks}개 · 그래도 낼까요?` : '📝 제출'} text={ask ? `빈칸 ${blanks}개 · 그래도 낼까요?` : '📝 제출'} onmain={submit} />
  {:else if phase === 'result' && res}
    <section class="res" data-k="mx-result">
      <div class="bosswrap"><i class="boss big" class:down={frame === 3} style="background-image:url({EXAM_ART.boss});background-position:{(frame / 3) * 100}% 0" aria-hidden="true" data-k="mx-boss" data-frame={frame}></i>
        <div class="hpbar" aria-label="마왕 체력"><i style:width="{hp * 100}%"></i></div></div>
      <p class="score" data-k="mx-score"><b>{res.n}</b> / {qs.length}{#if res.n === qs.length}<em>{T.win}</em>{/if}</p>
      <p class="sub" data-k="mx-resline">{T.result}{#if res.gem} · 💎 +{res.gem}{/if}</p>
      {#if rec}<p class="sub">내 최고 {rec.best ?? 0} / {MOCK_N} · 도전 {rec.tries ?? 0}번</p>{/if}
      {#each qs as m, i (i)}{#if !res.ok[i]}
        <div class="wrong" data-k="mx-wrong">
          <p class="wt"><b>{i + 1}.</b> ❌ {lessonName(m.slot.lid)} · {m.slot.title}</p>
          <div class="ans" inert><QItem q={m.q} {i} value={answerOf(m.q)} runeLen={4} showNo={false} ansLabel="정답" onchange={() => {}} /></div>
          {#if (m.q as { solution?: string }).solution}<p class="sol">💡 {(m.q as { solution?: string }).solution}</p>{/if}
          <button type="button" class="go" data-k="mx-review" onclick={() => onreview(m.slot.lid)}>🎯 그 차시 허수아비로</button>
        </div>
      {/if}{/each}
      {#if rep && rep.cards.length}
        <div class="rep" data-k="mx-report">
          <p class="rh">📄 나의 약점 보고서 <small>내 기록만 · 다른 친구와 비교 없음</small></p>
          {#if rep.top.length}<div class="top3" data-k="mx-top"><b>기말 전 꼭 볼 {rep.top.length}가지</b><ol>{#each rep.top as t, k (k)}<li>{t.concept} <small>· {t.no}차시 · {t.why}</small></li>{/each}</ol></div>{/if}
          {#each rep.cards as c (c.i)}
            <div class="rc" class:trip={c.tripped} class:none={c.none} data-k="mx-rcard" data-trip={c.tripped ? '1' : '0'} data-none={c.none ? '1' : '0'}>
              <p class="rt"><b>{c.i + 1}.</b> {c.link.concept} <small>· {c.link.no}차시</small></p>
              {#if c.lines.length}<ul>{#each c.lines as l, k (k)}<li class={l.mark}>{l.mark === 'trip' ? '↺' : l.mark === 'ok' ? '✔' : '·'} {l.text}</li>{/each}</ul>{/if}
              <p class="say">{c.say}</p>
              <div class="gos"><button type="button" class="go" data-k="mx-go-dummy" onclick={() => onreview(c.link.lid)}>🎯 {c.link.no}차시 허수아비 · 📒 오답노트</button>{#if c.go.castle && oncastle}<button type="button" class="go" data-k="mx-go-castle" onclick={() => oncastle?.(c.go.castle!.pack)}>🏰 성채 「{c.go.castle.title}」</button>{/if}</div>
            </div>
          {/each}
        </div>
      {/if}
    </section>
    <BottomAction dock={false} mainLabel="🔥 다시 도전 · 새 숫자" text="🔥 다시 도전 · 새 숫자" onmain={start} />
  {/if}
</div>

<style>
  .mx { position: fixed; inset: 0; z-index: 40; overflow-y: auto; background: #120a1c var(--bg) center top / cover no-repeat; color: var(--text); display: flex; flex-direction: column; max-width: 430px; margin: 0 auto; }
  .top { flex: none; position: sticky; top: 0; z-index: 3; display: flex; align-items: center; gap: 8px; height: 56px; padding: 0 12px; background: #120a1c; } /* 불투명 · 아래 글이 비치지 않게 (화면 점검 #19) */
  .back { width: 44px; height: 44px; border: 0; background: none; color: #fff; font-size: 28px; }
  .ttl { flex: 1; font: 800 18px var(--font); color: #fff; }
  .tm { font: 800 16px var(--font); color: #ffd25a; font-variant-numeric: tabular-nums; } .tm.over { color: #ff7a7a; font-size: 13px; }
  .intro, .res { padding: 16px; display: grid; gap: 12px; justify-items: center; }
  .res { grid-template-columns: minmax(0, 1fr); } /* 🐞 12/1 결과 화면 가로 넘침 = 긴 보기 · 정답 · 해설이 칸을 밀어냄 → 폰 폭 안에서 줄바꿈 */
  .res > * { max-width: 100%; min-width: 0; }
  .boss { width: 180px; aspect-ratio: 543 / 724; background-size: 400% 100%; background-position: 0 0; image-rendering: pixelated; filter: drop-shadow(0 0 14px rgba(160, 40, 255, 0.7)); animation: fl 2s ease-in-out infinite; }
  .boss.big { width: 160px; transition: background-position 0s; }
  .boss.down { animation: none; filter: grayscale(0.3) drop-shadow(0 0 8px rgba(0, 0, 0, 0.6)); }
  @keyframes fl { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
  .notice { margin: 0; padding: 14px; border-radius: 14px; background: #fffbe8; color: #2a1d06; border: 3px solid #f5b84a; font: 800 16px/1.5 var(--font); box-shadow: 0 0 16px rgba(245, 184, 74, 0.45); }
  .sub { margin: 0; color: #e8e2f2; font: 600 14px var(--font); text-align: center; }
  .paper { margin: 12px; padding: 16px 14px 24px; border-radius: 8px; background: #fbfaf6; color: #1b1b1b; box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45); display: grid; gap: 16px; --text: #1b1b1b; --text-2: #4a4a4a; --surface: #ffffff; --surface-2: #f1efe8; --line: #c9c4b6; }
  .head { margin: 0; padding-bottom: 8px; border-bottom: 2px solid #1b1b1b; font: 800 15px var(--font); text-align: center; }
  .nums { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; }
  .nums button { width: 36px; height: 36px; border-radius: 50%; border: 2px solid #1b1b1b; background: #fff; color: #1b1b1b; font: 800 14px var(--font); }
  .nums button.on { background: #1b1b1b; color: #fff; }
  .q { display: grid; grid-template-columns: 28px minmax(0, 1fr); gap: 4px; padding-top: 12px; border-top: 1px dashed #c9c4b6; scroll-margin-top: 64px; }
  .no { font: 900 18px var(--font); }
  .bosswrap { display: grid; justify-items: center; gap: 8px; }
  .hpbar { width: 220px; height: 14px; border-radius: 999px; background: rgba(0, 0, 0, 0.5); border: 2px solid #ff8a8a; overflow: hidden; }
  .hpbar i { display: block; height: 100%; background: linear-gradient(90deg, #c8232a, #ff5b5b); transition: width 1.4s cubic-bezier(0.2, 0.8, 0.3, 1); }
  .score { margin: 0; font: 800 22px var(--font); color: #fff; display: grid; justify-items: center; } .score b { font-size: 44px; color: #ffd25a; } .score em { font-style: normal; color: #ffd25a; font-size: 18px; }
  .wrong { width: 100%; min-width: 0; grid-template-columns: minmax(0, 1fr); box-sizing: border-box; overflow-wrap: anywhere; word-break: keep-all; padding: 12px; border-radius: 12px; background: #fbfaf6; color: #1b1b1b; display: grid; gap: 8px; --text: #1b1b1b; --text-2: #4a4a4a; --surface: #ffffff; --surface-2: #f1efe8; --line: #c9c4b6; }
  .wrong > * { min-width: 0; }
  .wrong :global(.ans) { white-space: normal; height: auto; overflow: visible; overflow-wrap: anywhere; padding-block: 10px; } /* 정답 줄 = 결과에선 잘리지 않고 줄바꿈 (시험지 답 줄은 높이 고정 그대로) */
  .wt { margin: 0; overflow-wrap: anywhere; font: 700 14px var(--font); }
  .sol { margin: 0; overflow-wrap: anywhere; font: 500 14px/1.5 var(--font); color: #3a3a3a; }
  .rep { width: 100%; min-width: 0; box-sizing: border-box; display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; padding: 14px 12px; border-radius: 12px; background: #fbfaf6; color: #1b1b1b; overflow-wrap: anywhere; word-break: keep-all; }
  .rh { margin: 0; font: 800 17px var(--font); } .rh small { display: block; font: 500 13px var(--font); color: #5a5a5a; }
  .top3 { padding: 10px 12px; border-radius: 10px; background: #fff3d6; border: 1px solid #e2b54a; } .top3 b { font: 800 15px var(--font); } .top3 ol { margin: 6px 0 0; padding-left: 20px; display: grid; gap: 4px; font: 600 15px var(--font); } .top3 small { font-weight: 500; color: #5a5a5a; }
  .rc { min-width: 0; padding: 10px 12px; border-radius: 10px; border: 1px solid #d9d4c6; background: #fff; display: grid; gap: 6px; } .rc.trip { border-left: 4px solid #d98a00; } .rc.none { border-left: 4px solid #8a8a8a; }
  .rt { margin: 0; font: 800 15px var(--font); } .rt small { font-weight: 500; color: #5a5a5a; }
  .rc ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 3px; font: 500 14px/1.45 var(--font); } .rc li.trip { color: #8a5200; } .rc li.ok { color: #1f6b3a; } .rc li.none { color: #5a5a5a; }
  .say { margin: 0; font: 700 14px/1.45 var(--font); color: #2b2b2b; }
  .gos { display: grid; gap: 6px; } .gos .go { width: 100%; }
  .go { min-height: 44px; border-radius: 12px; border: 2px solid #1b1b1b; background: #fff; color: #1b1b1b; font: 800 14px var(--font); box-shadow: 0 3px 0 rgba(0, 0, 0, 0.3); }
</style>
