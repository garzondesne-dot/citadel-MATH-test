<script lang="ts">
  import { untrack } from 'svelte';
  import type { Store } from '../../model/types';
  import { CLASSES } from '../../school/school';
  import { FINAL_PATH, finalOf, parseFinal, type FinalDoc } from '../../school/finalSurvey';
  import { ck } from '../../school/survey';
  // 📝 마지막 설문 문항 올리기 (📜 11/30 · 교사만) — 드라이브 문항 글을 통째로 붙여 넣기 → 미리 보기 → 💾 저장 = 서버 prep/survey/final
  //   ⚠ 블라인드: 문항 글은 저장소(코드)에 없고 서버에만 · 응답 수 = 반별(누가 냈는지 없음)
  const { S }: { S: Store } = $props();
  let text = $state(''), msg = $state(''), ver = $state(0);
  const cur = $derived.by(() => { void ver; return finalOf(S); });
  const p = $derived(text.trim() ? parseFinal(text, 0) : null);
  const counts = $derived.by(() => { void ver; return CLASSES.map((c) => ({ c, n: Object.keys(S.get<Record<string, unknown>>(`surveyFDone/${ck(c)}`) || {}).length })); });
  function save() { const r = parseFinal(text, S.now()); if (!r.doc) { msg = r.err; return; } S.set(FINAL_PATH, r.doc as FinalDoc); msg = `💾 저장했어요 · ${r.doc.items.length}문항`; text = ''; ver++; }
  function clear() { if (!confirm('올린 마지막 설문 문항을 지울까요? (학생 폰에 설문이 안 떠요 · 낸 답은 그대로)')) return; S.set(FINAL_PATH, null); msg = '지웠어요'; ver++; }
  untrack(() => { void S; });
</script>

<div class="fs" data-k="final-set">
  <p class="g">지금 서버: {#if cur}<b data-k="final-cur">{cur.items.length}문항</b> · 5점 {cur.items.filter((x) => x.k === 's5').length} · 고르기 {cur.items.filter((x) => x.k === 'pick').length} · 자유 {cur.items.filter((x) => x.k === 'text').length}{:else}<b>아직 없음</b> (학생 폰에 안 떠요){/if}</p>
  <p class="h">드라이브 「마지막 설문」 파일 글을 통째로 붙여 넣어요 · 「안내:」 줄 + 「| 번호 | 꼴 | 문항 |」 표를 읽어요</p>
  <textarea rows="7" bind:value={text} placeholder="여기에 붙여 넣기" data-k="final-paste"></textarea>
  {#if p}
    {#if p.err}<p class="bad" data-k="final-err">⚠ {p.err}</p>
    {:else if p.doc}
      <div class="pv" data-k="final-preview"><p class="intro">🔒 {p.doc.intro}</p>{#each p.doc.items as it, i (i)}<p><b>{i + 1}.</b> <span class="k">{it.k === 's5' ? '5점' : it.k === 'pick' ? '고르기' : '자유'}</span> {it.q}{#if it.k === 'pick'}<br /><small>{it.opts.map((o, k) => (k === it.other ? `${o}(쓰기)` : o)).join(' / ')}</small>{/if}</p>{/each}</div>
    {/if}
  {/if}
  <div class="row"><button type="button" class="go" data-k="final-save" disabled={!p?.doc} onclick={save}>💾 저장 ({p?.doc?.items.length ?? 0}문항)</button>{#if cur}<button type="button" class="x" onclick={clear}>지우기</button>{/if}</div>
  {#if msg}<p class="msg" data-k="final-msg">{msg}</p>{/if}
  <p class="g">응답 (반별 · 이름 없음): {#each counts as x (x.c)}<span class="c">{x.c} {x.n}</span>{/each}</p>
</div>

<style>
  .fs { display: grid; gap: 10px; padding-bottom: 16px; }
  .fs p { margin: 0; font-size: 15px; line-height: 1.5; } .g { color: var(--text-2); } .h { font-weight: 700; }
  textarea { width: 100%; box-sizing: border-box; padding: 10px; border-radius: var(--r-sm); border: 1px solid var(--line); background: var(--surface-2); color: var(--text); font: 500 14px var(--font); }
  .pv { display: grid; gap: 6px; padding: 10px; border-radius: var(--r); background: var(--surface-2); max-height: 40vh; overflow: auto; }
  .pv small { color: var(--text-2); } .k { font-size: 13px; color: var(--accent); font-weight: 800; } .intro { font-weight: 600; }
  .row { display: flex; gap: 8px; } .go { flex: 1; min-height: 48px; border-radius: 12px; border: 0; background: var(--accent); color: var(--on-accent); font: 900 16px var(--font); box-shadow: 0 3px 0 var(--press-sh); } .go:disabled { opacity: 0.4; box-shadow: none; }
  .x { min-height: 48px; padding: 0 14px; border-radius: 12px; border: 1px solid var(--line); background: none; color: var(--text); font: 700 15px var(--font); }
  .bad { color: var(--bad); font-weight: 700; } .msg { color: var(--ok); font-weight: 700; } .c { margin-right: 8px; white-space: nowrap; }
</style>
