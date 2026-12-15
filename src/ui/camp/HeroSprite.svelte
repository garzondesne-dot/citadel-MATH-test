<script lang="ts">
  import { AURA_CSS } from '../../model/hero';
  import { aura as auraAct } from '../fx/aura';
  import { POSE_FX, poseFxUrl } from '../fx/posefx';
  import { animOf, layoutOf, GLOW_MS, glowOf, HERO, type HPose, heroBreath, heroGeo, heroHead, heroNudge, heroUrl, IDLE8, idle8Of, IDLE8_HD, idle8HdOf, idle8HdReady, lockBeat } from '../manifest';
  // 🧙 용사 도트 한 칸 (정식 heroesV2 · 칸 80 × 64) · 정수 배율 · 강화 오라 1~10(정식 .aura-n 빛 + 발밑 빛 웅덩이)
  //   row = 줄(0 idle · 2 공격 · 8 앉기) · play = 그 줄 4칸을 돌림(움직임 줄이기 설정이면 멈춤) · dim = 잠긴 용사(그림자)
  const { id, row: row0 = 0, play = false, scale = 1, aura = 0, dim = false, label = '', tv = false, pose, auraHero }:
    { id: number; row?: number; play?: boolean; scale?: number; aura?: number; dim?: boolean; label?: string; tv?: boolean; /** 🎞 정식 anims 줄 하나를 돌림(📜 2026-11-14) · 있으면 row · play 대신 */ pose?: HPose; /** 🌟 10강 전용 오라를 찾을 용사(각성 모습 id 일 때 원래 용사 · 없으면 id) */ auraHero?: number } = $props();
  const L = $derived(layoutOf(id)), an = $derived(pose ? animOf(id, pose) : null), row = $derived(an ? an[0] : row0); // 🧙 v12 = 시트마다 칸 배치
  // ✨ 오라 = 정식 aura.js 그림 오라(바닥 고리 · 발밑 빛 · 도는 입자 · 10 = 후광) · 폭 40px 이상만 · 붙으면 옛 빛(그림자 · 웅덩이)은 끔 (정식 .au-on)
  const a = $derived(AURA_CSS[Math.max(0, Math.min(10, aura))] ?? ['', '', 0]);
  const nd = $derived(heroNudge(id, row));
  const g = $derived(heroGeo(id));
  // 🫁 #63 세밀화 용사 대기 = 숨쉬기 8장 띠 (받은 뒤에만 바꿈 · 못 받으면 v5 시트 4칸)
  const hd8 = $derived(play && !an && row === 0 && !dim ? idle8HdOf(id) : null);
  let hd8ok = $state('');
  $effect(() => { const u = hd8; if (!u) return; void idle8HdReady(u).then((ok) => { if (ok && hd8 === u) hd8ok = u; }); });
  const use8 = $derived(hd8 && hd8ok === hd8 ? hd8 : null);
  const glw = $derived(glowOf(use8)); // ✨ 숨쉬기 빛 칸 (녹스 대검 빨간 줄)
  // 🫁 #97 숨쉬기 띠 = 문서 시계 박자에 맞춤 → 후광(aura.ts bob)이 같은 칸에서 같이 오르내림
  let host: HTMLElement | undefined = $state();
  $effect(() => { if (!use8 || !host) return; const el = host; requestAnimationFrame(() => el.querySelectorAll(':scope > i.hd8').forEach(lockBeat)); });
  // 🧙 동작 공통 이펙트 (용사 그림과 따로 · 같은 칸에 겹침 · 세밀 시트 칸 256 × 144 일 때만)
  const pfx = $derived(pose && !dim && g.hd && L.cols === 8 ? POSE_FX[pose] ?? null : null); // v12 시트만 (옛 v7 시트는 그림 안에 기호가 이미 있음)
  const pfxDur = $derived(pfx ? `${pfx.dur ?? an?.[2] ?? 0.6}s` : undefined);
  const i8 = $derived(play && !an && row === 0 ? idle8Of(id) : null); // 🫁 #169 대기 8프레임 (그 용사 줄) // 새 화풍(세밀 시트)은 같은 자리에서 위 · 옆으로 넘쳐 그림 // 🎯 보이는 부분 정중앙 · 발 기준선 (#121)
</script>

<span bind:this={host} class="hs art" data-hero={id} class:aura={aura > 0} class:au-on={aura > 0 && HERO.w * scale >= 40} use:auraAct={{ lv: dim ? 0 : aura, tv, head: heroHead(id, !!i8, use8), breath: heroBreath(use8), hero: auraHero ?? id }} style:width="{HERO.w * scale}px" style:height="{HERO.h * scale}px" style:--a1={a[0]} style:--a2={a[1]} style:--ar="{a[2]}px" role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : 'true'}>
  {#if i8}
    <i class="i8" class:dim style:left="0" style:top="0" style:width="{HERO.w * scale}px" style:height="{HERO.h * scale}px" style:translate="{(IDLE8.nd[id]?.[0] ?? 0) * scale}px {(IDLE8.nd[id]?.[1] ?? 0) * scale}px" style:background-image="url({i8})" style:background-size="{IDLE8.frames * 100}% {IDLE8.rows * 100}%" style:background-position-y="{(id / (IDLE8.rows - 1)) * 100}%" style:animation-duration="{IDLE8.ms}ms"></i>
  {:else}
    {#key pose}{#if pfx?.back}<i class="pfx" class:fall={pfx.fall} data-k="pose-fx-back" style:left="{g.dx * scale}px" style:top="{g.dy * scale}px" style:width="{g.w * scale}px" style:height="{g.h * scale}px" style:translate="{nd.dx * scale}px {nd.dy * scale}px" style:background-size="{pfx.n * 100}% 100%" style:--fn={pfx.n} style:--fd={pfxDur} style:--fend="{(pfx.n / (pfx.n - 1)) * 100}%" style:background-image="url({poseFxUrl(pfx.key, 'back', pfx.ver)})"></i>{/if}{/key}
    <i class:play={play && !an && !use8} class:hd8={!!use8} style:--hd8dur={use8 ? `${IDLE8_HD.ms / 1000}s` : undefined} class:anim={!!an && an[1] > 1} class:once={!!an?.[3]} data-pose={pose} style:--n={an?.[1]} style:--n1={an ? Math.max(1, an[1] - 1) : undefined} style:--dur={an ? `${an[2]}s` : undefined} style:--end={an ? `${(an[1] / (L.cols - 1)) * 100}%` : undefined} style:--end1={an ? `${((an[1] - 1) / (L.cols - 1)) * 100}%` : undefined} style:--in={L.idle[0]} style:--idur="{L.idle[1]}s" style:--iend="{(L.idle[0] / (L.cols - 1)) * 100}%" class:dim style:left="{g.dx * scale}px" style:top="{g.dy * scale}px" style:width="{g.w * scale}px" style:height="{g.h * scale}px" style:translate="{nd.dx * scale}px {nd.dy * scale}px" style:background-image="url({use8 ?? heroUrl(id)})" style:background-size={use8 ? `${IDLE8_HD.frames * 100}% 100%` : `${L.cols * 100}% ${L.rows * 100}%`} style:background-position-y={use8 ? '0%' : `${(row / (L.rows - 1)) * 100}%`}></i>
    {#key pose}{#if pfx}<i class="pfx" class:fall={pfx.fall} data-k="pose-fx-front" style:left="{g.dx * scale}px" style:top="{g.dy * scale}px" style:width="{g.w * scale}px" style:height="{g.h * scale}px" style:translate="{nd.dx * scale}px {nd.dy * scale}px" style:background-size="{pfx.n * 100}% 100%" style:--fn={pfx.n} style:--fd={pfxDur} style:--fend="{(pfx.n / (pfx.n - 1)) * 100}%" style:background-image="url({poseFxUrl(pfx.key, 'front', pfx.ver)})"></i>{/if}{/key}
    {#if glw}<i class="hd8 glw" data-k="hero-glow" style:--hd8dur="{IDLE8_HD.ms / 1000}s" style:--glow="{GLOW_MS / 1000}s" style:left="{g.dx * scale}px" style:top="{g.dy * scale}px" style:width="{g.w * scale}px" style:height="{g.h * scale}px" style:translate="{nd.dx * scale}px {nd.dy * scale}px" style:background-image="url({glw})" style:background-size="{IDLE8_HD.frames * 100}% 100%" style:background-position-y="0%"></i>{/if}
  {/if}
</span>

<style>
  .hs { position: relative; display: inline-block; flex: none; }
  i { position: absolute; display: block; background-repeat: no-repeat; background-position-x: 0; image-rendering: pixelated; }
  i.play { animation: idle var(--idur, 1.28s) steps(var(--in, 4)) infinite; } /* 🧙 v12 = 8칸 숨쉬기 줄 */
  i.anim { animation: hrow var(--dur) steps(var(--n)) infinite; } i.anim.once { animation: hrow1 var(--dur) steps(var(--n1)) forwards; }
  @keyframes hrow { from { background-position-x: 0%; } to { background-position-x: var(--end); } }
  @keyframes hrow1 { from { background-position-x: 0%; } to { background-position-x: var(--end1); } }
  i.i8 { animation: idle8 1.3s steps(8) infinite; }
  i.hd8 { animation: idle8 var(--hd8dur, 1.3s) steps(8) infinite; } /* 🫁 #63 */
  i.glw { animation: idle8 var(--hd8dur, 1.3s) steps(8) infinite, glowP var(--glow, 1.2s) ease-in-out infinite; pointer-events: none; } /* ✨ 숨쉬기 빛 칸 */
  @keyframes glowP { 0%, 100% { opacity: 0; } 50% { opacity: 1; } }
  @keyframes idle8 { from { background-position-x: 0%; } to { background-position-x: 114.2857%; } }
  @keyframes idle { from { background-position-x: 0%; } to { background-position-x: var(--iend, 133.333%); } }
  i.pfx { pointer-events: none; animation: pfx var(--fd, 0.6s) steps(var(--fn)) infinite; } /* 🧙 동작 공통 이펙트 */
  i.pfx.fall { animation: pfxA 0.6s steps(5) forwards, pfxB 0.9s steps(5) 0.6s infinite; } /* 먼지 5칸 한 번 → 별 빙글 5칸 돎 */
  @keyframes pfx { from { background-position-x: 0%; } to { background-position-x: var(--fend); } }
  @keyframes pfxA { from { background-position-x: 0%; } to { background-position-x: 71.4286%; } }
  @keyframes pfxB { from { background-position-x: 42.8571%; } to { background-position-x: 114.2857%; } }
  i.dim { filter: brightness(0) opacity(0.55); }
  .aura i:not(.dim):not(.pfx) { filter: drop-shadow(0 0 var(--ar) var(--a1)) drop-shadow(0 0 1px var(--a2)); }
  .aura::after { content: ''; position: absolute; left: 50%; bottom: 0; width: 76%; height: 16%; min-height: 8px; transform: translateX(-50%); border-radius: 50%; pointer-events: none; z-index: -1;
    background: radial-gradient(ellipse, color-mix(in srgb, var(--a1) 70%, transparent), transparent 70%); animation: pool 3.2s ease-in-out infinite; }
  @keyframes pool { 0%, 100% { opacity: 0.45; transform: translateX(-50%) scale(0.9); } 50% { opacity: 0.9; transform: translateX(-50%) scale(1.08); } }
  .au-on::after { display: none !important; } .au-on i:not(.dim) { filter: none !important; }
  @media (prefers-reduced-motion: reduce) { i.i8, i.hd8, i.play, i.anim, .aura::after { animation: none; } i.glw, i.pfx { display: none; } }
</style>
