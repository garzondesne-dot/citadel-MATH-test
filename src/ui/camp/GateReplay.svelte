<script lang="ts">
  // 🎬 마왕성 차원문 영상 다시 보기 (📜 12/1 선생님 · 머리 🔨): 학생 캠프 단추 → 화면 가득 재생 · ✕ 닫기 · 끝나면 그대로 멈춤(다시 ▶ 가능)
  import { onMount } from 'svelte';
  import { GATE_ART } from '../manifest';
  const { onclose }: { onclose: () => void } = $props();
  let box = $state<HTMLElement | null>(null), vid = $state<HTMLVideoElement | null>(null);
  onMount(() => { try { void box?.requestFullscreen?.().catch(() => {}); } catch { /* 폰마다 다름 · 막히면 화면 덮개만 */ } vid?.play().catch(() => {}); });
  function close() { try { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); } catch { /* 무시 */ } vid?.pause(); onclose(); }
</script>

<div class="gr" bind:this={box} data-k="gate-replay-view" role="dialog" aria-label="차원문 영상">
  <!-- svelte-ignore a11y_media_has_caption --><video bind:this={vid} src={GATE_ART.video} controls playsinline preload="auto" data-k="gate-replay-video"></video>
  <button type="button" class="x" aria-label="닫기" data-k="gate-replay-close" onclick={close}>✕</button>
</div>

<style>
  .gr { position: fixed; inset: 0; z-index: 90; background: #000; display: grid; place-items: center; }
  video { width: 100%; max-height: 100%; background: #000; }
  .x { position: absolute; top: calc(8px + env(safe-area-inset-top, 0px)); right: 8px; width: 48px; height: 48px; border-radius: 24px; border: 1px solid rgba(255, 255, 255, 0.4); background: rgba(0, 0, 0, 0.55); color: #fff; font: 800 20px var(--font); }
</style>
