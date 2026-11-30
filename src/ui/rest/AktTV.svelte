<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import type { Room } from '../../model/types';
  import { AKT, teamCount, viewRunnerT, type Akt, type Side } from '../../rest/akTeam';
  import { camT, drawAkT, TEAM_COL, TEAM_IC, TEAM_NAME } from './akDrawT';
  // 🥏 알까기 팀전 · 종합실 (📜 11/27 TEAM-FINAL-v1 2절): 왼쪽 = 판 전체(붉은 편 아래 · 푸른 편 위) · 오른쪽 = 단계 · 남은 알 · 차례 · 응원석
  //   자리 잡기 = 가운데 가림막 · 양쪽 진영 가려짐 · 공개 = 조준선 한꺼번에 · 차례 = 그 편 진영 테두리 빛 + 남은 시간 막대
  const { R, f, now, nameOf, clock }: { R: Room; f: Akt; now: number; nameOf: (u: string) => string; clock: () => number } = $props();
  const joinN = $derived(Object.keys(((R as unknown as { fv?: Record<string, Record<string, unknown>> }).fv?.[`akt${f.g}_j`]) || {}).length);
  const sec = $derived(Math.max(0, Math.ceil((f.to - now) / 1000)));
  const cnt = $derived(teamCount(f));
  const short = (u: string) => nameOf(u).replace(/^\d+\s*/, '').replace(/^🤖/, '') || '?';
  const members = (t: Side) => Object.entries(f.team || {}).filter(([, x]) => x === t).map(([u]) => u).sort();
  const seat = (t: Side) => members(t).filter((u) => f.st?.[u] && !f.st[u]!.on);
  const turnMs = () => AKT.turnMs * (Number((globalThis as { __AK_SPEED?: number }).__AK_SPEED) || 1);
  const line = $derived(
    f.phase === 'split' ? '편 나누기' : f.phase === 'place' ? `🙈 자리 잡기 ${sec}초` : f.phase === 'aim' ? `${f.round}라운드 · 모두 겨누기 ${sec}초` : f.phase === 'reveal' ? '👀 조준선 공개!' :
    f.phase === 'turn' ? (f.side == null ? '💥 동시 발사!' : `${TEAM_IC[f.side]} ${TEAM_NAME[f.side]} 차례${f.mv && now >= f.to ? '' : ` ${sec}초`}`) : f.wt == null ? '🤝 무승부!' : `🏆 ${TEAM_IC[f.wt]} ${TEAM_NAME[f.wt]} 승리!`);
  let cv = $state<HTMLCanvasElement>(), raf = 0; const run = viewRunnerT();
  const dust: { x: number; y: number; t0: number }[] = []; const seen = new Set<string>();
  const fit = (c: HTMLCanvasElement) => { const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d); if (w && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; } };
  function frame() {
    raf = requestAnimationFrame(frame); const c = cv; if (!c) return; fit(c); const g = c.getContext('2d'); if (!g) return;
    const v = run(f, clock()), t = performance.now();
    for (const e of [...v.ev, ...(f.ev || [])]) { const key = `${f.g}|${e.u}`; if (!seen.has(key)) { seen.add(key); dust.push({ x: e.x, y: e.y, t0: t }); } }
    while (dust.length && t - dust[0]!.t0 > 800) dust.shift();
    const d = Math.min(2, devicePixelRatio || 1);
    drawAkT(g, c.width, c.height, f.h, v.st, camT(c.width, c.height, f.h, false, 6 * d), { team: f.team, dpr: d, ar: f.ar, label: short, curtain: f.phase === 'place' ? 'both' : undefined, hide: f.phase === 'place' ? () => true : undefined, turn: f.phase === 'turn' ? f.side : undefined, aims: f.phase === 'reveal' ? f.aims : undefined, dust, now: t });
  }
  onMount(() => { raf = requestAnimationFrame(frame); });
  onDestroy(() => cancelAnimationFrame(raf));
</script>

<div class="atv" class:on={f.phase !== 'join'} data-k="akt-tv" data-phase={f.phase}>
  {#if f.phase === 'join'}
    <div class="intro">
      <p class="t">🥏 알까기 팀전</p>
      <p class="rule">폰에서 <b>🙋 참가</b> → 🔴 붉은 편 · 🔵 푸른 편으로 나눠 상대 알을 판 밖으로! · 쏜 알이 처음 맞힌 알만 떨어져요 · 한쪽 편이 모두 떨어지면 끝</p>
      <p class="big" data-k="akt-tv-join">참가 {joinN}명</p>
      <p class="rule small">4명부터 · 선생님 폰 「▶ 출발」</p>
    </div>
  {:else}
    <canvas bind:this={cv} class="board" data-k="akt-tv-board"></canvas>
    <div class="side">
      <p class="t">🥏 알까기 팀전{f.round ? ` · ${f.round}라운드` : ''}</p>
      <p class="turn" data-k="akt-tv-line" style:color={f.phase === 'turn' && f.side != null ? TEAM_COL[f.side] : f.phase === 'end' && f.wt != null ? TEAM_COL[f.wt] : '#f5b84a'}>{line}</p>
      {#if f.phase === 'turn' && f.side != null && !f.mv}<div class="bar"><i style:background={TEAM_COL[f.side]} style:width="{Math.max(0, Math.min(100, ((f.to - now) / turnMs()) * 100))}%"></i></div>{/if}
      {#each [1, 0] as const as t (t)}
        <div class="tm" style:--tc={TEAM_COL[t]} data-k="akt-tv-team{t}">
          <p class="tn">{TEAM_IC[t]} {TEAM_NAME[t]} <b>{cnt[t]}</b></p>
          {#if f.phase === 'split'}<p class="ml">{members(t).map(short).join(' · ')}</p>{/if}
          {#if seat(t).length}<p class="ml">🪑 {seat(t).map(short).join(' · ')}</p>{/if}
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .atv { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 4cqw; padding: 8cqh 4cqw 10cqh; container-type: size; color: #f2f3f5; }
  .intro { display: grid; gap: 2cqh; text-align: center; max-width: 80cqw; }
  .t { margin: 0; font: 900 4.4cqh var(--font); } .rule { margin: 0; font: 600 2.8cqh/1.5 var(--font); color: #b4b8c2; } .small { font-size: 2.4cqh; }
  .big { margin: 0; font: 900 9cqh var(--font); color: #f5b84a; }
  .atv.on { display: grid; grid-template-columns: auto minmax(0, 30cqw); align-items: center; justify-content: center; gap: 2.5cqw; padding: 0 2cqw 0; }
  .board { width: min(86cqh, 64cqw); height: min(86cqh, 64cqw); display: block; margin-bottom: 10cqh; }
  .side { display: grid; gap: 2cqh; min-width: 0; }
  .turn { margin: 0; font: 900 5.4cqh var(--font); font-variant-numeric: tabular-nums; }
  .bar { height: 1.4cqh; border-radius: 1cqh; background: rgba(255, 255, 255, 0.1); overflow: hidden; } .bar i { display: block; height: 100%; transition: width 0.15s linear; }
  .tm { padding: 1.4cqh 1.6cqw; border-radius: 1.4cqh; background: rgba(255, 255, 255, 0.06); border-left: 0.8cqh solid var(--tc); }
  .tn { margin: 0; font: 800 3.4cqh var(--font); } .tn b { color: var(--tc); font-size: 4.4cqh; margin-left: 0.6cqw; }
  .ml { margin: 0.6cqh 0 0; font: 600 2.4cqh/1.4 var(--font); color: #b4b8c2; }
</style>
