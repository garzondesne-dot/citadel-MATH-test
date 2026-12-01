<script lang="ts">
  import Sheet from '../battle/Sheet.svelte';
  import type { Store } from '../../model/types';
  import { blankF, checkF, MAXF, SCALE5, submitF, type FinalDoc } from '../../school/finalSurvey';
  import { sfx } from '../sound.svelte';
  // 📝 마지막 설문 창 (📜 11/30 · 📜 12/1 내 캠프 특별 배너에서 · 아래 시트 · 12월 설문 창과 같은 부품 · 같은 5점 눈금)
  //   📝 보내기 = 빈칸이면 그 문항으로 · 「나중에」 = 닫기(캠프 배너 · 📝 단추에서 다시) · 보상 없음 · 이름 없이
  const { S, cls, num, doc, ondone, onlater }: { S: Store; cls: string; num: number; doc: FinalDoc; ondone: () => void; onlater: () => void } = $props();
  const a = $state(blankF(doc));
  let err = $state(''), busy = $state(false), shakeQ = $state(-1);
  let box = $state<HTMLElement | null>(null);
  const setV = (i: number, v: number) => { a.v[i] = v; if (err) err = ''; };
  async function send() {
    if (busy) return;
    const c = checkF(doc, a);
    if (c.err) { err = c.err; shakeQ = c.at; box?.querySelector(`[data-q="${c.at}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => (shakeQ = -1), 500); return; }
    busy = true; err = '';
    try { await submitF(S, cls, num, doc, a, S.now()); sfx('correct', 0.8); ondone(); }
    catch (x) { err = (x as { user?: boolean; message?: string }).user ? String((x as Error).message) : '보내지 못했어요. 다시 눌러 주세요.'; busy = false; }
  }
</script>

<Sheet onclose={onlater} tall mainText={busy ? '보내는 중…' : '📝 보내기'} mainDisabled={busy} onmain={send} why={err}>
  {#snippet title()}📝 마지막 설문{/snippet}
  <div class="sv" bind:this={box} data-k="final-survey">
    <p class="anon">🔒 {doc.intro}</p>
    <p class="legend">1 전혀 아니다 · 2 아니다 · 3 보통 · 4 그렇다 · 5 매우 그렇다</p>
    {#each doc.items as it, i (i)}
      <div class="q" class:shake={shakeQ === i} data-q={i}>
        <p><b>{i + 1}.</b> {it.q}{#if it.k === 'text'} <small>(안 써도 돼요)</small>{/if}</p>
        {#if it.k === 's5'}
          <div class="scale" role="radiogroup" aria-label="{i + 1}번">{#each SCALE5 as s, v (v)}<button type="button" class:on={a.v[i] === v + 1} aria-pressed={a.v[i] === v + 1} title={s} data-fv="{i}-{v + 1}" onclick={() => setV(i, v + 1)}>{v + 1}</button>{/each}</div>
        {:else if it.k === 'pick'}
          <div class="chips">{#each it.opts as t, k (k)}<button type="button" class:on={a.v[i] === k} aria-pressed={a.v[i] === k} data-fp="{i}-{k}" onclick={() => setV(i, k)}>{a.v[i] === k ? '✓ ' : ''}{t}</button>{/each}</div>
          {#if it.other >= 0 && a.v[i] === it.other}<input type="text" maxlength={MAXF} placeholder="짧게 써 주세요" bind:value={a.o[i]} data-k="final-other-{i}" />{/if}
        {:else}
          <textarea maxlength={MAXF} rows="2" value={String(a.v[i] ?? '')} oninput={(e) => (a.v[i] = (e.currentTarget as HTMLTextAreaElement).value)} data-k="final-text-{i}"></textarea>
        {/if}
      </div>
    {/each}
    <button type="button" class="later" data-k="final-later" onclick={onlater}>나중에 할게요 · 캠프 🌀 차원문에서 다시</button>
  </div>
</Sheet>

<style>
  .sv { display: flex; flex-direction: column; gap: var(--s3); padding-bottom: var(--s4); }
  .sv p { margin: 0; font-size: 15px; line-height: 1.5; }
  .anon { padding: var(--s3); border-radius: var(--r); background: var(--surface-2); color: var(--text); font-weight: 600; }
  .legend { color: var(--text-3); font-size: 14px !important; }
  .q { display: flex; flex-direction: column; gap: var(--s2); padding: var(--s3); border-radius: var(--r); background: var(--surface-2); }
  .q small { color: var(--text-3); font-size: 14px; }
  .q.shake { animation: shake 0.4s; } @keyframes shake { 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
  .scale { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
  .scale button, .chips button { min-height: 48px; border-radius: var(--r-sm); border: 1px solid var(--line); background: var(--surface); color: var(--text); font: 700 16px var(--font); }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; } .chips button { padding: 0 12px; font-size: 15px; }
  .scale button.on, .chips button.on { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
  textarea, input { width: 100%; box-sizing: border-box; padding: 10px; border-radius: var(--r-sm); border: 1px solid var(--line); background: var(--surface); color: var(--text); font: 500 16px var(--font); }
  .later { min-height: 48px; border: 0; background: none; color: var(--text-2); font: 700 15px var(--font); text-decoration: underline; }
</style>
