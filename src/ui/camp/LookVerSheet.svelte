<script lang="ts">
  import Sheet from '../battle/Sheet.svelte';
  import HeroSprite from './HeroSprite.svelte';
  import { heroOf, TEACHER_HEROES } from '../../model/hero';
  import { LOOK_VERS, NOW, panOf, verHeroes, verLookId } from '../../model/looks';
  import type { Me } from '../../store/me.svelte';
  // 📜 모습 판 고르기 (⚙ 설정 → 🗂 모습 판 · CLAUDE.md 「옛 판 보존과 선택」 2026-12-16): 용사마다 「지금(기본)」 · 옛 판 중 하나
  //   겉모습만 (수치 · 판정 · 보상 · 각성 · +10 오라 같음) · 저장 = me.pan → 서버 accounts/…/pan + 이 기기 (store/me.svelte.ts)
  //   목록 = 옛 판 그림이 있는 용사만 · 지금 출전 용사 맨 위 · 학생 = 선생님 전용 용사(현자 · 수학자) 뺌
  const { me, teacher = false, onsave, onclose }: { me: Me; teacher?: boolean; onsave: () => void; onclose: () => void } = $props();
  const OLD = LOOK_VERS.filter((v) => v.off > 0);
  const tOnly = new Set(TEACHER_HEROES.map((h) => h.id));
  const heroes = $derived.by(() => {
    const ids = [...new Set(OLD.flatMap((v) => verHeroes(v.id)))].filter((h) => teacher || !tOnly.has(h));
    const cur = Number(me.hero) || 0;
    return ids.includes(cur) ? [cur, ...ids.filter((h) => h !== cur)] : ids;
  });
  function pick(h: number, v: string) {
    const p = { ...(me.pan || {}) };
    if (v === NOW) delete p[String(h)]; else p[String(h)] = v;
    me.pan = p; onsave();
  }
</script>

<Sheet {onclose} mainText="다 했어요" tall>
  {#snippet title()}🗂 모습 판{/snippet}
  <p class="lead">겉모습만 바뀌어요 · 능력치 · 보상 · 각성은 그대로예요</p>
  {#each OLD as v (v.id)}<p class="ver" data-k="look-ver-{v.id}"><b>{v.name}</b> · {v.made.replace(/-/g, '.')} · {v.why}</p>{/each}
  <ul class="list">
    {#each heroes as h (h)}
      {@const now = panOf(me.pan, h)}
      <li class="row" data-k="look-row" data-hero={h} class:cur={h === (Number(me.hero) || 0)}>
        <span class="pic"><HeroSprite id={verLookId(h, now)} play /></span>
        <span class="nm"><b>{heroOf(h).name}</b><small>{h === (Number(me.hero) || 0) ? '출전 중 · ' : ''}{heroOf(h).job}</small></span>
        <span class="seg" role="radiogroup" aria-label="{heroOf(h).name} 모습 판">
          <button type="button" role="radio" aria-checked={now === NOW} class:on={now === NOW} data-k="look-now" onclick={() => pick(h, NOW)}>지금</button>
          {#each OLD.filter((v) => !!v.sheets[h]) as v (v.id)}<button type="button" role="radio" aria-checked={now === v.id} class:on={now === v.id} data-k="look-{v.id}" onclick={() => pick(h, v.id)}>{v.name.replace(/ 판$/, '')}</button>{/each}
        </span>
      </li>
    {/each}
  </ul>
</Sheet>

<style>
  .lead { margin: 0; font-size: 15px; color: var(--text-2); }
  .ver { margin: 0; font-size: 13px; color: var(--text-3); line-height: 1.5; }
  .ver b { color: var(--text-2); }
  .list { list-style: none; margin: 0 0 var(--s3); padding: 0; display: flex; flex-direction: column; gap: var(--s2); }
  .row { display: flex; align-items: center; gap: var(--s2); min-height: 72px; padding: var(--s1) var(--s2); border-radius: var(--r); background: var(--surface-2); }
  .row.cur { outline: 1px solid var(--line); }
  .pic { width: 80px; height: 64px; flex: none; display: grid; place-items: end center; overflow: visible; }
  .nm { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .nm b { font-size: 15px; } .nm small { font-size: 13px; color: var(--text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .seg { display: flex; flex: none; border-radius: var(--r-sm); border: 1px solid var(--line); overflow: hidden; }
  .seg button { min-height: var(--tap); min-width: 56px; padding: 0 var(--s2); border: 0; background: none; color: var(--text-2); font: 700 14px var(--font); }
  .seg button + button { border-left: 1px solid var(--line); }
  .seg button.on { background: var(--surface); color: var(--text); box-shadow: inset 0 -3px 0 var(--accent); }
</style>
