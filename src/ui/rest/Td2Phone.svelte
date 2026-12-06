<script lang="ts">
  /* eslint-disable @typescript-eslint/no-explicit-any */
  import { onDestroy } from 'svelte';
  import type { Room, Store } from '../../model/types';
  import { heroOf } from '../../model/hero';
  import { roomPath } from '../../raid/actions';
  import * as T from '../../rest/td2';
  import BottomAction from '../battle/BottomAction.svelte';
  import HeroSprite from '../camp/HeroSprite.svelte';

  // 📱 학생 폰 · 🏰 축제 디펜스 (📜 12/6 22d654a1 · 7cfbffb6)
  //   🎯 싸울 때 할 일 = ⚡ 반짝일 때 톡 하나 (화면 거의 전부 = 큰 원 · 바깥 고리가 줄어 원에 닿는 순간 = Perfect)
  //   🎯 퀴즈 때 할 일 = 보기 하나 고르기 · 그 밖 = 교실 TV 보기
  //   판정 = 이 폰 (TV 가 1초마다 보내는 판 시간 tdl.t · at 으로 판 시계를 맞춤) · 놓쳐도 · 일찍 눌러도 벌 없음
  //   가볍게: 그림 = HTML · CSS 하나 · 🎚 프레임이 느리면 빛 · 그림자 끔(lite)
  const { S, R, code, uid, now }: { S: Store; R: Room; code: string; uid: string; now: number } = $props();
  const P = (x: string) => `${roomPath(code)}/${x}`;
  const f = $derived((R as any).fun as any);
  const L = $derived((((R as any).tdl || {})[f?.g] || {}) as { t?: number; at?: number; frz?: number; life?: number; pf?: Record<string, number>; gd?: Record<string, number>; q?: Record<string, { r: number; n: number; s: string | null }> });
  const tws = $derived((f?.tw ? (Array.isArray(f.tw) ? f.tw : Object.values(f.tw)) : []) as { u: string; hero: number; T?: number }[]);
  const me = $derived(tws.find((t) => t.u === uid) ?? null);
  const myHero = $derived(me ? me.hero : Number(R.players?.[uid]?.hero) || 0);
  const qz = $derived((f?.qz || []) as T.Quiz[]);
  const myAns = $derived(((((R as any).tdu || {})[f?.g] || {})[uid] || {}) as Record<string, number>);

  // ── 판 시계 (rAF) ──
  let t = $state(-1), lite = $state(false), raf = 0, frames: number[] = [], lastF = 0;
  const sp = () => Number((globalThis as any).__TD_SPEED) || 1; // __TD_SPEED = 화면 시험만 (TV 와 같은 배속)
  const clock = () => { const l = L; if (l.t == null || l.at == null) return -1; if (l.frz) return l.t; return l.t + Math.min(3 * sp(), Math.max(0, ((S.now() - l.at) / 1000) * sp())); };
  function loop(ts: number) {
    raf = requestAnimationFrame(loop);
    if (lastF) { frames.push(ts - lastF); if (frames.length > 90) frames.shift(); if (frames.length >= 90) { const avg = frames.reduce((a, b) => a + b, 0) / frames.length; if (!lite && avg > 34) lite = true; frames = []; } }
    lastF = ts; t = f?.phase === 'play' ? clock() : -1;
  }
  raf = requestAnimationFrame(loop);
  onDestroy(() => cancelAnimationFrame(raf));
  const ph = $derived(t >= 0 ? T.phaseAt(t) : null);
  const fight = $derived(!!ph && (ph.k === 'wave' || ph.k === 'boss') && !L.frz && !R.state.focus);
  const cyc = $derived(t >= 0 ? T.cycleOf(uid, t) : { c: -1, at: 0 });
  const glow = $derived(fight && cyc.at >= T.T2.cyc - T.T2.glow);
  /** 바깥 고리 크기: 반짝 1.5초 전부터 2.0 → 가운데(Perfect) 1.0 → 끝 0.7 */
  const MID = T.T2.cyc - T.T2.glow / 2;
  const ring = $derived(!fight || cyc.at < MID - 1.4 ? 0 : cyc.at <= MID ? 1 + ((MID - cyc.at) / 1.4) * 0.7 : 1 - ((cyc.at - MID) / (T.T2.glow / 2)) * 0.25); // 바깥 고리 1.7 → 1(Perfect) → 0.75
  const charge = $derived(fight ? Math.min(1, cyc.at / (T.T2.cyc - T.T2.glow)) : 0);

  // ── ⚡ 톡 ──
  let lastC = -1, said = $state(''), saidK = $state(''), saidT: ReturnType<typeof setTimeout> | null = null, myPf = $state(0), myGd = $state(0), streak = $state(0);
  const say = (s: string, k: string) => { said = s; saidK = k; if (saidT) clearTimeout(saidT); saidT = setTimeout(() => (said = ''), 700); };
  function tap() {
    if (!fight || !me) return;
    const j = T.judge(uid, clock());
    if (!j) { say('아직! 반짝일 때', 'early'); return; }
    if (j.c <= lastC) return; // 이 반짝은 이미 씀
    lastC = j.c; S.set(P(`tdt/${f.g}/${uid}`), { c: j.c, j: j.j });
    if (j.j === 'p') { myPf++; streak++; say(streak >= 3 ? `PERFECT! 🔥${streak}` : 'PERFECT!', 'p'); try { navigator.vibrate?.([25, 40, 25]); } catch { /* 없음 */ } } // 📳 Perfect = 두 번 톡톡 · Good = 한 번
    else { myGd++; streak = 0; say('GOOD!', 'g'); try { navigator.vibrate?.(18); } catch { /* 없음 */ } }
  }
  // 새 판 = 처음부터
  let gSeen = 0;
  $effect(() => { if (f?.g && f.g !== gSeen) { gSeen = f.g; lastC = -1; myPf = 0; myGd = 0; streak = 0; } });
  // 놓친 반짝 = 연속만 끊김 (벌 없음)
  let missC = -1;
  $effect(() => { if (fight && cyc.c > missC && cyc.at < 1 && lastC < cyc.c - 1 && streak) { missC = cyc.c; streak = 0; } });

  // ── ❓ 퀴즈 ──
  const Q = $derived(ph?.k === 'quiz' ? qz[ph.q] ?? null : null);
  const showAns = $derived(!!ph && ph.k === 'quiz' && t >= ph.b - T.T2.qShow);
  const picked = $derived(ph?.k === 'quiz' ? myAns[ph.q] : undefined);
  function pick(i: number) { if (!ph || ph.k !== 'quiz' || showAns || !me) return; S.set(P(`tdu/${f.g}/${uid}/${ph.q}`), i); try { navigator.vibrate?.(10); } catch { /* 없음 */ } }
  const quizLeft = $derived(ph?.k === 'quiz' ? Math.max(0, Math.ceil(ph.b - T.T2.qShow - t)) : 0);
  const SUPN: Record<string, string> = { brick: '🧱 성벽 수리', bomb: '💣 폭탄', ice: '❄ 얼음' };
  const cd = $derived(ph?.k === 'prep' ? Math.max(0, Math.ceil(ph.b - t)) : 0);
  const pfAll = $derived(L.pf?.[uid] ?? myPf), gdAll = $derived(L.gd?.[uid] ?? myGd);
</script>

<div class="td2p" class:lite>
  {#if f?.phase === 'cal'}
    <div class="msg"><HeroSprite id={myHero} scale={2} /><b>🏰 용사들이 자리를 잡는 중…</b><small>곧 시작! 폰이 반짝이면 톡!</small></div>
  {:else if f?.phase === 'play' && !me}
    <div class="msg"><HeroSprite id={myHero} scale={2} /><b>👀 다음 판부터 함께해요</b><small>이번 판은 교실 TV 로 구경!</small></div>
  {:else if f?.phase === 'play' && (!ph || ph.k === 'prep')}
    <div class="msg"><HeroSprite id={myHero} scale={2} /><b>{cd ? `${cd}` : '⚡'}</b><small>{heroOf(myHero).ranged ? '🏹 원거리' : '⚔ 근접'} 용사 · 저절로 싸워요 · 반짝이면 톡!</small></div>
  {:else if f?.phase === 'play' && ph?.k === 'quiz' && Q}
    <div class="quiz">
      <p class="sup">맞히면 {SUPN[T.SUPPLY[ph.q] ?? 'brick']}</p>
      <h3>{Q.q}</h3>
      {#each Q.c as c, i (i)}
        <button type="button" class="opt" class:on={picked === i} class:ok={showAns && i === Q.a} class:no={showAns && picked === i && i !== Q.a} disabled={showAns} onclick={() => pick(i)}><em>{['①', '②', '③'][i]}</em>{c}</button>
      {/each}
      <p class="tm">{showAns ? (picked === Q.a ? '⭕ 정답! 보급에 내 몫이 들어가요' : picked == null ? `정답 = ${Q.c[Q.a]}` : `아쉬워요 · 정답 = ${Q.c[Q.a]}`) : picked != null ? '✔ 골랐어요 · 바꿔도 돼요' : `${quizLeft}초 · 하나 골라요`}</p>
    </div>
  {:else if f?.phase === 'play' && ph}
    <button type="button" class="tap" class:glow class:boss={ph.k === 'boss'} onpointerdown={tap} aria-label="반짝일 때 누르기">
      <span class="core" style:--ch={charge}><HeroSprite id={myHero} scale={3} /></span>
      {#if ring > 0}<span class="ring" style:transform="translate(-50%, -50%) scale({ring})"></span>{/if}
      {#if said}<span class="said {saidK}">{said}</span>{/if}
      <span class="lab">{L.frz || R.state.focus ? '⏸ 잠깐 멈춤' : glow ? '지금 톡!' : ph.k === 'boss' ? '👑 보스! 반짝이면 톡' : '반짝이면 톡'}</span>
    </button>
    <p class="mine">⚡ Perfect {pfAll} · Good {gdAll}{streak >= 3 ? ` · 🔥 ${streak}연속` : ''} · 🏰 {Math.round(L.life ?? T.T2.life)}</p>
  {:else if f?.phase === 'end' && f.res}
    <div class="msg end" class:win={f.res.win}><HeroSprite id={myHero} scale={2} /><b>{f.res.win ? '🎉 성을 지켰어요!' : '😵 아쉽게 무너졌어요 · 바로 다시!'}</b>
      {#if me}<div class="stat"><span>⚡ Perfect<b>{pfAll}</b></span><span>Good<b>{gdAll}</b></span><span>🏰 남은 성<b>{f.res.life}</b></span></div>{/if}
    </div>
  {:else}
    <div class="msg"><b>🏰 교실 TV 를 봐요</b></div>
  {/if}
  {#if f?.phase === 'end' || f?.phase === 'cal'}<BottomAction text="🏰 교실 TV 를 봐요" why={f?.phase === 'end' ? '다음 판을 기다려요' : '곧 시작해요'} />{/if}
</div>

<style>
  .td2p { width: 100%; flex: 1; display: flex; flex-direction: column; gap: var(--s3); align-items: stretch; text-align: center; user-select: none; -webkit-user-select: none; }
  .msg { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 18px 12px; background: var(--surface); border-radius: var(--r); }
  .msg b { font-size: 22px; } .msg small { font-size: 14px; color: var(--text-2); }
  .msg.end.win b { color: var(--accent); }
  .stat { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; width: 100%; }
  .stat span { background: var(--surface-2); border-radius: 10px; padding: 8px 0; display: flex; flex-direction: column; font-size: 12.5px; color: var(--text-2); } .stat b { font-size: 22px; color: var(--text); }
  .tap { position: relative; flex: 1; min-height: min(70vh, 520px); border: 0; border-radius: 24px; background: radial-gradient(circle at 50% 45%, #232a3d, #10131c); color: #fff; touch-action: manipulation; overflow: hidden; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .core { position: absolute; left: 50%; top: 45%; width: 46vmin; height: 46vmin; max-width: 260px; max-height: 260px; transform: translate(-50%, -50%); border-radius: 50%; display: grid; place-items: center;
    background: conic-gradient(#6aa3ff calc(var(--ch) * 360deg), #2a3146 0); box-shadow: inset 0 0 0 10px #10131c; transition: background 0.1s; }
  .tap.boss .core { background: conic-gradient(#ff6ad5 calc(var(--ch) * 360deg), #3a2440 0); }
  .tap.glow .core { background: radial-gradient(circle, #fff6c8, #ffd25a 55%, #ff9a2a); box-shadow: 0 0 40px 14px #ffd25a88, inset 0 0 0 6px #fff; animation: pulse 0.25s ease-in-out infinite alternate; }
  .ring { position: absolute; left: 50%; top: 45%; width: 46vmin; height: 46vmin; max-width: 260px; max-height: 260px; border-radius: 50%; border: 8px solid #ffe27a; pointer-events: none; box-shadow: 0 0 16px #ffe27a, inset 0 0 10px #ffe27a88; }
  .tap.glow { background: radial-gradient(circle at 50% 45%, #4a3a12, #15120a); } /* 반짝 = 판 전체가 금빛 */
  .said { position: absolute; left: 50%; top: 10%; transform: translateX(-50%); font-size: 40px; font-weight: 900; white-space: nowrap; animation: pop 0.7s ease-out forwards; text-shadow: 0 3px 0 #000; }
  .said.p { color: #ffe27a; } .said.g { color: #9ef0ff; } .said.early { color: #cfd3db; font-size: 20px; }
  .lab { position: absolute; left: 0; right: 0; bottom: 16px; font-size: 22px; font-weight: 800; color: #cfd3db; } .tap.glow .lab { color: #ffe27a; }
  .mine { margin: 0; font-size: 15px; font-weight: 700; color: var(--text-2); }
  .quiz { display: flex; flex-direction: column; gap: 10px; }
  .quiz h3 { margin: 4px 0; font-size: 21px; word-break: keep-all; overflow-wrap: anywhere; } .quiz .sup { margin: 0; font-size: 13.5px; font-weight: 700; color: var(--accent); }
  .opt { min-height: 64px; border-radius: 16px; border: 2px solid var(--line); background: var(--surface); color: var(--text); font: 800 19px var(--font); display: flex; align-items: center; gap: 10px; padding: 8px 16px; text-align: left; word-break: keep-all; overflow-wrap: anywhere; line-height: 1.25; } /* 긴 보기 = 줄 바꿈 (잘림 없음) */
  .opt em { font-style: normal; color: var(--accent); } .opt.on { border-color: var(--accent); background: var(--surface-2); }
  .opt.ok { border-color: #2fae5a; background: #1f6b3a; color: #fff; } .opt.no { opacity: 0.6; }
  .tm { margin: 0; font-size: 15px; font-weight: 700; color: var(--text-2); }
  .lite .tap.glow .core { box-shadow: none; animation: none; } .lite .ring { box-shadow: none; } .lite .said { animation: none; }
  @media (prefers-reduced-motion: reduce) { .tap.glow .core, .said { animation: none; } }
  @keyframes pulse { to { transform: translate(-50%, -50%) scale(1.04); } }
  @keyframes pop { 0% { transform: translateX(-50%) scale(0.6); opacity: 0; } 20% { transform: translateX(-50%) scale(1.15); opacity: 1; } 100% { transform: translateX(-50%) translateY(-20px) scale(1); opacity: 0; } }
</style>
