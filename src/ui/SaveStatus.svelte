<script lang="ts">
  // 💾 저장 상태 한 줄 (🐞 12/21 ⑤ · 학생 결과 · 제출 화면) — 흐름을 막지 않는 작은 글 · 창 없음
  //   ✔ 저장됨 = 폰 보관함이 비었음 (🧪 테스트 · 이 기기 모드 = 보관함 없음 = 늘 ✔)
  //   ⏳ 보내는 중 (n) = 보관함 n줄 · 연결됨 / ⚠ 아직 안 보냄 = 끊김 (연결되면 저절로) · 못 보낸 줄(규칙이 막음) = 선생님께
  import { onDestroy, untrack } from 'svelte';
  import type { Store } from '../model/types';
  type OB = { count(): number; failCount?(): number; on(fn: () => void): () => void };
  type NS = { onNet?(fn: (s: { connected: boolean }) => void): () => void };
  const { S }: { S: Store } = $props();
  const ob = untrack(() => (S as Store & { outbox?: OB }).outbox);
  let n = $state(ob?.count() ?? 0), nf = $state(ob?.failCount?.() ?? 0), online = $state(typeof navigator === 'undefined' || navigator.onLine !== false);
  const offs: (() => void)[] = [];
  if (ob) offs.push(ob.on(() => { n = ob.count(); nf = ob.failCount?.() ?? 0; }));
  { const on = untrack(() => (S as Store & NS).onNet); if (on) offs.push(on((s) => (online = s.connected))); }
  onDestroy(() => offs.forEach((f) => f()));
  const st = $derived(nf > 0 ? 'fail' : !n ? 'ok' : online ? 'send' : 'off');
</script>

<p class="sv {st}" role="status" aria-live="polite" data-k="save-status" data-st={st}>
  {#if st === 'ok'}✔ 저장됨{:else if st === 'send'}⏳ 보내는 중 ({n}){:else if st === 'off'}⚠ 아직 안 보냄 · 인터넷 연결되면 자동으로 보내요{:else}⚠ 아직 안 보냄 {nf} · 선생님께 알려 주세요{/if}
</p>

<style>
  .sv { margin: var(--s2) 0 0; padding: 0 var(--s1); font: 500 var(--fs-small) var(--font); color: var(--text-3); text-align: center; }
  .sv.ok { color: var(--text-3); }
  .sv.send { color: var(--text-2); }
  .sv.off, .sv.fail { color: var(--accent); }
</style>
