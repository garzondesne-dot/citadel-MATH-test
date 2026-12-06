<script lang="ts">
  /* eslint-disable @typescript-eslint/no-explicit-any */
  import { onDestroy, untrack } from 'svelte';
  import type { Room, Store } from '../../model/types';
  import { heroOf } from '../../model/hero';
  import { roomPath } from '../../raid/actions';
  import { isBot } from '../../raid/bots';
  import { stopFun, studentsIn } from '../../rest/run';
  import * as T from '../../rest/td2';
  import { artUrl, TD_ART, TD2_MAP, TD2_SUPPLY } from '../manifest';
  import HeroSprite from '../camp/HeroSprite.svelte';
  import { sfx } from '../sound.svelte';
  import type { TdScene } from './td2pixi';

  // 📺 교실 TV = 🏰 축제 디펜스 계산 · 그림 (📜 12/6 22d654a1 · 7cfbffb6) · 🎯 TV 할 일 = 보기 (학생 손은 폰의 ⚡ 하나)
  //   cal = 난이도 맞추기(실제 명단 · 화면 안 멈추게 나눠서) → play = 판 305초(준비 → 웨이브 ↔ 퀴즈 → 👑 보스 → 결과) → end
  //   폰 톡 = rooms/{코드}/tdt/{g}/{uid} = { c 주기, j 'p'|'g' } · 퀴즈 답 = tdu/{g}/{uid}/{퀴즈 번호} = 보기 칸 (이미 있는 칸 · 규칙 바뀜 없음)
  //   TV → 폰 = tdl/{g} 1초에 한 번 (판 시간 t · 그때 시각 at · 성 체력 · 내 Perfect · Good · 퀴즈 결과)
  //   🔴 집중 = 멈춤 · 🧪 베타 가상 학생(bot) = TV 가 대신 톡 · 답
  const { S, code, R, now, nameOf, quiet = false }: { S: Store; code: string; R: Room; now: number; nameOf: (u: string) => string; quiet?: boolean } = $props();
  const P = (x: string) => `${roomPath(code)}/${x}`;
  const f = $derived((R as any).fun as any);
  const map = $derived(T.mapGet(f?.map ?? 'forest'));
  const tws = $derived((f?.tw ? (Array.isArray(f.tw) ? f.tw : Object.values(f.tw)) : []) as { u: string; hero: number; r: number; T?: number }[]);
  const toHeroes = (tw: any[]): T.HeroIn[] => tw.map((t) => ({ uid: t.u, ranged: !!t.r, teacher: !!t.T }));
  const TEACHER_HERO = 17;

  // ── cal: 명단 → 난이도 맞추기 → play (한 번) ──
  let calG = 0;
  $effect(() => {
    if (!f || f.phase !== 'cal' || calG === f.g) return;
    calG = f.g;
    untrack(() => {
      const studs = studentsIn(R, S.now()), g = f.g, m = T.mapGet(f.map);
      const tw: any[] = studs.map((u) => { const hero = Number(R.players?.[u]?.hero) || 0; return { u, hero, r: heroOf(hero).ranged ? 1 : 0 }; });
      tw.push({ u: 'T', hero: TEACHER_HERO, r: heroOf(TEACHER_HERO).ranged ? 1 : 0, T: 1 });
      void T.calibrateAsync({ map: m, seed: g, heroes: toHeroes(tw) }).then((hp0) => {
        const cur = (S.get<Room>(roomPath(code)) as any)?.fun; if (!cur || cur.g !== g || cur.phase !== 'cal') return;
        S.set(P('fun'), { ...cur, phase: 'play', tw, hp0, t0: S.now() });
      });
    });
  });

  // ── play: 계산 (rAF) ──
  let sim: T.Sim | null = null, simG = 0, wallAt = 0, raf = 0, liveAt = 0, ended = 0, lastPh = '', lastFrz = false;
  let botPlan: Record<string, number> = {};
  let scene: TdScene | null = null, sceneFor = '', host: HTMLDivElement | undefined = $state();
  let simT = $state(0), life = $state<number>(T.T2.life), ph = $state<T.Phase>(T.PHASES[0]!), qRes = $state<Record<number, { r: number; n: number; s: T.Supply | null; add?: number }>>({});
  let sndAt2: Record<string, number> = {}, banner = $state<{ k: string; t: string; n: number } | null>(null), bannerT: ReturnType<typeof setTimeout> | null = null, bossIn = $state(false);
  const showBanner = (k: string, t: string, ms = 1600) => { banner = { k, t, n: (banner?.n ?? 0) + 1 }; if (bannerT) clearTimeout(bannerT); bannerT = setTimeout(() => (banner = null), ms); };
  let juiceS = $state<{ fps: number; shake: number; stops: number; drops: number } | null>(null), tierS = $state(-1), atk = $state<Record<string, string>>({}), atkSig = '', sndAt = 0, sndT = 0;
  const botRnd = T.rng('tv-bots');
  function loop() {
    raf = requestAnimationFrame(loop);
    const ff = untrack(() => f), RR = untrack(() => R), tnow = performance.now();
    if (!ff || ff.kind !== 'td' || ff.v !== 2) return;
    if (scene && sim) scene.frame(sim, tnow); else if (scene) scene.frame(null, tnow);
    if (ff.phase !== 'play' || !ff.tw) return;
    const tw = Array.isArray(ff.tw) ? ff.tw : Object.values(ff.tw);
    if (!sim || simG !== ff.g) { sim = T.create({ map: T.mapGet(ff.map), seed: ff.g, heroes: toHeroes(tw), hp0: ff.hp0 }); simG = ff.g; wallAt = tnow; ended = 0; botPlan = {}; qRes = {}; lastPh = ''; }
    const focus = !!RR.state.focus, sp = Number((globalThis as any).__TD_SPEED) || 1, hd = scene ? scene.hold(tnow) : 0, dt = hd > 0 ? 0 : Math.min(0.25, (tnow - wallAt) / 1000) * sp * (scene ? scene.slow(tnow) : 1); wallAt = tnow; // 🎆 짧은 멈춤 · 보스 처치 느리게 (판 시간도 같이 쉼 · 폰은 tdl 로 맞춤)
    if (!focus && !sim.done) {
      const g = ff.g, Tt = ((RR as any).tdt || {})[g] || {}, Uu = ((RR as any).tdu || {})[g] || {}, qz = (ff.qz || []) as T.Quiz[];
      // ⚡ 폰 톡 → 필살기 (주기마다 한 번)
      for (const u of Object.keys(Tt)) { const v = Tt[u] as { c?: number; j?: string } | null; if (v && typeof v.c === 'number' && (v.j === 'p' || v.j === 'g')) T.skill(sim, u, v.c, v.j); }
      const goal = sim.t + dt; let n = 0;
      while (sim.t < goal && !sim.done && n++ < 4000) {
        const p = T.phaseAt(sim.t);
        // 🧪 가상 학생 = 여기서 대신 (Perfect 30% · Good 40%)
        if (p.k === 'wave' || p.k === 'boss') tw.forEach((t: any) => { if (t.T || !isBot(t.u, RR)) return; const { c, at } = T.cycleOf(t.u, sim!.t), key = `${t.u}:${c}`; if (botPlan[key] == null) { const r = botRnd(); botPlan[key] = r < 0.3 ? T.T2.cyc - T.T2.glow / 2 : r < 0.7 ? T.T2.cyc - T.T2.glow + 0.1 : 99; } if (at >= botPlan[key]!) { const j = T.judge(t.u, sim!.t); if (j) T.skill(sim!, t.u, j.c, j.j); } });
        // ❓ 퀴즈 마감 (정답 3초 전) → 보급
        if (p.k === 'quiz' && sim.t >= p.b - T.T2.qShow && sim.quizDone[p.q] === undefined) {
          const Q = qz[p.q], studs = tw.filter((t: any) => !t.T); let right = 0, ans = 0;
          studs.forEach((t: any) => { const a = isBot(t.u, RR) ? (botRnd() < 0.6 ? Q?.a : -1) : Uu[t.u]?.[p.q]; if (a != null && a !== -1) ans++; if (Q && a === Q.a) right++; });
          const life0 = sim.life, s = T.supply(sim, p.q, right, studs.length); qRes = { ...qRes, [p.q]: { r: right, n: ans, s, add: Math.round(sim.life - life0) } };
          if (!untrack(() => quiet) && s) sfx(s === 'brick' ? 'heart-up' : s === 'bomb' ? 'launch' : 'frost', 0.7);
        }
        T.step(sim);
      }
      // 손맛: 쏜 지 0.4초 = 공격 자세 · 새 Perfect = 소리
      const a: Record<string, string> = {}; sim.heroes.forEach((H) => { a[H.uid] = `${sim!.t - H.shotAt < 0.4 ? 'a' : ''}${H.tx != null && H.tx < H.x - 0.05 ? 'f' : ''}`; });
      sim.fx.forEach((e) => { if (e.k === 'pf' && e.uid && sim!.t - e.t < 0.6) a[e.uid] = (a[e.uid] ?? '') + 'p'; else if (e.k === 'gd' && e.uid && sim!.t - e.t < 0.4) a[e.uid] = (a[e.uid] ?? '') + 'g'; });
      const sig = JSON.stringify(a); if (sig !== atkSig) { atkSig = sig; atk = a; }
      // 🔊 소리 (이미 있는 PlinkFX r2 · 종류마다 따로 쉼): 보스 처치 > 성 크게 맞음 > 폭탄 > 큰 몬스터 처치 > Perfect · Good
      if (!untrack(() => quiet)) {
        let pf = 0, boss = 0, leak = 0, bomb = 0, big = 0; sim.fx.forEach((e) => { if (e.t > sndT) { if (e.k === 'pf' || e.k === 'gd') pf++; else if (e.k === 'boss') boss++; else if (e.k === 'leak') leak += e.v ?? 0; else if (e.k === 'bomb') bomb++; else if (e.k === 'kill' && e.big) big++; } });
        const can = (k: string, ms: number) => { if (tnow - (sndAt2[k] ?? 0) < ms) return false; sndAt2[k] = tnow; return true; };
        if (boss && can('boss', 0)) sfx('true-ult', 0.9);
        if (leak >= 5 && can('leakB', 500)) sfx('heart-break', leak >= 40 ? 1 : 0.6); else if (leak && can('leak', 450)) sfx('hurt', 0.35);
        if (bomb && can('bomb', 160)) sfx('smash', 0.6);
        if (big && can('big', 300)) sfx('chain-break', 0.45);
        if (pf && can('pf', 110)) sfx(pf > 2 ? 'special' : 'cut', 0.4);
        if (life > 30 && sim.life <= 30 && sim.life > 0 && can('warn', 3000)) sfx('glitch', 0.6); // ⚠ 성 위험 (30 아래로 처음)
      }
      sndT = sim.t;
    }
    const p = T.phaseAt(sim.t), phKey = `${p.k}${p.w}${p.q}`;
    if (phKey !== lastPh) { // 🎬 단계 바뀜 = 알림 (웨이브 시작 · 👑 보스 등장 = 어둡게 → 흔들 · 퀴즈) · 처음 그리는 판 중간 = 소리 · 알림 없음
      const fresh = lastPh !== ''; lastPh = phKey; ph = p; liveAt = 0;
      if (fresh || sim.t < 0.5) {
        if (p.k === 'wave') showBanner('w', `🌊 웨이브 ${p.w}!`);
        else if (p.k === 'boss') { showBanner('b', '👑 축제 훼방꾼 등장!', 2400); bossIn = true; setTimeout(() => (bossIn = false), 1800); scene?.flash(0x000000, 0.55, 1.2); setTimeout(() => scene?.shake(7, 0.9), 700); }
        else if (p.k === 'quiz') showBanner('q', '❓ 퀴즈 타임 · 맞히면 보급!', 1400);
        if (!untrack(() => quiet)) { if (p.k === 'boss') sfx('mon-appear-boss', 0.9); else if (p.k === 'wave') sfx('mon-appear', 0.6); else if (p.k === 'quiz') sfx('scroll', 0.6); else if (p.k === 'prep') sfx('countdown', 0.8); }
      }
    }
    simT = sim.t; life = sim.life;
    const nw = S.now();
    if (nw - liveAt > 1000 || focus !== lastFrz || (sim.done && !ended)) {
      liveAt = nw; lastFrz = focus; tierS = scene ? scene.tier() : -1; if (scene) juiceS = scene.stats();
      const pf: Record<string, number> = {}, gd: Record<string, number> = {};
      sim.heroes.forEach((H) => { if (H.teacher) return; if (H.pf) pf[H.uid] = H.pf; if (H.gd) gd[H.uid] = H.gd; });
      S.set(P(`tdl/${ff.g}`), { t: Math.round(sim.t * 100) / 100, at: nw, frz: focus ? 1 : 0, life: sim.life, w: p.w, k: p.k, pf, gd, q: qRes });
    }
    if (sim.done && !ended) {
      ended = ff.g;
      S.set(P('fun'), { ...ff, phase: 'end', endAt: S.now(), res: { win: sim.win, life: sim.life, pf: T.sumPf(sim), gd: sim.heroes.reduce((s, H) => s + (H.teacher ? 0 : H.gd), 0), t: Math.round(sim.t) } });
      if (!untrack(() => quiet)) sfx(sim.win ? 'victory-fanfare' : 'game-no', 0.9);
    }
  }
  raf = requestAnimationFrame(loop);
  // 그림 = 지도마다 새 장면
  $effect(() => {
    const m = map, h = host; if (!h || !f || f.v !== 2) return;
    if (sceneFor === m.id && scene) return;
    sceneFor = m.id; scene?.destroy(); scene = null;
    const src = TD2_MAP[m.id] ?? TD_ART[m.id], art = src ? artUrl(src) : null; // 🎨 td2-m 지도가 들어오면 그것 · 없으면 옛 지도 그림
    void import('./td2pixi').then((M) => M.makeScene(h, m, art, !!TD2_MAP[m.id] || !src)).then((sc) => { if (sceneFor === m.id) scene = sc; else sc?.destroy(); });
  });
  onDestroy(() => { cancelAnimationFrame(raf); scene?.destroy(); scene = null; if (bannerT) clearTimeout(bannerT); });
  // 결과 2분 뒤 쉼터로 (리모컨 「▶ 다음 판」을 누르면 그 전에 새 판)
  $effect(() => { if (f?.phase === 'end' && now - (f.endAt || now) > 120000) untrack(() => stopFun(S, code)); });

  // ── 화면 글자 ──
  let box: HTMLDivElement | undefined = $state(), U = $state(60);
  $effect(() => { if (!box) return; const fit = () => { const w = Math.min(box!.clientWidth, (box!.clientHeight * 16) / 9); U = w / 16; }; fit(); const ro = new ResizeObserver(fit); ro.observe(box); return () => ro.disconnect(); });
  const spotsNow = $derived(T.spots(map, Math.max(1, tws.filter((t) => !t.T).length)));
  const posOf = (t: { u: string; T?: number }, i: number) => { if (t.T) { const [ex, ey] = T.endOf(map); return [ex - 0.9 * Math.sign(ex - 8 || 1), ey + (ey > 4.5 ? -1 : 1)] as [number, number]; } return spotsNow[i] ?? [8, 4.5]; };
  const studIdx = $derived(Object.fromEntries(tws.filter((t) => !t.T).map((t, i) => [t.u, i])) as Record<string, number>);
  const hs = $derived(Math.max(1, Math.round(U / 64)));
  const qz = $derived((f?.qz || []) as T.Quiz[]);
  const quizLeft = $derived(ph.k === 'quiz' ? Math.max(0, Math.ceil(ph.b - T.T2.qShow - simT)) : 0);
  const showAns = $derived(ph.k === 'quiz' && simT >= ph.b - T.T2.qShow);
  const SUP: Record<T.Supply, string> = { brick: '🧱 성벽 수리 — 맞힌 사람 1명 = 성 +1', bomb: '💣 폭탄 — 맞힌 사람 1명 = 폭탄 1개', ice: '❄ 얼음 — 반 절반 넘게 맞히면 몬스터 5초 느리게' };
  const SUP_DONE: Record<T.Supply, (r: number, add: number) => string> = { brick: (_r, add) => (add > 0 ? `🧱 성벽 +${add}!` : '🧱 성이 이미 튼튼해요!'), bomb: (r) => `💣 폭탄 ${r}개가 다음 웨이브에 떨어져요!`, ice: () => '❄ 얼음! 다음 웨이브 몬스터가 느려져요' };
  const cd = $derived(ph.k === 'prep' ? Math.max(0, Math.ceil(ph.b - simT)) : 0);
  const waveTxt = $derived(ph.k === 'boss' ? '👑 보스 웨이브' : ph.w ? `🌊 웨이브 ${Math.min(4, ph.w)} / 4` : '');
  const bossM = $derived(simT >= 0 && sim && ph.k === 'boss' ? (sim as T.Sim).mons.find((m) => m.ty === 'b' && !m.dead) ?? null : null);
  const bossHp = $derived(bossM ? Math.max(0, bossM.hp / bossM.max) : 0);
</script>

<div class="td2" bind:this={box}>
  <div class="stage" style:width="{U * 16}px" style:height="{U * 9}px">
    <div class="cv" bind:this={host}></div>
    {#if f?.phase !== 'cal'}
      {#each tws as t (t.u)}{@const p = posOf(t, studIdx[t.u] ?? 0)}{@const a = atk[t.u] ?? ''}
        <div class="hero" class:atk={a.includes('a')} class:flip={a.includes('f')} class:pf={a.includes('p')} class:gd={a.includes('g')} class:tch={!!t.T} style:left="{p[0] * U}px" style:top="{p[1] * U}px"><HeroSprite id={t.hero} scale={hs} />{#if !t.T}<b>{nameOf(t.u)}</b>{/if}</div>
      {/each}
    {/if}
    <div class="hud">
      <b>{map.name}</b>
      {#if f?.phase === 'play'}<span>{waveTxt}</span><span class="life" class:low={life <= 30}>🏰 <b>{Math.round(life)}</b> / {T.T2.life}</span>{#if R.state.focus}<span class="fz">⏸ 멈춤</span>{/if}{/if}
    </div>
    {#if banner}{#key banner.n}<div class="bn {banner.k}">{banner.t}</div>{/key}{/if}
    {#if bossIn}<div class="bossin"></div>{/if}
    {#if f?.phase === 'play' && life <= 30 && life > 0 && ph.k !== 'res'}<div class="warn" class:calm={!!scene?.calm}></div>{/if}
    {#if bossM}<div class="boss"><span>👑 보스</span><div class="bar"><i style:width="{bossHp * 100}%"></i></div></div>{/if}
    {#if f?.phase === 'cal'}<div class="big"><div class="card"><h2>🏰 성을 지켜라!</h2><p>{map.name} · 용사들이 자리를 잡는 중…</p><p class="m">폰에서 ⚡ 반짝일 때 톡! → 필살기</p></div></div>{/if}
    {#if f?.phase === 'play' && ph.k === 'prep'}<div class="big"><div class="card"><p class="m">⚡ 내 폰이 반짝이면 톡!</p><b class="cd">{cd || '!'}</b></div></div>{/if}
    {#if f?.phase === 'play' && ph.k === 'quiz' && qz[ph.q]}{@const Q = qz[ph.q]!}{@const res = qRes[ph.q]}
      <div class="big quiz"><div class="card">
        <p class="sup">{#if TD2_SUPPLY}<i class="sic" style:background-image="url({artUrl(TD2_SUPPLY.src)})" style:background-position="{-['brick', 'bomb', 'ice'].indexOf(T.SUPPLY[ph.q]!) * 100}% 0"></i>{/if}{SUP[T.SUPPLY[ph.q]!]}</p>
        <h2>{Q.q}</h2>
        <div class="ch">{#each Q.c as c, i (i)}<span class:ok={showAns && i === Q.a} class:dim={showAns && i !== Q.a}><em>{['①', '②', '③'][i]}</em>{c}</span>{/each}</div>
        {#if showAns}<p class="why">{Q.why ? `💡 ${Q.why}` : ''}</p><p class="got">{res ? (res.s ? SUP_DONE[res.s](res.r, res.add ?? 0) : res.r ? `맞힌 친구 ${res.r}명!` : '다음엔 꼭!') : ''}{res ? ` · 맞힌 친구 ${res.r} / ${tws.filter((t) => !t.T).length}` : ''}</p>{:else}<p class="tm">폰에서 고르기 · <b>{quizLeft}</b>초</p>{/if}
      </div></div>
    {/if}
    {#if f?.phase === 'end' && f.res}
      <div class="big end"><div class="card res" class:win={f.res.win}><h2>{f.res.win ? '🎉 성을 지켜 냈어요!' : '😵 아쉽게 성이 무너졌어요'}</h2><p>🏰 남은 성 {f.res.life} · ⚡ 반 Perfect {f.res.pf} · Good {f.res.gd}</p><p class="m">{f.res.win ? '다음 지도도 지켜 볼까요?' : '괜찮아요 · 바로 다시!'}</p></div></div>
    {/if}
  </div>
  <span class="tick" hidden data-t={Math.round(simT)} data-k={ph.k} data-life={life} data-tier={tierS} data-fps={juiceS?.fps ?? 0} data-shake={juiceS?.shake ?? 0} data-stops={juiceS?.stops ?? 0} data-drops={juiceS?.drops ?? 0}></span>
</div>

<style>
  .td2 { position: absolute; inset: 0; display: grid; place-items: center; background: #0b0a08; container-type: size; }
  .stage { position: relative; overflow: hidden; }
  .cv { position: absolute; inset: 0; }
  .hero { position: absolute; transform: translate(-50%, -78%); display: flex; flex-direction: column; align-items: center; pointer-events: none; transition: filter 0.2s; }
  .hero b { font-size: 1.7cqh; background: rgba(8, 9, 12, 0.72); color: #fff; border-radius: 99px; padding: 0 0.5cqw; white-space: nowrap; margin-top: -0.4cqh; }
  .hero.flip :global(.art) { transform: scaleX(-1); }
  .hero.atk :global(.art) { animation: lunge 0.4s ease-out; }
  .hero.gd { filter: drop-shadow(0 0 6px #9ef0ff); }
  .hero.pf { filter: drop-shadow(0 0 10px #ffe27a) drop-shadow(0 0 4px #fff); }
  .hero.pf b { background: #f5b84a; color: #201000; }
  @keyframes lunge { 30% { translate: 0 -8%; } }
  .hud { position: absolute; left: 50%; top: 1.2cqh; transform: translateX(-50%); display: flex; gap: 1.6cqw; align-items: center; padding: 0.8cqh 1.8cqw; border-radius: 99px; background: rgba(8, 9, 12, 0.8); color: #fff; font-size: 3.1cqh; font-weight: 800; white-space: nowrap; }
  .hud b { color: #f5b84a; } .hud .life b { font-size: 3.2cqh; } .hud .life.low b { color: #ff6b6b; } .hud .fz { color: #ffb4ae; }
  .boss { position: absolute; left: 50%; top: 9cqh; transform: translateX(-50%); width: 64%; display: flex; gap: 1.2cqw; align-items: center; color: #ffd6f3; font-weight: 900; font-size: 3.2cqh; text-shadow: 0 2px 0 #000; }
  .boss .bar { flex: 1; height: 3.2cqh; border-radius: 99px; background: #000c; overflow: hidden; border: 2px solid #ff6ad5; }
  .boss .bar i { display: block; height: 100%; background: linear-gradient(90deg, #ff6ad5, #ffd25a); transition: width 0.25s; }
  .big { position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none; }
  .card { text-align: center; color: #fff; background: rgba(8, 9, 12, 0.82); border-radius: 3cqh; padding: 3cqh 4cqw; max-width: 80%; }
  .card h2 { margin: 0 0 1.2cqh; font-size: 5.2cqh; color: #f5b84a; word-break: keep-all; }
  .card p { margin: 0.8cqh 0; font-size: 2.8cqh; } .card .m { color: #cfd3db; }
  .cd { font-size: 16cqh; color: #f5b84a; line-height: 1; }
  .quiz .card { min-width: 60%; }
  .sic { display: inline-block; width: 4.4cqh; height: 4.4cqh; vertical-align: middle; margin-right: 0.6cqw; background-size: 300% 100%; image-rendering: pixelated; }
  .quiz .sup { color: #8dff9e; font-weight: 800; font-size: 2.4cqh; }
  .quiz h2 { color: #fff; font-size: 6.4cqh; }
  .ch { display: flex; gap: 1.6cqw; justify-content: center; flex-wrap: wrap; }
  .ch span { font-size: 4.8cqh; font-weight: 800; padding: 1.2cqh 2.4cqw; border-radius: 2cqh; background: #22283a; border: 3px solid #3a4560; transition: all 0.3s; }
  .ch em { font-style: normal; color: #f5b84a; margin-right: 0.8cqw; }
  .ch span.ok { background: #1f6b3a; border-color: #8dff9e; transform: scale(1.08); } .ch span.dim { opacity: 0.35; }
  .tm b { color: #f5b84a; font-size: 3.6cqh; } .why { color: #ffe3b0; } .got { color: #8dff9e; font-weight: 800; font-size: 3.2cqh !important; }
  .bn { position: absolute; left: 50%; top: 34%; transform: translate(-50%, -50%); font-size: 9cqh; font-weight: 900; color: #fff; white-space: nowrap; text-shadow: 0 0.6cqh 0 #000, 0 0 3cqh #000a; pointer-events: none; animation: bnIn 1.6s ease-out forwards; }
  .bn.b { color: #ff9ad8; font-size: 10cqh; animation-duration: 2.4s; } .bn.q { color: #8dff9e; font-size: 7cqh; }
  @keyframes bnIn { 0% { opacity: 0; transform: translate(-50%, -50%) scale(1.6); } 15% { opacity: 1; transform: translate(-50%, -50%) scale(1); } 80% { opacity: 1; } 100% { opacity: 0; transform: translate(-50%, -62%) scale(1); } }
  .bossin { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(circle at 30% 20%, transparent 10%, #0008 60%); animation: bossIn 1.8s ease-out forwards; }
  @keyframes bossIn { 0% { opacity: 0; } 25% { opacity: 1; } 100% { opacity: 0; } }
  .warn { position: absolute; inset: 0; pointer-events: none; box-shadow: inset 0 0 8cqh 2cqh #ff1a1a88; animation: warn 0.9s ease-in-out infinite alternate; }
  .warn.calm { animation: none; opacity: 0.6; }
  @keyframes warn { from { opacity: 0.35; } to { opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .bn, .bossin { animation-duration: 0.01s; animation-fill-mode: none; } .bn { opacity: 1; } .warn { animation: none; } }
  .end { background: rgba(5, 6, 10, 0.45); }
  .res h2 { color: #ffb4ae; } .res.win h2 { color: #f5b84a; }
</style>
