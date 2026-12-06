<script lang="ts" module>
  let funSnd = ''; // 🔊 ⭕ · ❌ = 판마다 한 번 (정식 fun.js funSnd)
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { sfx } from '../sound.svelte';
  import type { Room, Store } from '../../model/types';
  import { balList, KIND, norm, oxList, QN, verdict, type Fun, type Kind } from '../../rest/fun';
  import type { Nun } from '../../rest/nunchi';
  import { funOf, nunCheer, nunPress, payFun, pick, type AnyFun } from '../../rest/run';
  import FUNQ from '../../rest/funq.json';
  import TdPhone from './TdPhone.svelte';
  import Td2Phone from './Td2Phone.svelte';
  import DrgPhone from './DrgPhone.svelte';
  import AjPhone from './AjPhone.svelte';
  import LgPhone from './LgPhone.svelte';
  import AkPhone from './AkPhone.svelte';
  import AktPhone from './AktPhone.svelte';
  import type { Akt } from '../../rest/akTeam';
  import type { Ak } from '../../rest/alkkagi';
  import type { Lg } from '../../rest/landgrab';
  import type { Aj } from '../../rest/ajae';
  import type { Drg } from '../../rest/dragon';
  import FunArena from './FunArena.svelte';
  import BottomAction from '../battle/BottomAction.svelte';

  // 📱 학생 폰 · 쉼터 (#142 · 시안 ② ③ ④): 위 = 놀이 이름 · 🧍 살아 있는 인원 / 가운데 = 남은 초 고리 · 문제 / 아래 = 고르기(두 선택지가 곧 주요 단추)
  //   ② 놀이 전 = 🏕 · 남은 쉼터 시간(흐린 고리) · 주요 단추 흐림 「놀이를 기다리는 중」
  //   ④ 💤 안 고름 = 관전 덮개 + 「🙋 다음 판부터 참여」 · 탈락 = 같은 덮개 「탈락 · 끝까지 구경해요」
  //   🔴 집중 = 놀이 시계가 멈춘 자리(fun.frz)로 초를 그림
  const { S, R, code, uid, now }: { S: Store; R: Room; code: string; uid: string; now: number } = $props();
  const f = $derived(funOf(R));
  const fnow = $derived(f?.frz != null ? Number(f.frz) : now);
  const restLeft = $derived(R.state.rest ? Math.max(0, R.state.rest.at + R.state.rest.min * 60e3 - (R.state.holdAt && R.state.focus ? Number(R.state.holdAt) : now)) : 0);
  const mmss = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const cats = FUNQ.cats as Record<string, string>;

  // ── 고르기 놀이 (⚖ 🔄 ⭕) ──
  const isTd = $derived((f?.kind as string) === 'td');
  const isDrg = $derived((f?.kind as string) === 'drg'); // 🐉 #25
  const isAj = $derived((f?.kind as string) === 'aj'); // 😆 11/24
  const isLg = $derived((f?.kind as string) === 'lg'); // 🏁 11/24
  const isAk = $derived((f?.kind as string) === 'ak'); // 🥏 11/24
  const isAkt = $derived((f?.kind as string) === 'akt'); // 🥏 팀전 11/30
  const ff = $derived(f && f.kind !== 'nun' && !isTd && !isDrg && !isAj && !isLg && !isAk && !isAkt ? norm(f as Fun) : null);
  const fv = $derived((R as unknown as { fv?: Record<string, Record<string, string>> }).fv);
  const mine = $derived(ff ? fv?.[ff.rk]?.[uid] ?? '' : '');
  const alive = $derived(!!f && !!(f.alive || {})[uid]);
  const nAlive = $derived(f ? Object.keys(f.alive || {}).length : 0);
  const zz = $derived(!!f && !!(f as { zz?: Record<string, number> }).zz?.[uid]);
  const zzN = $derived(f && f.phase !== 'end' ? Object.keys((f as { zz?: Record<string, number> }).zz || {}).length : 0); // 💤 관전 (정식 zzTag)
  const outN = $derived(ff ? (ff.outAt || {})[uid] : undefined);
  let wake = $state(''); // 🙋 누른 판 (덮개 걷음)
  const cover = $derived.by(() => {
    if (!f || f.phase === 'end' || isTd || isDrg || isAj || isLg || isAk || isAkt) return ''; // 😆 🏁 = 덮개 없음(늦게 와도 그 자리에서 참가 · 답)
    if (f.kind === 'quiz') return alive ? '' : 'see';
    if (alive) return '';
    // 🎬 공개(show) 동안 이번 판에 고른 사람 = 덮개 없이 무대 연출(내 용사 추락)까지 봄 → 다음 판부터 덮개 · 💤 안 고른 사람은 지금처럼 덮개 + 🙋 (정식 phone 도 공개 중엔 무대 + 결과 글)
    if (f.phase === 'show' && !zz && ff?.res && [...ff.res.a, ...ff.res.b, ...(ff.res.c || []), ...ff.res.none].includes(uid)) return '';
    if (zz) return wake === `${f.g}|${(f as Fun).n ?? (f as Nun).round}` ? '' : 'zz';
    return outN != null || f.kind === 'nun' ? 'out' : 'see';
  });
  const secs = $derived(f && f.phase !== 'end' ? Math.max(0, Math.ceil(((f.phase === 'show' ? (ff?.until ?? (f as Nun).to) : f.to) - fnow) / 1000)) : 0);
  const title = $derived(!f ? '🏕 쉼터' : isTd ? '🏰 디펜스' : isDrg ? '🐉 용이 잠든 사이' : isAj ? '😆 아재 퀴즈' : isLg ? '🏁 땅따먹기' : isAk ? '🥏 알까기 난장판' : isAkt ? '🥏 알까기 팀전' : f.kind === 'nun' ? `🙊 눈치게임 · ${(f as Nun).round}판` : f.kind === 'quiz' ? `⭕ OX 타임 · ${ff!.n} / ${Math.min(QN, ff!.queue.length)}` : `${KIND[f.kind as Kind].short} · ${ff!.n}판`);
  const card = $derived.by(() => {
    if (!ff) return '';
    if (ff.s) return ff.s;
    if (ff.rps) return '✊✌️✋ 선생님과 가위바위보!';
    const row = balList()[ff.qi]; return row ? `${cats[row[2]] ?? ''} · 둘 중 하나!` : '';
  });
  const myRes = $derived.by(() => {
    if (!ff || ff.phase !== 'show') return '';
    const r = ff.res!, me = String((ff.marks || {})[uid] || '');
    if (ff.kind === 'quiz') return me.slice(-1) === 'o' ? '⭕ 정답!' : me.slice(-1) === '-' ? '⏱ 시간이 지났어요' : me ? '❌ 아쉬워요 — 해설을 봐요' : '';
    const was = [...r.a, ...r.b, ...(r.c || []), ...r.none].includes(uid);
    if (!was) return '';
    return alive ? '🎉 살아남았다!' : (ff.zz || {})[uid] ? '💤 안 골라서 관전' : `💥 ${r.none.includes(uid) ? '안 골라서' : ff.rps ? '가위바위보에 져서' : KIND[ff.kind].out} 탈락`;
  });

  // 🔊 2차 ⭕ · ❌ 쉼터 놀이 결과 (정식 fun.js 같은 순간 · 공개 1.9초 뒤 · 학생 폰만 · OX 타임 빼고)
  $effect(() => {
    if (!ff || ff.phase !== 'show' || ff.kind === 'quiz' || !ff.res) return;
    const r = ff.res, k = `${ff.g}|${ff.rk}`;
    if (![...(r.a || []), ...(r.b || []), ...(r.c || []), ...(r.none || [])].includes(uid)) return;
    untrack(() => { if (funSnd === k) return; funSnd = k; const no = (r.out || []).includes(uid); setTimeout(() => { if (no) sfx('game-no', 0.8); else sfx('game-ok', 0.8); }, 1900); });
  });

  // ── 🙊 눈치 ──
  const nn = $derived(f && f.kind === 'nun' ? (f as unknown as Nun) : null);
  const myCheer = $derived(nn ? ((R as unknown as { nunE?: Record<string, Record<string, { e: string }>> }).nunE?.[nn.g]?.[uid]?.e ?? '') : '');
  const cheerOn = $derived(!!nn && cover !== 'zz' && (cover === 'out' || cover === 'see' || nn.phase === 'end' || !!nn.out?.[uid]));
  const myPress = $derived(nn ? (R as unknown as { nun?: Record<string, Record<string, Record<string, number>>> }).nun?.[nn.g]?.[nn.round]?.[uid] : undefined);
  const nunMine = $derived(!nn ? '' : nn.said?.[uid] ? `🗣 ${nn.said[uid]}!` : nn.out?.[uid] === 'clash' ? '💥 동시! 탈락' : nn.out?.[uid] === 'last' ? '⌛ 마지막! 탈락' : nn.out?.[uid] ? '⏳ 시간 끝 · 탈락' : myPress ? '…' : '');

  // ── 끝 = 보상 한 번 ──
  let paid = $state<{ gem: number; xp: number } | null>(null);
  $effect(() => { const x = f && f.phase === 'end' && !isTd ? (f as AnyFun) : null; paid = x ? untrack(() => payFun(S, x, uid, code)) : null; });
  const won = $derived(!!f && ((f as { win?: string[] }).win || []).includes(uid));
  const wrongs = $derived.by(() => {
    if (!ff || ff.kind !== 'quiz' || ff.phase !== 'end') return [];
    const mk = String((ff.marks || {})[uid] || '');
    return (ff.hist || []).map((h, k) => (mk[k] && mk[k] !== 'o' ? oxList()[h.qi] : null)).filter((x): x is NonNullable<typeof x> => !!x);
  });
  const opts = $derived(ff ? ff.q.map((t, k) => ({ v: 'abc'[k] as string, t })) : []);
  function choose(v: string) { if (ff && ff.phase === 'pick' && !cover && fnow < ff.to) pick(S, code, ff.rk, uid, v); } // ⏱ 마감 뒤 = 안 받음 (판정은 0.5초 뒤 · #44 ⑨)
  function back() { if (!f) return; if (f.kind === 'nun') nunCheer(S, code, f.g, uid, '🙋'); wake = `${f.g}|${(f as Fun).n ?? (f as Nun).round}`; }
</script>

<div class="fun" role="region" aria-label="쉼터">
  <div class="bar"><div class="tt">{title}</div>{#if isTd || isDrg || isAj || isLg || isAk || isAkt}{:else if f && f.kind !== 'quiz'}<span class="cnt">🧍 {nAlive} / {f.kind === 'nun' ? Object.keys((nn?.alive) || {}).length + Object.keys(nn?.zz || {}).length : ff?.total}</span>{:else if f}<span class="cnt">🧍 {Object.keys(fv?.[ff?.rk ?? ''] || {}).length} / {nAlive}</span>{/if}</div>
  {#if (isAk || isLg || isAj) && (f as unknown as { out?: Record<string, true> }).out?.[uid]}<p class="outb" role="status" data-k="fun-out">📵 연결이 끊겨 이번 판은 끝 · 다음 판에 다시 참가해요</p>{/if}<!-- 📵 #14 (📜 11/24 · DECISIONS a61d7d3) 30초 넘게 끊기면 그 판만 아웃 · 점수 · 💎 그대로 -->
  <div class="mid" class:dimd={!!cover}>
    {#if !f}
      <div class="ic">🏕</div><b class="h">잠깐 쉬어 가요</b>
      <div class="ring rdim">{mmss(restLeft)}</div>
      <p class="bub">선생님이 놀이를 고르는 중</p>
    {:else if isTd && (f as unknown as { v?: number }).v === 2}
      <Td2Phone {S} {R} {code} {uid} {now} />
    {:else if isTd}
      <TdPhone {S} {R} {code} {uid} {now} />
    {:else if isLg}
      <LgPhone {S} {R} {code} {uid} {now} f={f as unknown as Lg} />
    {:else if isAk}
      <AkPhone {S} {R} {code} {uid} {now} f={f as unknown as Ak} />
    {:else if isAkt}
      <AktPhone {S} {R} {code} {uid} {now} f={f as unknown as Akt} />
    {:else if isAj}
      <AjPhone {S} {R} {code} {uid} {now} f={f as unknown as Aj} />
    {:else if isDrg}
      <DrgPhone {S} {R} {code} {uid} {now} f={f as unknown as Drg} />
    {:else if nn}
      {#if nn.phase === 'end'}
        <div class="ic">{won ? '🏆' : '🙊'}</div><b class="h">{won ? '우승! 끝까지 살아남았어요' : `우승 ${(nn.win || []).length}명`}</b>
      {:else}
        <div class="ring" class:rdim={nn.phase !== 'play'}>{nn.phase === 'ready' ? secs : nn.n}</div>
        <div class="card">{nn.phase === 'ready' ? '준비! 1부터 차례로 외쳐요' : nn.phase === 'show' ? `${nn.round}판 끝` : `「${nn.n}」 누가 외칠까?`}<small>둘이 같이 누르면 💥 · 마지막 1명도 탈락</small></div>
        <ul class="ev">{#each (nn.ev || []).slice(-3) as e, k (k)}<li>{e.k === 'say' ? `🗣 ${e.n}` : e.k === 'clash' ? `💥 동시! ${e.u.length}명` : e.k === 'last' ? '⌛ 마지막!' : '⏳ 시간 끝'}</li>{/each}</ul>
        {#if nunMine}<p class="me">{nunMine}</p>{/if}
      {/if}
    {:else if ff}
      {#if ff.phase === 'end'}
        {#if ff.kind === 'quiz'}
          {@const mk = String((ff.marks || {})[uid] || '')}
          <div class="ic">⭕</div><b class="h">{(mk.match(/o/g) || []).length} / {mk.length} 정답</b>
          {#each wrongs.slice(0, 3) as w (w.t)}<p class="wq">📌 「{w.t}」 → {w.a ? '⭕' : '❌'}<small>{w.why}</small></p>{/each}
        {:else}
          <div class="ic">{won ? '🏆' : '🏁'}</div><b class="h">{won ? '우승! 끝까지 살아남았어요' : `우승 ${(ff.win || []).length}명`}</b>
        {/if}
      {:else}
        {#if ff.phase === 'pick'}<div class="ring sm">{secs}</div>{/if}
        <div class="card">{card}<small>{ff.rps ? '선생님 손에 지면 탈락 · 안 내면 💤' : KIND[ff.kind].rule}{#if zzN} · 💤 {zzN}명 관전{/if}</small></div>
        <!-- ⚖ 🔄 ⭕ 무대 = 교실 TV 와 같은 연출 (정식 phone stage · 📜 2026-11-15) -->
        <div class="fa-box"><FunArena {R} f={ff} {now} me={uid} /></div>
        {#if ff.phase === 'show'}<p class="ver">{verdict(ff)}</p>{#if myRes}<p class="me">{myRes}</p>{/if}{/if}
      {/if}
    {/if}
    {#if paid && (paid.gem || paid.xp)}<p class="pay">💎 +{paid.gem}{paid.xp ? ` · EXP +${paid.xp}` : ''} <small>캠프에서 받아요</small></p>{/if}
  </div>
  <!-- 🟡 주요 단추 = BottomAction 한 자리(#151) · 고르기 칸은 그 위 · 주요 단추가 없는 때 = 흐린 단추 + 이유 -->
  {#if cover && !isTd}
    <!-- 덮개(관전 · 탈락 · 관객석) 때도 주요 단추는 같은 자리 · 덮개 위 -->
    {#if cover === 'zz'}<BottomAction dock={false} text="🙋 다음 판부터 참여" onmain={back} />{:else}<BottomAction dock={false} text="👀 구경 중" why="다음 놀이에서 함께해요" />{/if}
  {:else if !f}
    <BottomAction dock={false} text="놀이를 기다리는 중" />
  {:else if nn && nn.phase !== 'end'}
    <BottomAction dock={false} text={nn.phase === 'play' && alive && !myPress ? `🙊 ${nn.n}!` : nn.phase === 'ready' ? '준비…' : nunMine || '기다려요'} disabled={nn.phase !== 'play' || !alive || !!myPress || !!cover} onmain={() => { try { navigator.vibrate?.(30); } catch { /* 무시 */ } nunPress(S, code, nn.g, nn.round, uid); }} />
  {:else if ff && ff.phase !== 'end'}
    <BottomAction dock={false} text={ff.phase === 'pick' ? (mine ? '✓ 골랐어요' : '위에서 골라요') : '다음 판을 기다려요'} why={ff.phase === 'pick' ? (ff.kind === 'quiz' ? '탈락 없는 복습 · 시간 안엔 바꿔도 돼요' : '안 고르면 💤 관전') : ''}>
      {#snippet aux()}<div class="vs" class:three={opts.length === 3}>
        {#each opts as o (o.v)}<button type="button" class="opt {o.v}" class:on={mine === o.v} aria-pressed={mine === o.v} disabled={ff.phase !== 'pick' || (!!cover && cover !== 'zz')} onclick={() => choose(o.v)}>{o.t}{#if mine === o.v} ✓{/if}</button>{/each}
      </div>{/snippet}
    </BottomAction>
  {:else if isTd || (isDrg && f?.phase !== 'end')}
    <!-- 🏰 디펜스 · 🐉 = 그 놀이 화면이 단추를 그림 -->
  {:else}
    <BottomAction dock={false} text="다음 놀이를 기다려요" why={f.kind === 'quiz' ? '맞힌 문장 × 2 EXP' : '선생님이 다음 놀이를 골라요'} />
  {/if}
  {#if cover}
    <div class="cover" role="status">
      <div class="ic">{cover === 'zz' ? '💤' : cover === 'out' ? '👀' : '👀'}</div>
      <b class="h">{cover === 'zz' ? '관전 중' : cover === 'out' ? '탈락 · 끝까지 구경해요' : '관객석'}</b>
      <p class="sub">{cover === 'zz' ? '지난 판에 고르지 않았어요' : cover === 'out' ? '다음 놀이에서 다시 만나요' : '이번 놀이가 끝나면 함께해요'}</p>
      {#if cheerOn}{@render cheerRow()}{/if}
    </div>
  {:else if cheerOn}
    <div class="cheer-dock">{@render cheerRow()}</div>
  {/if}
  <!-- 🙊 응원 (정식 nunchi.js phone · 탈락 · 관객석 · 끝난 뒤 = 👏 🔥 😱 · TV 위로 떠오름 · 💤 관전은 🙋 만(응원이 🙋 를 덮지 않게)) -->
  {#snippet cheerRow()}<div class="cheer" role="group" aria-label="응원">{#each ['👏', '🔥', '😱'] as e (e)}<button type="button" class:on={myCheer === e} aria-label="응원 {e}" onclick={() => { if (nn) { nunCheer(S, code, nn.g, uid, e); try { navigator.vibrate?.(20); } catch { /* 무시 */ } } }}>{e}</button>{/each}</div>{/snippet}
</div>

<style>
  .fun { position: fixed; inset: 0; z-index: 28; background: var(--bg); display: flex; flex-direction: column; max-width: 430px; margin: 0 auto; }
  .outb { flex: none; margin: 0 var(--s4) var(--s2); padding: var(--s2) var(--s3); border-radius: var(--r); background: var(--surface-2); color: var(--text); font: 700 15px var(--font); text-align: center; }
  .bar { flex: none; height: var(--bar-top); display: flex; align-items: center; gap: var(--s2); padding: 0 var(--s4); }
  .tt { flex: 1; min-width: 0; font-size: 17px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cnt { flex: none; background: var(--surface); border-radius: 999px; padding: 4px 10px; font-size: 14px; font-weight: 700; font-variant-numeric: tabular-nums; }
  .mid { flex: 1; min-height: 0; overflow: hidden; padding: 0 var(--s4); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--s3); text-align: center; }
  .mid.dimd { opacity: 0.45; }
  .ic { font-size: 52px; line-height: 1; }
  .h { font-size: 20px; }
  .ring { width: 72px; height: 72px; flex: none; border-radius: 50%; border: 5px solid var(--accent); display: flex; align-items: center; justify-content: center; font-size: 26px; font-weight: 700; font-variant-numeric: tabular-nums; }
  .ring.rdim { border-color: var(--line); color: var(--text-3); }
  .ring.sm { width: 52px; height: 52px; border-width: 4px; font-size: 21px; }
  .mid { container-type: size; }
  .fa-box { flex: none; width: 100%; --fa-w: min(100%, calc(40cqh * 16 / 9)); }
  .bub { margin: 0; background: var(--surface-2); border-radius: var(--r); padding: 10px 12px; font-size: 14px; color: var(--text-2); }
  .card { width: 100%; background: var(--surface); border-radius: var(--r); padding: 14px 16px; font-size: 18px; font-weight: 700; line-height: 1.5; display: flex; flex-direction: column; gap: 4px; }
  .card small { font-size: 13px; font-weight: 500; color: var(--text-2); }
  .ver { margin: 0; font-size: 15px; font-weight: 700; }
  .me { margin: 0; font-size: 18px; font-weight: 700; color: var(--accent); }
  .wq { margin: 0; width: 100%; text-align: left; font-size: 14px; background: var(--surface); border-radius: var(--r); padding: 8px 12px; display: flex; flex-direction: column; gap: 2px; }
  .wq small { color: var(--text-2); font-size: 13px; }
  .ev { list-style: none; margin: 0; padding: 0; display: flex; gap: 6px; font-size: 14px; color: var(--text-2); }
  .ev li { background: var(--surface); border-radius: 999px; padding: 4px 10px; }
  .pay { margin: 0; font-weight: 700; color: var(--gem); } .pay small { color: var(--text-3); font-weight: 500; }
  .vs { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
  .vs.three { flex-direction: row; } .vs.three .opt { flex: 1; height: 96px; font-size: 18px; }
  .opt { flex: none; height: 88px; border: 3px solid transparent; border-radius: 16px; color: #fff; font: 700 21px var(--font); box-shadow: 0 4px 0 rgba(0, 0, 0, 0.45); padding: 0 var(--s2); }
  .opt.a { background: #2f5f9e; } .opt.b { background: #9e3f3f; } .opt.c { background: #4a7a3a; }
  .opt.on { border-color: var(--accent); }
  .opt:disabled { opacity: 0.5; box-shadow: none; }
  .opt:active:not(:disabled) { transform: translateY(2px); box-shadow: none; }
  .why { margin: 0; text-align: center; font-size: 13px; color: var(--text-3); }
  .cover { position: absolute; inset: 0; z-index: 3; background: rgba(8, 9, 12, 0.88); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--s2); padding: var(--s5); text-align: center; }
  .cover .sub { margin: 0; color: var(--text-2); font-size: 14px; }
  .cheer { display: flex; gap: var(--s2); justify-content: center; margin-top: var(--s3); }
  .cheer button { min-width: 64px; min-height: var(--tap); border-radius: var(--r); border: 1px solid rgba(255, 255, 255, 0.14); background: var(--surface-2); font-size: 26px; box-shadow: 0 3px 0 rgba(0, 0, 0, 0.45); }
  .cheer button:active { transform: translateY(2px); box-shadow: none; }
  .cheer button.on { border-color: var(--accent); }
  .cheer-dock { flex: none; padding: 0 var(--s4) var(--s2); }
</style>
