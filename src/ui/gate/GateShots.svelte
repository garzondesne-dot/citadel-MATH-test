<script lang="ts">
  // 🌀 차원문 쌓기 TV 연출 (📜 12/2 선생님 「A + C」 · DECISIONS 8bb1d41 · 머리 🔨)
  //   ⚡ 정답 +1 마다 = 문 앞에 선 그 학생 용사가 자기 속성 공격(레이드 공격 그대로 · 새 그림 없음)을 문으로 쏨 → 문 테두리에 빛 벽돌 한 칸 · 머리 위 이름 0.5초
  //   몰리면 0.6초 간격 줄 · 줄이 8 넘으면 4명씩 함께 · 놓치는 정답 없음 · ⚡ 10마다 직전 쏜 용사들 합동 빔 1.5초 · 틀린 답 · 순위 = 표시 없음
  //   에너지 숫자 = GateTV 그대로(바로 맞게) · 이 칸은 연출만
  import { onDestroy, untrack } from 'svelte';
  import type { Room, Store } from '../../model/types';
  import { attack, preload as atkPreload } from '../fx/attack';
  import { ladder } from '../../model/hero';
  import { gateBase, myGatePath, type MyGate } from '../../school/gate';
  import { sfx } from '../sound.svelte';
  const { S, R, cls, now, pupils, host }: { S: Store; R: Room; cls: string; now: number; pupils: { uid: string; num: number; name: string }[]; host: HTMLElement | null } = $props();
  type Shot = { uid: string; num: number };
  let prev: Record<number, number> | null = null, q: Shot[] = [], busy = false, total = 0, recent: Shot[] = [];
  let tags = $state<Record<string, string>>({}), beam = $state(0);
  const eOf = (n: number) => Math.max(0, Number(S.get<MyGate>(myGatePath(gateBase(cls, n)))?.e) || 0);
  $effect(() => { void now; untrack(() => {
    const cur: Record<number, number> = {}; for (const p of pupils) cur[p.num] = eOf(p.num);
    if (prev) for (const p of pupils) { const d = Math.min(20, cur[p.num]! - (prev[p.num] ?? cur[p.num]!)); for (let k = 0; k < d; k++) q.push({ uid: p.uid, num: p.num }); }
    prev = cur; if (q.length) void pump();
  }); });
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  let dead = false; onDestroy(() => { dead = true; });
  async function pump() {
    if (busy) return; busy = true;
    try { while (q.length && !dead) { const batch = q.splice(0, q.length > 8 ? 4 : 1); batch.forEach((s) => void fire(s)); total += batch.length; recent = [...recent, ...batch].slice(-10); if (Math.floor(total / 10) > Math.floor((total - batch.length) / 10)) void joint(); await sleep(600); } }
    finally { busy = false; }
  }
  const heroEl = (uid: string) => host?.querySelector(`[data-k="tv-gate-heroes"] [data-uid="${CSS.escape(uid)}"]`) as HTMLElement | null;
  const doorEl = () => host?.querySelector('[data-k="gate-door"]') as HTMLElement | null;
  /** 빛 벽돌 한 칸 = 문 테두리 어딘가 (왼 · 오른 · 위 기둥) */
  function brick() {
    const d = doorEl(); if (!d) return;
    const side = Math.floor(Math.random() * 3), t = Math.random(), b = document.createElement('i');
    b.className = 'gbrick'; b.dataset.k = 'gate-brick';
    const [x, y] = side === 0 ? [4, 10 + t * 85] : side === 1 ? [96, 10 + t * 85] : [10 + t * 80, 4];
    b.style.cssText = `position:absolute;left:${x}%;top:${y}%;width:16%;height:6%;transform:translate(-50%,-50%);border-radius:3px;background:linear-gradient(180deg,#fff7c8,#ffd25a 55%,#ff9a2a);box-shadow:0 0 14px 4px rgba(255,210,90,.85),0 0 40px 10px rgba(140,200,255,.45);pointer-events:none;z-index:6;animation:gbrick 1.2s ease-out forwards`;
    d.appendChild(b); setTimeout(() => b.remove(), 1300);
    d.animate?.([{ translate: '0 0' }, { translate: '-4px 1px' }, { translate: '3px -1px' }, { translate: '0 0' }], { duration: 220 });
  }
  async function fire(s: Shot, vol = 0.35) {
    const p = R.players?.[s.uid] as { hero?: number; fx?: string } | undefined, hero = Number(p?.hero) || 0, fx = p?.fx || ladder(hero)[0] || 'flame';
    const name = pupils.find((x) => x.uid === s.uid)?.name ?? `${s.num}번`;
    tags = { ...tags, [s.uid]: name }; setTimeout(() => { const n = { ...tags }; delete n[s.uid]; tags = n; }, 900);
    const hb = heroEl(s.uid), d = doorEl();
    if (!host || !d) { brick(); return; }
    atkPreload(hero, fx); hb?.classList.add('gshoot');
    try { await attack(host, { heroBox: hb ?? null, monBox: d, hero, fx, noDmg: true, rest: 'idle', hits: 1, calm: true, view: 'tv', vol, onHit: brick } as Parameters<typeof attack>[1]); if (!hb) brick(); }
    catch { brick(); }
    finally { hb?.classList.remove('gshoot'); }
  }
  /** ⚡ 10마다 = 직전 쏜 용사들 합동 빔 1.5초 */
  async function joint() {
    const who = [...new Map(recent.map((s) => [s.uid, s])).values()].slice(-6);
    beam++; sfx('star', 0.7);
    who.forEach((s, k) => setTimeout(() => void fire(s, 0.2), k * 80));
    await sleep(1500);
  }
</script>

{#each Object.entries(tags) as [u, nm] (u)}{@const el = heroEl(u)}{#if el && host}{@const r = el.getBoundingClientRect()}{@const h = host.getBoundingClientRect()}<span class="gtag" data-k="gate-shot-tag" style:left="{r.left - h.left + r.width / 2}px" style:top="{r.top - h.top - 8}px">{nm}</span>{/if}{/each}
{#key beam}{#if beam}<i class="gbeam" data-k="gate-beam" aria-hidden="true"></i>{/if}{/key}

<style>
  .gtag { position: absolute; z-index: 7; transform: translate(-50%, -100%); padding: 0.2cqh 0.8cqw; border-radius: 99px; background: rgba(10, 8, 20, 0.82); border: 1px solid #ffd25a; color: #ffe9a8; font: 800 var(--tv-small, 14px) var(--font); white-space: nowrap; pointer-events: none; animation: gtag 0.9s ease-out forwards; }
  @keyframes gtag { 0% { opacity: 0; translate: 0 6px; } 15%, 70% { opacity: 1; translate: 0 0; } 100% { opacity: 0; } }
  .gbeam { position: absolute; z-index: 5; left: 50%; bottom: 12%; width: 6cqw; height: 62%; transform: translateX(-50%); transform-origin: bottom center; pointer-events: none; border-radius: 99px; background: linear-gradient(0deg, rgba(255, 220, 120, 0), rgba(255, 236, 170, 0.95) 30%, #fff 55%, rgba(140, 210, 255, 0.9) 85%, rgba(140, 210, 255, 0)); box-shadow: 0 0 4cqw 1.5cqw rgba(255, 220, 120, 0.7), 0 0 10cqw 4cqw rgba(120, 190, 255, 0.35); animation: gbeam 1.5s ease-out forwards; }
  @keyframes gbeam { 0% { opacity: 0; transform: translateX(-50%) scaleY(0.1) scaleX(0.4); } 20% { opacity: 1; transform: translateX(-50%) scaleY(1) scaleX(1.2); } 75% { opacity: 1; transform: translateX(-50%) scaleY(1) scaleX(0.9); } 100% { opacity: 0; transform: translateX(-50%) scaleY(1.05) scaleX(0.2); } }
  :global(.gshoot) { z-index: 6; }
  @keyframes -global-gbrick { 0% { opacity: 0; transform: translate(-50%, -50%) scale(2.2); } 25% { opacity: 1; transform: translate(-50%, -50%) scale(1); } 75% { opacity: 1; } 100% { opacity: 0.0; transform: translate(-50%, -50%) scale(0.9); } }
</style>
