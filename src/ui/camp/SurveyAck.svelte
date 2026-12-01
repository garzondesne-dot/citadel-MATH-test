<script lang="ts">
  import { sfx } from '../sound.svelte';
  // 📝 설문 시작 전 확인 체크 (📜 12/1 선생님 「확실히 인지했다는 점 체크하게 해 줘」) — 11/17 설문 「☐ 네, … 알았어요」 꼴 그대로 · 모두 켜야 문항이 풀림
  //   nope = 체크 전에 문항을 누르면 흔들림(부모가 올림) · done = 모두 켰나
  let { items, nope = 0, done = $bindable(false), el = $bindable(null) }: { items: readonly string[]; nope?: number; done?: boolean; el?: HTMLElement | null } = $props();
  const on = $state<boolean[]>(items.map(() => false));
  $effect(() => { done = on.every(Boolean); });
</script>

<div class="acks" bind:this={el} data-k="sv-acks">
  <p class="ah">시작 전에 꼭 읽고 체크해요</p>
  {#key nope}{#each items as t, i (i)}<label class="ack" class:on={on[i]} class:nope={nope > 0 && !on[i]} data-k="sv-ack-{i}"><input type="checkbox" bind:checked={on[i]} onchange={() => { if (on[i]) sfx('click', 0.6); }} /><span>{t}</span></label>{/each}{/key}
</div>

<style>
  .acks { display: flex; flex-direction: column; gap: var(--s2); }
  .ah { margin: 0; font-weight: 700; font-size: 15px; }
  .ack { display: flex; gap: var(--s3); align-items: flex-start; min-height: var(--tap); padding: var(--s3); border-radius: var(--r); border: 2px solid var(--accent); background: var(--surface-2); font-size: 15px; line-height: 1.45; }
  .ack.on { border-color: var(--ok); }
  .ack.nope { animation: nope 0.3s; }
  .ack input { width: 24px; height: 24px; flex: none; margin: 0; accent-color: var(--ok); }
  @keyframes nope { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
</style>
