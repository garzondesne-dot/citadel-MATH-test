<script lang="ts">
  import Sheet from '../battle/Sheet.svelte';
  import type { Store } from '../../model/types';
  import { MAXT } from '../../school/survey';
  import { blank12, firstGap12, check12, INTRO12, NONE, Q12S, SCALE, SECS, submit12, toggleMulti } from '../../school/survey12';
  import { sfx } from '../sound.svelte';
  import SurveyAck from './SurveyAck.svelte';
  import { doneFPath, FINAL_PATH, finalOf, isDoneF, MAXF, mergedItems, SCALE5, submitMerged, type FItem } from '../../school/finalSurvey';
  import { feat } from '../../school/features.svelte';
  // 📜 12/1 선생님 「확실히 인지했다는 점 체크」 → 「요즘 기준으로」 = 체크 2개 (11/17 과 같은 문장을 요즘 기준으로 비교)
  const ACK12 = ['요즘 수학 시간을 떠올리며 답해 주세요 (오늘 한 시간만이 아니라)', '이름 없이 저장되고 성적과 상관없어요. 솔직하게 답할수록 다음 수업이 좋아져요'] as const;

  // 📝 12월 마무리 설문 창 (📜 11/23 · 24문항 · 아래 시트 · 이름 없이) — 생김새 = 11/17 설문 창과 같은 부품 · 눈금 같음
  //   보내기 = 빈칸이면 그 문항으로 · 보상 +5 EXP · 💎 +10 (한 번 · 한도 밖)
  const { S, cls, num, excluded, onpaid, onclose }: { S: Store; cls: string; num: number; excluded: boolean; onpaid: (gem: number, xp: number) => void; onclose: () => void } = $props();
  const a = $state(blank12());
  let err = $state(''), busy = $state(false), shakeQ = $state(0), ack = $state(false), nope = $state(0), ackEl = $state<HTMLElement | null>(null);
  const ackMsg = '먼저 위의 체크 칸을 모두 켜 주세요';
  function locked(e: Event) { if (ack) return; e.preventDefault(); e.stopPropagation(); nope++; err = ackMsg; ackEl?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  let box = $state<HTMLElement | null>(null);
  const setV = (n: number, v: number) => { a.v[n] = v; if (err) err = ''; };
  // 📜 12/1 합친 판: 26 ~ 30 = 마지막 설문 문항(서버 칸 · 글은 저장소에 없음) · 이미 마지막 설문을 낸 학생 = 안 보임 · 앞에 체크 한 줄
  const ACKX = ['여기부터는 한 학기를 돌아보며 답해 주세요.'] as const, XN = 26;
  let xItems = $state<FItem[] | null>(null), ackX = $state(false), nopeX = $state(0), ackXEl = $state<HTMLElement | null>(null);
  const xv = $state<(number | string | null)[]>([]), xo = $state<Record<number, string>>({});
  $effect(() => { if (!feat('final-survey')) return; const get = async <T,>(p: string): Promise<T | null> => { try { return S.fetch ? await S.fetch<T>(p) : S.get<T>(p); } catch { return null; } };
    void Promise.all([get<unknown>(FINAL_PATH), get<unknown>(doneFPath(cls, num))]).then(([d, done]) => { if (done === true || isDoneF(S, cls, num)) return; const it = mergedItems(finalOf({ get: <T,>(p: string) => (p === FINAL_PATH ? (d as T) : null) })); if (it) { xv.length = 0; xv.push(...it.map(() => null)); xItems = it; } }); });
  const ackXMsg = '「여기부터는 한 학기를 돌아보며」 체크 칸을 켜 주세요';
  function lockedX(e: Event) { if (ackX) return; e.preventDefault(); e.stopPropagation(); nopeX++; err = ackXMsg; ackXEl?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  function xGap(): number { if (!xItems) return -1; for (let k = 0; k < xItems.length; k++) { const it = xItems[k]!, v = xv[k]; if (it.k === 's5' && !(typeof v === 'number')) return k; if (it.k === 'pick' && (typeof v !== 'number' || (v === it.other && !String(xo[k] || '').trim()))) return k; } return -1; }
  async function send() {
    if (busy) return;
    if (!ack) { nope++; err = ackMsg; ackEl?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    const e = check12(a);
    if (e) { err = e; const g = firstGap12(a); shakeQ = g; box?.querySelector(`[data-q="${g}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => (shakeQ = 0), 500); return; }
    if (xItems) { if (!ackX) { nopeX++; err = ackXMsg; ackXEl?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; } const g = xGap(); if (g >= 0) { err = `${XN + g}번을 골라 주세요.`; shakeQ = XN + g; box?.querySelector(`[data-q="${XN + g}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => (shakeQ = 0), 500); return; } }
    busy = true; err = '';
    try {
      if (xItems) await submitMerged(S as never, cls, num, xItems, [...xv], { ...xo }, S.now()); // 26 ~ 30 먼저(실패하면 다시 누름 · 낸 뒤면 건너뜀)
      const r = await submit12(S, cls, num, a, excluded, S.now());
      onpaid(r.gem, r.xp);
      sfx('correct', 0.8);
      onclose();
    } catch (x) { err = (x as { user?: boolean; message?: string }).user ? String((x as Error).message) : '보내지 못했어요. 다시 눌러 주세요.'; busy = false; }
  }
</script>

<Sheet {onclose} tall mainText={busy ? '보내는 중…' : '📝 보내기'} mainDisabled={busy} onmain={send} why={err}>
  {#snippet title()}📝 12월 마무리 설문{/snippet}
  <div class="sv" bind:this={box} data-k="survey12">
    <p class="anon">🔒 {INTRO12}</p>
    <SurveyAck items={ACK12} {nope} bind:done={ack} bind:el={ackEl} />
    <div class="qs" class:lock={!ack} onclickcapture={locked} role="group" aria-label="문항">
    <p class="legend">1 전혀 아니다 · 2 아니다 · 3 보통 · 4 그렇다 · 5 매우 그렇다</p>
    {#each Q12S as q, i (q.n)}
      {#if i === 0 || Q12S[i - 1]!.sec !== q.sec}<p class="h">{SECS[q.sec]}</p>{/if}
      <div class="q" class:shake={shakeQ === q.n} data-q={q.n}>
        <p><b>{q.n}.</b> {q.t}</p>
        {#if q.kind === 'scale' || q.kind === 'scale0'}
          <div class="scale" role="radiogroup" aria-label="{q.n}번">{#each SCALE as s, v (v)}<button type="button" class:on={a.v[q.n] === v + 1} aria-pressed={a.v[q.n] === v + 1} title={s} data-sv="{q.n}-{v + 1}" onclick={() => setV(q.n, v + 1)}>{v + 1}</button>{/each}</div>
          {#if q.kind === 'scale0'}<button type="button" class="none" class:on={a.v[q.n] === 0} aria-pressed={a.v[q.n] === 0} data-sv="{q.n}-0" onclick={() => setV(q.n, 0)}>{a.v[q.n] === 0 ? '✓ ' : ''}{NONE}</button>{/if}
        {:else if q.kind === 'multi'}
          <div class="chips multi" role="group" aria-label="{q.n}번 (모두 고르기)">{#each q.opts ?? [] as t, k (k)}<button type="button" class:on={a.m.includes(k)} aria-pressed={a.m.includes(k)} data-mk="{q.n}-{k}" onclick={() => { a.m = toggleMulti(a.m, k); if (err) err = ''; }}>{a.m.includes(k) ? '✓ ' : ''}{t}</button>{/each}</div>
        {:else if q.kind === 'pick'}
          <div class="chips">{#each q.opts ?? [] as t, k (k)}<button type="button" class:on={a.v[q.n] === k} aria-pressed={a.v[q.n] === k} data-pk="{q.n}-{k}" onclick={() => setV(q.n, k)}>{a.v[q.n] === k ? '✓ ' : ''}{t}</button>{/each}</div>
        {:else if q.n === 23}
          <textarea maxlength={MAXT} rows="2" bind:value={a.say} data-k="sv12-say"></textarea>
        {:else}
          <textarea maxlength={MAXT} rows="2" bind:value={a.want} data-k="sv12-want"></textarea>
        {/if}
      </div>
    {/each}
    {#if xItems}
      <p class="h">F. 한 학기 돌아보기</p>
      <SurveyAck items={ACKX} nope={nopeX} bind:done={ackX} bind:el={ackXEl} />
      <div class="qs" class:lock={!ackX} onclickcapture={lockedX} role="group" aria-label="한 학기 돌아보기" data-k="sv12-x">
      {#each xItems as it, k (k)}
        <div class="q" class:shake={shakeQ === XN + k} data-q={XN + k}>
          <p><b>{XN + k}.</b> {it.q}{#if it.k === 'text'} <small>(안 써도 돼요)</small>{/if}</p>
          {#if it.k === 's5'}
            <div class="scale" role="radiogroup" aria-label="{XN + k}번">{#each SCALE5 as s, v (v)}<button type="button" class:on={xv[k] === v + 1} aria-pressed={xv[k] === v + 1} title={s} data-xv="{XN + k}-{v + 1}" onclick={() => { xv[k] = v + 1; if (err) err = ''; }}>{v + 1}</button>{/each}</div>
          {:else if it.k === 'pick'}
            <div class="chips">{#each it.opts as t, o (o)}<button type="button" class:on={xv[k] === o} aria-pressed={xv[k] === o} data-xp="{XN + k}-{o}" onclick={() => { xv[k] = o; if (err) err = ''; }}>{xv[k] === o ? '✓ ' : ''}{t}</button>{/each}</div>
            {#if it.other >= 0 && xv[k] === it.other}<input type="text" maxlength={MAXF} placeholder="짧게 써 주세요" bind:value={xo[k]} />{/if}
          {:else}
            <textarea maxlength={MAXF} rows="2" value={String(xv[k] ?? '')} oninput={(ev) => (xv[k] = (ev.currentTarget as HTMLTextAreaElement).value)} data-k="sv12-x-{XN + k}"></textarea>
          {/if}
        </div>
      {/each}
      </div>
    {/if}
    </div>
    <p class="rw">보내면 +5 EXP · 💎 +10 (한 번)</p>
  </div>
</Sheet>

<style>
  .sv { display: flex; flex-direction: column; gap: var(--s3); padding-bottom: var(--s4); }
  .sv p { margin: 0; font-size: 15px; line-height: 1.5; }
  .anon { padding: var(--s3); border-radius: var(--r); background: var(--surface-2); color: var(--text); font-weight: 600; }
  .legend { color: var(--text-3); font-size: 14px !important; }
  .h { font-weight: 700; margin-top: var(--s2) !important; }
  .q { display: flex; flex-direction: column; gap: var(--s2); padding: var(--s3); border-radius: var(--r); background: var(--surface-2); }
  .q.shake { animation: nope 0.3s; box-shadow: inset 0 0 0 2px var(--bad); }
  .scale { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
  .scale button, .none, .chips button { min-height: var(--tap); border-radius: var(--r-sm); border: 1px solid var(--line); background: var(--surface); color: var(--text); font: 700 16px var(--font); box-shadow: 0 3px 0 var(--press-sh); }
  .none { font-size: 15px; color: var(--text-2); }
  .chips { display: flex; flex-direction: column; gap: 6px; }
  .chips button { text-align: left; padding: 0 var(--s3); font-size: 15px; }
  .chips.multi { flex-direction: row; flex-wrap: wrap; } .chips.multi button { flex: 0 0 auto; }
  .scale button.on, .chips button.on, .none.on { background: var(--accent); color: var(--on-accent); border-color: var(--accent); box-shadow: none; transform: translateY(2px); }
  textarea { width: 100%; box-sizing: border-box; border-radius: var(--r-sm); border: 1px solid var(--line); background: var(--surface); color: var(--text); font: 500 16px var(--font); padding: var(--s2); }
  .rw { color: var(--text-2); text-align: center; }
  .qs { display: flex; flex-direction: column; gap: var(--s3); transition: opacity var(--t); }
  .qs.lock { opacity: 0.4; }
  @keyframes nope { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
</style>
