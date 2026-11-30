<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import type { Room, Store } from '../../model/types';
  import { AKT, canFire, clampSpot, defaultSpots, fullPath, predictT, teamCount, viewRunnerT, rkPlaceT, rkShotT, type Akt, type Side, type TShot, type TStone } from '../../rest/akTeam';
  import { aktJoin, aktPlace, aktShoot } from '../../rest/run';
  import { pullAnchor, pullPower } from './pull';
  import { camT, drawAkT, TEAM_COL, TEAM_IC, TEAM_NAME, toBoard, toScr, type TCam } from './akDrawT';
  // 🥏 알까기 팀전 · 학생 폰 (📜 11/27 TEAM-FINAL-v1): 판 = 화면 폭 꽉 · 우리 편이 늘 아래(푸른 편 = 판을 180° 돌려 봄)
  //   자리 잡기 = 내 알을 끌어다 놓음(우리 진영 안 · 상대 진영 = 가림막) · 첫 턴 · 같은 수 = 당겨 놓으면 저장만 · 공격 시간 = 놓는 순간 발사
  const { S, R, code, uid, now, f }: { S: Store; R: Room; code: string; uid: string; now: number; f: Akt } = $props();
  const fv = $derived((R as unknown as { fv?: Record<string, Record<string, unknown>> }).fv);
  const joined = $derived(!!fv?.[`akt${f.g}_j`]?.[uid] || f.team?.[uid] != null);
  const nick = (u: string) => (R.players?.[u] as { nick?: string; name?: string } | undefined)?.nick || (u === uid ? '나' : '친구');
  const myT = $derived(f.team?.[uid] as Side | undefined);
  const sec = $derived(Math.max(0, Math.ceil((f.to - now) / 1000)));
  const cnt = $derived(teamCount(f));
  const me = $derived(f.st?.[uid]);
  const picks = $derived((fv?.[rkPlaceT(f.g)] as Record<string, { x: number; y: number }> | undefined) || {});
  const myShot = $derived((fv?.[rkShotT(f.g)] as Record<string, TShot> | undefined)?.[uid]);
  const saved = $derived(f.phase === 'aim' && !!myShot && !!me && myShot.n > me.n);
  const myTurn = $derived(f.phase === 'turn' && f.side != null && f.side === myT);
  const can = $derived(myT != null && canFire(f, uid) && (f.phase === 'aim' || (myTurn && !(myShot && me && myShot.n > me.n))));

  let cv = $state<HTMLCanvasElement>(), raf = 0, view: Record<string, TStone> = {}; const run = viewRunnerT();
  let drag: { x: number; y: number; cx: number; cy: number; mode: 'aim' | 'move' } | null = $state(null), local: [number, number] | null = $state(null);
  const dpr = () => Math.min(2, devicePixelRatio || 1);
  let cam: TCam = { k: 1, ox: 0, oy: 0, flip: false };
  /** 자리 잡기 동안 보이는 알 = 우리 편만 (고른 자리 · 아니면 기본 줄) */
  function placeView(): Record<string, TStone> {
    const def = defaultSpots(f.team, f.h), out: Record<string, TStone> = {};
    for (const [u, t] of Object.entries(f.team)) { if (t !== myT) continue; const p = u === uid && local ? local : picks[u] ? clampSpot(t, picks[u]!.x, picks[u]!.y, f.h, f.ar) : def[u]!; out[u] = { x: p[0], y: p[1], vx: 0, vy: 0, on: 1, s: 0, ok: 0, tg: '', n: 0, tk: '' }; }
    return out;
  }
  function frame() {
    raf = requestAnimationFrame(frame);
    const c = cv; if (!c) return; fit(c); const g = c.getContext('2d'); if (!g) return;
    const W = c.width, H = c.height; cam = camT(W, H, f.h, myT === 1, EDGE * dpr()); // 🐞 11/30 모서리 알 = 화면 끝(안드로이드 뒤로 가기 끌기 자리)에서 떨어지게
    view = f.phase === 'place' ? placeView() : run(f, S.now()).st;
    let path = null;
    if (drag?.mode === 'aim' && can) { const p = aimOf(drag); if (p) path = predictT(view, f.h, uid, p.a, p.p, f.phase === 'turn' && myT != null && fullPath(f, myT), f.ar); }
    const aims = f.phase === 'reveal' ? f.aims : saved && myShot && !drag ? { [uid]: myShot } : undefined;
    const pull = drag?.mode === 'aim' && can ? { x: drag.x, y: drag.y, cx: drag.cx, cy: drag.cy, p: aimOf(drag)?.p ?? -1 } : undefined;
    drawAkT(g, W, H, f.h, view, cam, { pull, me: uid, team: f.team, dpr: dpr(), ar: f.ar, label: (u) => (u === uid ? '나' : nick(u)), curtain: f.phase === 'place' && myT != null ? ((1 - myT) as Side) : undefined, turn: f.phase === 'turn' ? f.side : undefined, aims, path });
  }
  const fit = (c: HTMLCanvasElement) => { const r = c.getBoundingClientRect(), d = dpr(), w = Math.round(r.width * d), h = Math.round(r.height * d); if (w && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; } };
  onMount(() => { raf = requestAnimationFrame(frame); });
  onDestroy(() => cancelAnimationFrame(raf));

  const pt = (e: PointerEvent) => { const r = cv!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * cv!.width, y: ((e.clientY - r.top) / r.height) * cv!.height }; };
  /** 🐞 11/30 선생님 「모서리에 몰리면 잘 안 된다」: 모서리 알을 누르고 바깥으로 당기면 손가락이 화면 끝에 막혀 힘이 안 실림
   *  → ① 판을 화면 끝에서 EDGE px 띄움 ② 당김 시작점 = 누른 곳이지만 화면 끝에서 PULL px 안쪽으로 옮김(방향 · 힘은 그 점 기준 · 화면에 고리로 보임)
   *  ③ 가장 센 힘까지 당기는 길이 110 → 80px (힘 세 단계 · 규칙 그대로) */
  const EDGE = 26;
  /** 당긴 반대쪽 = 날아가는 쪽 (화면 → 판 · 돌려 본 판이면 반대로) */
  function aimOf(d: { x: number; y: number; cx: number; cy: number }) {
    const dx = (d.x - d.cx) / dpr(), dy = (d.y - d.cy) / dpr(), p = pullPower(Math.hypot(dx, dy)); if (p < 0) return null;
    const s = cam.flip ? -1 : 1; return { a: Math.atan2(dy * s, dx * s), p };
  }
  function down(e: PointerEvent) {
    const p = pt(e); (e.target as Element).setPointerCapture?.(e.pointerId);
    if (f.phase === 'place' && myT != null) { drag = { x: p.x, y: p.y, cx: p.x, cy: p.y, mode: 'move' }; local = clampSpot(myT, ...toBoard(cam, p.x, p.y), f.h, f.ar); return; }
    if (!can) return; const o = pullAnchor(cv!, p.x, p.y); drag = { x: o.x, y: o.y, cx: p.x, cy: p.y, mode: 'aim' };
  }
  function move(e: PointerEvent) { if (!drag) return; const p = pt(e); drag = { ...drag, cx: p.x, cy: p.y }; if (drag.mode === 'move' && myT != null) local = clampSpot(myT, ...toBoard(cam, p.x, p.y), f.h, f.ar); }
  function up() {
    const d = drag; drag = null; if (!d) return;
    if (d.mode === 'move') { if (local && f.phase === 'place') aktPlace(S, code, f.g, uid, local[0], local[1]); return; }
    if (!can || !me) return; const a = aimOf(d); if (!a) return;
    aktShoot(S, code, f.g, uid, { ...a, n: me.n + 1 }); // 첫 턴 · 같은 수 = 저장(다시 당기면 바꿈) · 공격 시간 = 놓는 순간 발사
    try { navigator.vibrate?.(25); } catch { /* 없음 */ }
  }
  $effect(() => { if (f.phase !== 'place') local = null; });
  const fallen = $derived(Object.entries(f.st || {}).filter(([, s]) => !s.on).map(([u]) => u));
  const hint = $derived(
    f.phase === 'place' ? '👆 내 알을 끌어다 놓아요 · 우리 진영 안에서만' :
    !me?.on ? '🪑 응원석 · 친구들 판을 봐요' :
    f.phase === 'aim' ? (saved ? '✅ 저장됨 · 다시 당기면 바꿔요 · 시간이 끝나면 함께 발사' : '👆 판 아무 데나 눌러 당겼다 놓아 겨눠요 (놓아도 저장만)') :
    f.phase === 'reveal' ? '👀 모두의 조준선 공개!' :
    f.phase === 'turn' && f.side == null ? '💥 동시 발사!' :
    myTurn ? (can ? '👆 판 아무 데나 눌러 당겼다 놓으면 바로 발사 · 한 사람 한 발' : '✅ 쐈어요 · 친구들이 이어 쏴요') :
    f.phase === 'turn' ? `${TEAM_IC[f.side ?? 0]} ${TEAM_NAME[f.side ?? 0]} 차례 · 지켜봐요` : '');
  const band = $derived(
    f.phase === 'split' ? '편 나누기' : f.phase === 'place' ? `자리 잡기 ${sec}초` : f.phase === 'aim' ? `${f.round}라운드 · 겨누기 ${sec}초` : f.phase === 'reveal' ? '조준선 공개' :
    f.phase === 'turn' ? (f.side == null ? `${f.round}라운드 · 발사!` : `${f.round}라운드 · ${TEAM_IC[f.side]} 차례 ${f.mv && now >= f.to ? '…' : `${sec}초`}`) : '🏆 결과');
</script>

<div class="ak" data-k="akt-phone" data-phase={f.phase} data-team={myT ?? ''}>
  {#if f.phase === 'join'}
    <p class="band">🥏 알까기 팀전</p>
    <p class="rule">🔴 붉은 편 · 🔵 푸른 편 · 우리 편 알을 지키고 상대 알을 판 밖으로! · 쏜 알이 처음 맞힌 알만 떨어져요</p>
    {#if joined}<p class="ok" data-k="akt-joined">✅ 참가했어요 · 선생님이 「출발」을 누르면 편을 나눠요</p>
    {:else}<button type="button" class="big" data-k="akt-join" onclick={() => aktJoin(S, code, f.g, uid)}>🙋 참가</button>{/if}
  {:else if myT == null}
    <p class="band">🥏 알까기 팀전</p>
    <p class="rule">{f.phase === 'end' ? '이번 판은 끝났어요' : '이번 판은 구경해요 · 다음 판에 참가해요'}</p>
  {:else if f.phase === 'split'}
    <p class="band">편 나누기</p>
    <p class="team" data-k="akt-myteam" style:--tc={TEAM_COL[myT]}>너는 {TEAM_IC[myT]} {TEAM_NAME[myT]}</p>
    <p class="rule">같은 편: {Object.entries(f.team).filter(([u, t]) => t === myT && u !== uid).map(([u]) => nick(u)).join(' · ') || '없음'}</p>
  {:else if f.phase === 'end'}
    <p class="res" data-k="akt-res" style:--tc={f.wt == null ? 'var(--text)' : TEAM_COL[f.wt]}>{f.wt == null ? '🤝 무승부' : f.wt === myT ? '🏆 우리 편 승리!' : `${TEAM_IC[f.wt]} ${TEAM_NAME[f.wt]} 승리`}</p>
    <p class="rule">남은 알 🔴 {cnt[0]} · 🔵 {cnt[1]} · {f.round}라운드</p>
  {:else}
    <p class="band" data-k="akt-band"><b style:color={TEAM_COL[myT]}>{TEAM_IC[myT]} {TEAM_NAME[myT]}</b> · {band} · <span class="cnt">🔴 {cnt[0]} : {cnt[1]} 🔵</span></p>
    <div class="wrap">
      <canvas bind:this={cv} class="board" data-k="akt-board" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={() => (drag = null)} aria-label="알까기 팀전 판 · 눌러서 뒤로 당겼다 놓아요"></canvas>
      {#if f.phase === 'turn' && f.side != null && !f.mv}<div class="bar" style:--tc={TEAM_COL[f.side]} style:width="{Math.max(0, Math.min(100, ((f.to - now) / (AKT.turnMs * ((globalThis as { __AK_SPEED?: number }).__AK_SPEED || 1))) * 100))}%"></div>{/if}
    </div>
    <p class="hint" data-k="akt-hint">{hint}</p>
    {#if fallen.length}<p class="seat" data-k="akt-seat">🪑 응원석 {fallen.map((u) => `${TEAM_IC[f.team[u] ?? 0]}${u === uid ? '나' : nick(u)}`).join(' ')}</p>{/if}
  {/if}
</div>

<style>
  .ak { overscroll-behavior: contain; display: flex; flex-direction: column; align-items: center; gap: var(--s3); width: 100%; text-align: center; }
  .band { margin: 0; font: 800 16px var(--font); color: var(--text); } .cnt { font-variant-numeric: tabular-nums; }
  .rule { margin: 0; font: 600 15px/1.5 var(--font); color: var(--text-2); } .ok { margin: 0; font: 700 16px var(--font); color: var(--ok); }
  .big { min-height: 64px; padding: 0 var(--s6); border-radius: var(--r); border: 0; background: var(--accent); color: var(--on-accent); font: 900 22px var(--font); box-shadow: 0 3px 0 var(--press-sh); }
  .team, .res { margin: 0; font: 900 28px var(--font); color: var(--tc); }
  .wrap { touch-action: none; position: relative; width: min(100vw, 560px); margin-inline: calc((100% - min(100vw, 560px)) / 2); aspect-ratio: 1; }
  .board { width: 100%; height: 100%; touch-action: none; display: block; background: #1a1410; }
  .bar { position: absolute; left: 0; bottom: 0; height: 6px; background: var(--tc); transition: width 0.15s linear; }
  .hint { margin: 0; min-height: 22px; font: 700 15px var(--font); color: var(--text); }
  .seat { margin: 0; font: 600 14px var(--font); color: var(--text-2); }
</style>
