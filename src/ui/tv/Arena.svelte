<script lang="ts">
  import NameTag from '../cos/NameTag.svelte';
  import { cosClean, fxHueOf } from '../../model/cosmetics';
  import MonCrack from '../fx/MonCrack.svelte';
  import { crackLevel, crackShake, crackStep } from '../fx/hitfx';
  import { explorers } from '../../school/explore';
  import { keysOf, keyUses } from '../../school/keys';
  import { serverNow } from '../clock.svelte';
  import { NEW_SKILLS } from '../fx/twin';
  import { isV4, OLD_CUT } from '../fx/fx'; // 📜 11/17 #37 베기 Ⅲ · Ⅳ = 옛 대각선 띠
  import { feat } from '../../school/features.svelte';
  import { onDestroy, onMount, untrack } from 'svelte';
  import type { LessonPack, Room, Step } from '../../model/types';
  import { arenaBox, partyLayout } from './arena/layout';
  import { hitsOf, snapOf, xpOf, type Snap } from './arena/events';
  import type { Arena, ArenaState, Hero } from './arena/pixi';
  import Sprite from '../Sprite.svelte';
  import HeroSprite from '../camp/HeroSprite.svelte';
  import { atkClock, atkTrack, bossHp, bossNote, monsterHp, isChain, offKind, offIcon } from '../../raid/raid';
  import { tvHint } from '../../school/hintGive';
  import { gaugeView } from '../battle/gauge';
  import { attackMs, attackOf, attackStrong } from '../../raid/attacks';
  import { atkSfx, sfx, tvHurt } from '../sound.svelte';
  import { attack, canUlt, preload as atkPreload, preloadFaces, setForce, type Pose } from '../fx/attack';
  import { deco } from '../fx/aura';
  import { ladder } from '../../model/hero';
  import { bossState, plainRecord, holyArmed, stone, BOSS_ID, pracHitsAll, chainDown } from '../../raid/raid';
  import { cutin, ultFor } from '../fx/attack';
  import { place } from '../fx/fx';
  import { guard } from '../fx/aura';
  import { HERO, heroBreath, heroHead, heroUrl, idle8HdOf, monBody, type HPose } from '../manifest';
  import { rowAnim } from '../fx/heroRow';
  import { monVis, spriteOf, MHIT, mhitOf, type MhitKind } from '../manifest';
  import MonHit from '../battle/MonHit.svelte';
  // ⚔ TV 전투 장면 (#157): PixiJS 캔버스(TV 들어갈 때만 불러옴) · WebGL 이 안 되면(또는 ?dom) 같은 배치의 DOM 장면
  //   공격 사건 = 학생마다 공격 횟수 · 데미지 비교(정식 hall.js attacks) → 0.35초 간격으로 차례로 · 쓰러지면 「몬스터 격파!」 + 머리 위 +EXP
  const { L, R, step, now, ids, nameOf, submitted, lost, split, shadow, tstrike = null, quiet = false }:
    { L: LessonPack; R: Room; step: Step | null; now: number; ids: string[]; nameOf: (u: string) => string; submitted: (u: string) => boolean; lost: Set<string>; split: boolean; shadow: boolean; /** 🧑‍🏫 선생님 일격 (시연 다 맞힘) */ tstrike?: { ult: boolean; at: number; hero: number; fx: string; key?: string } | null; /** 🔇 TV 소리 끔 (📜 #43 맞음 · 몬스터 공격 소리) */ quiet?: boolean } = $props();
  let host: HTMLDivElement;
  let A = $state<Arena | null>(null), mode = $state<'wait' | 'pixi' | 'dom'>('wait');
  let W = $state(0), H = $state(0);
  // 수업이 끝나는 순간 step 이 먼저 비워질 수 있음(장면이 사라지기 직전) → 빈 단계 = 아무것도 그리지 않음
  const boss = $derived(step?.kind === 'boss');
  const hp = $derived.by(() => { void now; const x = boss ? (L.boss ? bossHpOf() : null) : monHpOf(); return x; });
  // 🪨 #54 손맛 (게시판 던전 공용 조각): 체력 75 · 50 · 25% 를 넘으면 쿵 · 금 (Pixi = 흔들 + 번쩍 · DOM = 몸 금 + 흔들) · 새 몬스터 = 처음부터
  let crackLv = $state(0), monDom: HTMLElement | null = $state(null);
  $effect(() => { const h = hp; untrack(() => { if (!h || !h.max) { crackLv = 0; return; } const cur = crackLevel(h.left, h.max); if (cur < crackLv) { crackLv = cur; return; } const lv = crackStep(crackLv, h.left, h.max); if (lv != null) { crackLv = lv; if (A) A.crack(); else crackShake(monDom, 16); sfx('dummy-hit', 0.5); } }); });
  function bossHpOf() { const b = bossHp(L, R, now); return { left: b.left, max: b.max, down: b.won }; }
  function monHpOf() { if (!step || step.kind !== 'monster' || !L.monsters[step.id]) return null; const h = monsterHp(L, R, step.id, now); return { left: h.left, max: h.max, down: h.left <= 0 }; }
  const sprite = $derived(boss ? (L.boss?.sprite ?? '') : (L.monsters[step?.id ?? '']?.sprite ?? ''));
  // 📺 시안 (2026-11-14): 머리 위 = 몬스터 이름(그림 시트 이름 · 폰 장면 띠와 같음) — 「문제 1」 아님 · 이름이 없으면 단계 이름
  const monName = $derived.by(() => { try { const sp = spriteOf(sprite); return sp.sheet.names[sp.row] || ''; } catch { return ''; } });
  const hpLabel = $derived(`${boss ? '👑 ' : step?.kind === 'monster' && isChain(L, R, step.id) ? '👑 대장 · ' : ''}${monName || (boss ? L.boss?.title.split(' · ').pop() ?? '보스' : step?.title.split(' · ').pop() ?? '')}${boss && R && bossNote(L, R) ? ` · ${bossNote(L, R)}` : ''}`); // 👑 #27
  const heroes = $derived<Hero[]>(ids.map((u) => ({ u, hero: R.players?.[u]?.hero ?? 0, name: nameOf(u), ok: submitted(u), off: lost.has(u), offK: offKind(R, u) })));
  const st = $derived<ArenaState>({ boss, split, sprite, hp: hp ? { left: hp.left, max: hp.max } : null, hpLabel, down: !!hp?.down, shadow, heroes, ex: explorers(R) }); // 🔥 #67 탐사대

  onMount(() => {
    const ro = new ResizeObserver(() => { W = host.clientWidth; H = host.clientHeight; }); ro.observe(host); W = host.clientWidth; H = host.clientHeight;
    const forceDom = new URLSearchParams(location.search).has('dom');
    if (forceDom) mode = 'dom';
    else void import('./arena/pixi').then(async (m) => {
      const font = getComputedStyle(host).fontFamily || 'sans-serif';
      const a = await m.createArena(host, font);
      if (!host.isConnected) { a?.destroy(); return; }
      if (a) { A = a; mode = 'pixi'; } else mode = 'dom';
    }).catch((e) => { console.warn('PixiJS 불러오기 실패 → DOM', e); mode = 'dom'; });
    return () => ro.disconnect();
  });
  onDestroy(() => { A?.destroy(); A = null; clearTimeout(qT); });
  $effect(() => { void W; void H; if (A && step) A.update(st); });

  // 🧊 몬스터 공격 = 폰과 같은 시계(atkClock) · 얼음이면 용사단 모두 얼음 덩어리 → 3초(분노 4초) 뒤 녹음 (TV 는 학생 톡을 모름 = 시간으로만)
  const amemo = {}; let iceDom = $state(0);
  let mhitTv = $state<{ k: number; kind: MhitKind } | null>(null), mhN = 0, mhT: ReturnType<typeof setTimeout> | undefined;
  $effect(() => {
    const c = atkClock(L, R, now); if (!c || c.paused || !step || !feat('mon-attack')) return;
    if (!atkTrack(amemo, c, `${c.kind}|${c.mid}`).strike) return;
    untrack(() => { if (split) return; /* 🎮 시연 중 = TV 공격 연출 없음 (시계 · 게이지 · 학생 폰은 그대로) */ const hg = holyArmed(R, c.mid, now, c.per); if (hg.length) { void tvGuard(hg); return; } const d = attackOf(L, step, c.k, mhitOf), ms = attackMs(d, c.lock, attackStrong(hp)); if (!quiet) sfx(atkSfx(d), 0.5); /* 🔊 #43 몬스터 공격 = 종류 소리 · 수업 사건 소리보다 작게 */ tvPose('*', 'hit', 400); setTimeout(() => tvPose('*', 'pant', Math.max(200, ms - 400)), 400); monAct('attack', 600); mhitTv = { k: ++mhN, kind: mhitOf(sprite) }; clearTimeout(mhT); mhT = setTimeout(() => (mhitTv = null), MHIT.ms + 40); /* 👹 #26 맞는 그림 = 용사마다 */ if (d.id !== 'ice') return; if (A) A.freeze(ms); else domFreeze(ms); }); // 🎞 공격 받음 = 맞음 0.4초 → 헐떡(정식 hall.js)
  });
  (globalThis as { __tvFreeze?: (ms?: number) => void }).__tvFreeze = (ms = 3000) => { if (A) A.freeze(ms); else domFreeze(ms); }; // 화면 시험 고리
  (globalThis as { __tvMhit?: () => void }).__tvMhit = () => { mhitTv = { k: ++mhN, kind: mhitOf(sprite) }; clearTimeout(mhT); mhT = setTimeout(() => (mhitTv = null), MHIT.ms + 40); }; // 👹 #26 화면 시험 고리
  // 🎞 용사 모션 (📜 2026-11-14 머리 🔨 · 정식 hall.js pose): Pixi = A.pose · DOM 장면 = HeroSprite pose · 잠깐 모션(ms) 위에 바탕 모션(쓰러짐 · 기쁨 · 생각)
  // 🎲 몬스터 잠깐 자세 (공격 · 맞음) — Pixi = A.monPose · DOM = Sprite pose
  let domMon = $state<'' | 'attack' | 'hit'>(''), domMonT: ReturnType<typeof setTimeout> | undefined;
  function monAct(p: 'attack' | 'hit', ms: number) { if (A) { A.monPose(p, ms); return; } domMon = p; clearTimeout(domMonT); domMonT = setTimeout(() => (domMon = ''), ms); }
  (globalThis as { __tvMon?: (p: 'attack' | 'hit', ms?: number) => void }).__tvMon = (p, ms = 600) => monAct(p, ms); // 화면 시험 고리
  (globalThis as { __tvMonNow?: () => string }).__tvMonNow = () => (A ? A.monNow() : domMon || 'idle');
  (globalThis as { __tvMonSeen?: () => string[] }).__tvMonSeen = () => (A ? A.monSeen() : []);
  let domPose = $state<Record<string, HPose>>({}); const poseT: Record<string, ReturnType<typeof setTimeout>> = {};
  function tvPose(u: string, p: HPose, ms: number) {
    if (A) { A.pose(u, p, ms); return; }
    for (const x of u === '*' ? ids : [u]) { domPose = { ...domPose, [x]: p }; clearTimeout(poseT[x]); poseT[x] = setTimeout(() => { const { [x]: _, ...rest } = domPose; void _; domPose = rest; }, ms); }
  }
  const baseOf = (u: string): HPose | '' => (step && snapNow[u]?.slump ? 'fall' : hp?.down ? 'win' : shadow ? 'think' : '');
  let snapNow = $state<Record<string, Snap>>({});
  (globalThis as { __tvPoses?: () => Record<string, string> }).__tvPoses = () => (A ? A.poses() : Object.fromEntries(ids.map((u) => [u, domPose[u] || baseOf(u) || 'idle']))); // 화면 시험 고리
  (globalThis as { __tvPose?: (u: string, p: HPose, ms: number) => void }).__tvPose = (u, p, ms) => tvPose(u, p, ms);
  $effect(() => { const b = ids.map((u) => [u, baseOf(u)] as const); if (A) for (const [u, p] of b) A.pose(u, p); });
  function domFreeze(ms: number) { iceDom = 1; setTimeout(() => (iceDom = 2), ms); setTimeout(() => (iceDom = 0), ms + 650); }
  // ── 공격 사건 (단계가 바뀌면 지난 것은 다시 보이지 않음) ──
  let seen: Record<string, Snap> = {}, seenKey = '', wasDown = false, qT: ReturnType<typeof setTimeout> | undefined;
  const queue: { u: string; dmg: number; kind: 'hit' | 'miss' | 'practice'; fx?: string; ult?: boolean; perfect?: boolean }[] = [];
  let domFx = $state<{ k: number; text: string; x: number; y: number; cls: string }[]>([]), domBan = $state(''), fk = 0, lunge = $state<Record<string, boolean>>({});
  let lastHitU = ''; // ⚔ 마지막 일격 = 체력을 깎은 마지막 학생 (옛 정식 hall.js lastHit)
  /** 다음 공격까지 간격: 4개까지 350ms · 그 뒤 하나마다 −30ms · 가장 짧게 140ms */
  const gapOf = (n: number) => (n <= 4 ? 350 : Math.max(140, 350 - 30 * (n - 4)));
  /** 🐞 11/17 ⓒ 「필살기가 씹힘」: 필살기는 큐에 넣을 때 판정(그때의 기록) · 줄 맨 앞으로 · 단계가 바뀌어도 버리지 않음 */
  function enqueue(hs: typeof queue) {
    for (const h of hs) if (h.kind === 'hit' && !h.ult) { const p = R.players?.[h.u], hero = p?.hero ?? 0, fxk = h.fx || p?.fx || ladder(hero)[0]!; if (ultOf(h.u, fxk, hero)) h.ult = true; }
    const ults = hs.filter((h) => h.ult), rest = hs.filter((h) => !h.ult), at = queue.findIndex((h) => !h.ult);
    queue.splice(at < 0 ? queue.length : at, 0, ...ults); queue.push(...rest);
  }
  const dropQueue = () => { const keep = queue.filter((h) => h.ult); queue.length = 0; queue.push(...keep); };
  /** 🐞 11/26 1-3반 「공격하면 그림자 분신술」: 같은 학생 공격이 겹쳐 재생되면(간격 0.14 ~ 0.35초 < 공격 1초 남짓) 대역이 둘 · 먼저 끝난 쪽이 숨긴 용사를 다시 보이게 함 → 한 학생은 하나씩 */
  const busyU = new Set<string>();
  function play() {
    if (qT) return;
    if (!queue.length) return;
    const i = queue.findIndex((x) => !busyU.has(x.u));
    if (i < 0) { qT = setTimeout(() => { qT = undefined; play(); }, 120); return; } // 남은 것이 모두 공격 중인 학생 = 잠깐 뒤에
    const h = queue.splice(i, 1)[0]!;
    if (fxLayer && W && tvAttack(h)) { /* ⚔ 정식 attack.js (DOM 층) */ }
    else if (A) A.hit(h.u, h.dmg, h.kind);
    else { lunge = { ...lunge, [h.u]: true }; setTimeout(() => (lunge = { ...lunge, [h.u]: false }), 380); const b = arenaBox(W, H, boss, split); if (h.kind !== 'miss') domPop(h.kind === 'hit' ? `-${h.dmg}` : '연습', b.mon.cx, b.mon.top + b.mon.size * 0.4, h.kind === 'hit' ? 'dmg' : 'miss'); /* 틀림 = 글자 없음(돌진 · 튕김만) */ }
    if (h.kind === 'hit' && h.perfect && W) { const b = arenaBox(W, H, boss, split); setTimeout(() => domPop('PERFECT!', b.mon.cx, b.mon.top + b.mon.size * 0.5, 'perfect'), 250); } // 📜 2026-11-16 선생님 c3 「퍼펙트 표기 사라짐(옛)」 = 옛 정식 hall.js 「PERFECT!」
    if (h.kind === 'hit' && h.dmg > 0) lastHitU = h.u;
    if (h.kind === 'hit' && !quiet && !(fxLayer && W)) tvHurt(); // 🔊 #43 정식 층이 없을 때 맞는 소리 (정식 층은 onHit 에서)
    qT = setTimeout(() => { qT = undefined; play(); }, gapOf(queue.length)); // 🐞 11/17 ⓒ 많이 몰리면 간격을 줄여 밀리지 않게 (단계가 바뀌기 전에 다 보이게)
  }
  // ⚔ 🔨 용사 fx (정식 hall.js 606~618 · 학생 폰과 같은 attack()): Pixi = 캔버스 위 DOM 층에 그 용사 대역(같은 자리 · 같은 크기)을 두고 Pixi 용사는 잠깐 숨김
  //   몬스터 대역 = 보이는 몸통 상자(data-bb) · 맞는 순간 = Pixi 몬스터 깜빡 · 숫자 / DOM 장면 = 그 용사 칸(.art) 그대로 · ⚡ 필살기 = 첫 시도 퍼펙트 + 내 속성 Ⅲ↑(정식 hall.js 78)
  let fxLayer = $state<HTMLDivElement | null>(null), auraLayer = $state<HTMLDivElement | null>(null), hidden = $state<Record<string, boolean>>({});
  const ulSeen = new Set<string>(); let auraSig = '';
  // ⚔ 새 스킬 fx 시제품 (TV 만 · ?newfx 또는 이 기기 설정 · 지금은 ⚔ 베기 계열만 · 선생님 채택 전엔 기본 꺼짐)
  const NEWFX0 = !(typeof location !== 'undefined' && /[?&]newfx=0\b/.test(location.search)); // 📜 2026-11-14 기본 켬 (채택한 새 것) · ?newfx=0 = 옛 띠
  const NEWFX_ALL = typeof location !== 'undefined' && /[?&]newfx(?!=0)\b/.test(location.search); // ?newfx = 시제품 모두(베기 Ⅰ · Ⅱ 포함)
  let NEWFX = $state(NEWFX0);
  const famIdOf = (k: string) => (isV4(k) ? '' : (NEWFX_ALL ? ['cut', 'moon', 'slash', 'twin'].includes(k) : false) || (NEW_SKILLS.includes(k) && !OLD_CUT.has(k)) ? 'cut' : ''); // 📥 #111 v4 띠 9개 = TV 도 폰과 같은 띠 (Pixi 그리기 안 씀) // 🗡 👎 다시 만든 스킬(SKILLS)도 새 엔진
  const tierIdx = (k: string) => Math.max(0, ['cut', 'moon', 'slash', 'twin'].indexOf(k));
  setForce(true);
  function ultOf(u: string, fxk: string, hero: number): boolean {
    if (!step || !canUlt(fxk, hero)) return false;
    const key = `${R.state.step}|${step.id}|${u}`; if (ulSeen.has(key)) return false;
    let ok = false;
    if (step.kind === 'boss') { const st2 = bossState(L, R, u); ok = st2.length > 0 && st2.every((x) => x.first); }
    else if (step.kind === 'monster' && L.monsters[step.id] && !isChain(L, R, step.id)) { const r = plainRecord(L, R, step.id, u); ok = r.perfectAt === 0 && r.tries.length === 1; }
    if (ok) ulSeen.add(key); return ok;
  }
  function tvAttack(h: { u: string; dmg: number; kind: 'hit' | 'miss' | 'practice'; fx?: string; ult?: boolean; perfect?: boolean }): boolean {
    const k = ids.indexOf(h.u), sl = slots[k], lay = fxLayer; if (!sl || !lay || !step) return false;
    const p = R.players?.[h.u], hero = p?.hero ?? 0, fxk = h.fx || p?.fx || ladder(hero)[0]!, ult = h.ult || (h.kind === 'hit' && ultOf(h.u, fxk, hero));
    atkPreload(hero, fxk); if (ult) preloadFaces();
    let heroBox: HTMLElement, monBox: HTMLElement, art: HTMLElement | null = null; const tmp: HTMLElement[] = [];
    const mb = document.createElement('div'); mb.className = 'tvm'; let bb = ''; try { const sp = spriteOf(sprite); bb = monBody(sp.sheet.src, sp.row, sp.sheet.poses.idle, sp.sheet.cell); } catch { /* 기본 몸통 */ }
    mb.style.cssText = `position:absolute;left:${box.mon.cx - box.mon.size / 2}px;top:${box.mon.top}px;width:${box.mon.size}px;height:${box.mon.size}px`; mb.dataset.bb = bb; lay.appendChild(mb); tmp.push(mb); monBox = mb;
    if (A) {
      const w = HERO.w * sl.s, hgt = HERO.h * sl.s, hb = document.createElement('div'); hb.className = 'tvh';
      hb.style.cssText = `position:absolute;left:${sl.x - w / 2}px;top:${sl.y - hgt}px;width:${w}px;height:${hgt}px`;
      art = document.createElement('i'); art.className = `art hero${sl.flip ? ' flip' : ''}`;
      art.style.cssText = `position:absolute;inset:0;background:url(${heroUrl(hero)}) 0 0/${HERO.cols * 100}% ${HERO.rows * 100}% no-repeat;image-rendering:pixelated;${sl.flip ? 'transform:scaleX(-1);' : ''}`;
      hb.appendChild(art); lay.appendChild(hb); tmp.push(hb); heroBox = hb; A.heroVisible(h.u, false);
    } else {
      const el = host.querySelector(`.hr[data-u="${CSS.escape(h.u)}"] .art`) as HTMLElement | null; if (!el) { tmp.forEach((e) => e.remove()); return false; }
      heroBox = el;
    }
    // 🎞 공격 대역 = 정식 anims 줄을 돌림(걷기 4 · 공격 4 · 기쁨 · 생각) · DOM 장면 = 그 용사 그림 칸(.hs i) 그대로
    const rowEl = art ?? (heroBox.querySelector('.hs > i:not(.i8)') as HTMLElement | null);
    const pose = (q: Pose) => rowAnim(rowEl, q);
    if (h.kind !== 'hit') setTimeout(() => { if (A) A.monHit(0, h.kind); else { const b = arenaBox(W, H, boss, split); if (h.kind === 'practice') domPop('연습', b.mon.cx, b.mon.top + b.mon.size * 0.4, 'miss'); } }, 420);
    const custom = NEWFX && A && famIdOf(fxk) ? (B: { cx: number; cy: number; w: number; h: number }, dir: number, q: { ult: boolean }) => !!A?.slash({ x: B.cx, y: B.cy, w: B.w, h: B.h, dir, tier: q.ult || fxk === 'twin' ? 3 : Math.min(2, tierIdx(fxk)), fam: 'cut', seed: (k + 1) * 97, skill: NEW_SKILLS.includes(fxk) && !q.ult ? fxk : undefined }, () => void place(lay, fxk, { body: { x0: B.cx - B.w / 2, y0: B.cy - B.h / 2, x1: B.cx + B.w / 2, y1: B.cy + B.h / 2, ...B }, dir })) : undefined;
    busyU.add(h.u);
    void attack(lay, { hue: fxHueOf(cosClean((p as { cos?: unknown } | undefined)?.cos)), who: whoOf(h.u), custom, tint: (c, ms) => A?.monTint(c, ms), suck: A ? () => A?.monSuck() : undefined, heroBox, monBox, hero, fx: fxk, miss: h.kind === 'miss', noDmg: true, rest: 'idle', hits: h.kind === 'practice' ? 1 : Math.max(1, h.dmg), ultimate: ult, pose,
      heroArt: (id) => `<i class="art hero" style="position:absolute;inset:0;background:url(${heroUrl(id)}) 0 0/${HERO.cols * 100}% ${HERO.rows * 100}% no-repeat;image-rendering:pixelated"></i>`,
      onHit: (q) => { if (h.kind !== 'hit') return; const last = !q || q.k === q.n - 1; if (last && !quiet) tvHurt(); /* 🔊 #43 맞는 순간 */ if (A) A.monHit(last ? h.dmg : 0, 'hit', { perfect: last && (h.perfect || ult), ult: last && ult }); else if (last) { const b = arenaBox(W, H, boss, split); domPop(`-${h.dmg}`, b.mon.cx, b.mon.top + b.mon.size * 0.4, 'dmg'); } } })
      .finally(() => { busyU.delete(h.u); tmp.forEach((e) => e.remove()); A?.heroVisible(h.u, true); heroBox.style.translate = ''; if (!art && rowEl) { for (const an of rowEl.getAnimations()) if (an.id === 'hrow') an.cancel(); rowEl.style.backgroundPositionX = ''; rowEl.style.backgroundPositionY = ''; } if (h.kind === 'miss') tvPose(h.u, 'hit', 500); });
    return true;
  }
  // 🧑‍🏫 선생님 일격 (📜 2026-11-14 「교사 시연은 학생이랑 달라 · 퍼펙트 뜨면 필살기 공격」 · 정식 hall.js teacherStrike): 왼쪽에서 등장 → 몬스터로 돌진 → 팍(필살기 = 컷인 + 광역)
  //   「시연 · 데미지 없음」 · 이미 쓰러진 몬스터면 「💥 소멸!」 = 번쩍 → 조각 14개 사방 → 0.9초 뒤 사라짐(그 단계 동안) · 데미지 · 기록 없음
  let seenStrike = 0; // 🐞 새로 열린 전투 장면은 열리기 전 일격을 다시 틀지 않음 (born = 아래 · 한 번 누름 = 한 번)
  const stepKey = $derived(`${R.state.step}|${step?.id ?? ''}`);
  // 🐞 2026-11-15 다시: born 은 서버 시각 · 일격 at 은 이 기기 시각 → 기기 시계가 앞서면 지난 일격이 다음 몬스터에서 또 나옴 = 이 기기 시각(bornL) + 그 일격의 단계(key)가 지금 단계일 때만
  const bornL = Date.now();
  $effect(() => { const t = tstrike, sk = stepKey; if (!t || t.at === seenStrike || t.at < bornL || (t.key && t.key !== sk)) return; seenStrike = t.at; untrack(() => void teacherStrike(t)); });
  async function teacherStrike(t: { ult: boolean; hero: number; fx: string }) {
    const lay = fxLayer; if (!lay || !step) return; const gs = globalThis as { __tstrikes?: number }; gs.__tstrikes = (gs.__tstrikes || 0) + 1;
    
    atkPreload(t.hero, t.fx); if (t.ult) preloadFaces();
    const mb = document.createElement('div'); let bb = ''; try { const sp = spriteOf(sprite); bb = monBody(sp.sheet.src, sp.row, sp.sheet.poses.idle, sp.sheet.cell); } catch { /* 기본 몸통 */ }
    mb.style.cssText = `position:absolute;left:${box.mon.cx - box.mon.size / 2}px;top:${box.mon.top}px;width:${box.mon.size}px;height:${box.mon.size}px`; mb.dataset.bb = bb; lay.appendChild(mb);
    const s0 = Math.max(1.6, (H / 1080) * 2.2), w = HERO.w * s0, hgt = HERO.h * s0, hb = document.createElement('div');
    hb.style.cssText = `position:absolute;left:${W * 0.04}px;top:${H * 0.62 - hgt}px;width:${w}px;height:${hgt}px`; hb.dataset.k = 'tstrike';
    const art = document.createElement('i'); art.className = 'art hero'; art.style.cssText = `position:absolute;inset:0;background:url(${heroUrl(t.hero)}) 0 0/${HERO.cols * 100}% ${HERO.rows * 100}% no-repeat;image-rendering:pixelated`;
    hb.appendChild(art); lay.appendChild(hb);
    const tag = (text: string, cls: string) => { const e = document.createElement('b'); e.className = `ttag ${cls}`; e.dataset.k = 'ttag'; e.textContent = text; e.style.left = `${box.mon.cx}px`; e.style.top = `${box.mon.top + box.mon.size * 0.3}px`; lay.appendChild(e); setTimeout(() => e.remove(), 1600); };
    await attack(lay, { heroBox: hb, monBox: mb, hero: t.hero, fx: t.fx, miss: false, noDmg: true, rest: 'idle', hits: 1, ultimate: t.ult, pose: (q: Pose) => rowAnim(art, q),
      heroArt: (id) => `<i class="art hero" style="position:absolute;inset:0;background:url(${heroUrl(id)}) 0 0/${HERO.cols * 100}% ${HERO.rows * 100}% no-repeat;image-rendering:pixelated"></i>`,
      onHit: (q) => {
        const last = !q || q.k === q.n - 1; if (!last) return;
        A?.monHit(0, 'hit', { perfect: true, ult: t.ult });
        tag('시연 · 데미지 없음', 'demo'); // 💥 소멸(조각 · 그 단계 숨김) = 없앰 (📜 2026-11-14 문제점 2 · 쓰러진 몬스터는 down 그대로)
      } }).catch(() => {});
    mb.remove(); hb.remove();
  }
  (globalThis as { __tvStrike?: (ult?: boolean) => void }).__tvStrike = (ult = false) => void teacherStrike({ ult, hero: 0, fx: 'flame' }); // 시험 고리
  // ⏱ 성능 재기 (머리 📎 기준 · 교실 PC 에서 직접): 주소에 ?perf → 가상 용사 30명 → 지금 띠 30명 동시 4초 · 새 것 30명 동시 4초 → 평균 · 최저 fps · 최장 프레임 ms 를 화면에
  //   크롬 DevTools 「Performance → CPU 4x slowdown」을 켜고 같은 주소를 열면 기준(30명 · 50fps 이상) 확인 · GPU 없는 시험 상자에선 잴 수 없음(쉬는 장면도 2fps)
  let perfOut = $state('');
  async function bench() {
    const g = globalThis as { __tvFake?: (n: number) => void }; g.__tvFake?.(30); await new Promise((r) => setTimeout(r, 4000));
    const FXS = ['cut', 'moon', 'slash', 'twin'], rows: string[] = [];
    for (const mode of [false, true]) {
      NEWFX = mode; await new Promise((r) => setTimeout(r, 300));
      const m = new Promise<string>((res) => { const ts: number[] = []; let last = performance.now(); const t0 = last; const f = (t: number) => { ts.push(t - last); last = t; if (t - t0 < 4000) requestAnimationFrame(f); else { const d = ts.slice(2), avg = 1000 / (d.reduce((a, x) => a + x, 0) / d.length), st = A?.slashStats(); res(`${mode ? '새 것' : '지금 띠'} 30명: 평균 ${Math.round(avg)}fps · 최저 ${Math.round(1000 / Math.max(...d))}fps · 최장 ${Math.round(Math.max(...d))}ms${mode && st ? ` · 덜어 낸 단계 ${st.level}` : ''}`); } }; requestAnimationFrame(f); });
      ids.slice(0, 30).forEach((u, k) => tvAttack({ u, dmg: 2, kind: 'hit', fx: FXS[k % 4] }));
      rows.push(await m); await new Promise((r) => setTimeout(r, 3000));
    }
    NEWFX = NEWFX0; perfOut = rows.join('\n'); console.log(perfOut);
  }
  if (typeof location !== 'undefined' && /[?&]perf\b/.test(location.search)) setTimeout(() => void bench(), 3000);
  (globalThis as { __slash?: unknown }).__slash = { stats: () => A?.slashStats(), cfg: (c: { fancy?: boolean; level?: number | null }) => A?.slashCfg(c) };
  // 화면 시험 고리: __tvAtk(번째, 'hit' | 'miss' | 'practice', 데미지) = 그 용사가 한 번 공격 (학생 화면엔 없음)
  (globalThis as { __tvAtk?: (k: number, kind?: 'hit' | 'miss' | 'practice', dmg?: number, fx?: string, ult?: boolean, now?: boolean, perfect?: boolean) => void }).__tvAtk = (k, kind = 'hit', dmg = 2, fx, ult, now, perfect) => { const u = ids[k]; if (!u) return; if (now) tvAttack({ u, dmg, kind, fx, ult, perfect }); else { enqueue([{ u, dmg, kind, fx, ult, perfect }]); play(); } };
  (globalThis as { __tvQueue?: () => unknown[] }).__tvQueue = () => queue.map((h) => ({ u: h.u, ult: !!h.ult })); // 화면 시험 고리 (🐞 11/17 ⓒ 필살기 앞줄)
  (globalThis as { __tvKill?: () => void; __tvJuice?: (on?: boolean) => boolean }).__tvKill = () => A?.armKill(); // 화면 시험 고리
  (globalThis as { __tvHeroes?: () => Hero[] }).__tvHeroes = () => heroes.map((h) => ({ ...h })); // 🧪 레이드 줄 (끊김 시험)
  (globalThis as { __tvJuice?: (on?: boolean) => boolean; __tvJuiceStats?: () => unknown }).__tvJuice = (on) => A?.juice(on) ?? false;
  (globalThis as { __tvJuiceStats?: () => unknown }).__tvJuiceStats = () => A?.juiceStats();
  // 🛡 홀리 방패 막기 (정식 hall.js 545~567): HOLY GUARD 컷인 → 막은 용사마다 날개 · 방패 (Pixi = 같은 자리 대역) · 몬스터 공격 연출 없음
  const whoOf = (u: string) => nameOf(u).replace(/^\d+\s+/, ''); // 📜 2026-11-16 컷인 = 「(학생 전체 이름)의 (기술)」 · 번호 뺌
  // 🎁 열쇠 보물상자 (📜 #59 화면문구 「🎁 ○○ · 열쇠로 보물상자!」 · 짧은 띠 · 정답 글자 없음) — 방 기록에서 셈 · 처음 그린 때 이미 연 상자는 안 띄움
  let kSeen: Set<string> | null = null, kBan = $state(''), kT: ReturnType<typeof setTimeout> | null = null;
  $effect(() => {
    if (!keysOf(L).length) return; const r0 = R, us = ids;
    untrack(() => {
      const cur = us.flatMap((u) => keyUses(L, r0, u).filter((x) => x.chest).map((x) => `${u}|${x.at}#${x.n}`));
      if (!kSeen) { kSeen = new Set(cur); return; }
      const fresh = cur.filter((k) => !kSeen!.has(k)); if (!fresh.length) return; fresh.forEach((k) => kSeen!.add(k));
      const names = [...new Set(fresh.map((k) => whoOf(k.split('|')[0]!)))];
      kBan = `🎁 ${names.slice(0, 3).join(' · ')}${names.length > 3 ? ` 외 ${names.length - 3}` : ''} · 열쇠로 보물상자!`; if (kT) clearTimeout(kT); kT = setTimeout(() => (kBan = ''), 2800);
    });
  });
  let guardBusy = false;
  async function tvGuard(us: string[]) {
    if (guardBusy) return; guardBusy = true;
    const p0 = R.players?.[us[0]!]; await cutin(p0?.hero ?? 0, p0?.fx || 'twinkle', { guard: true, who: us.length === 1 ? whoOf(us[0]!) : `${whoOf(us[0]!)} 외 ${us.length - 1}명` }); guardBusy = false;
    const lay = fxLayer; if (!lay) return;
    us.forEach((u) => {
      const k = ids.indexOf(u), sl = slots[k]; if (!sl) return;
      if (A) {
        const w = HERO.w * sl.s, hgt = HERO.h * sl.s, hb = document.createElement('div'); hb.style.cssText = `position:absolute;left:${sl.x - w / 2}px;top:${sl.y - hgt}px;width:${w}px;height:${hgt}px`;
        const art = document.createElement('i'); art.className = 'art hero'; art.style.cssText = `position:absolute;inset:0;background:url(${heroUrl(R.players?.[u]?.hero ?? 0)}) 0 0/${HERO.cols * 100}% ${HERO.rows * 100}% no-repeat;image-rendering:pixelated`;
        hb.appendChild(art); lay.appendChild(hb); A.heroVisible(u, false); const mb = document.createElement('div'); mb.style.cssText = `position:absolute;left:${box.mon.cx - box.mon.size / 2}px;top:${box.mon.top}px;width:${box.mon.size}px;height:${box.mon.size}px`; lay.appendChild(mb); setTimeout(() => mb.remove(), 2650); guard(hb, undefined, 0, mb); setTimeout(() => { hb.remove(); A?.heroVisible(u, true); }, 2650);
      } else { const el = host.querySelector(`.hr[data-u="${CSS.escape(u)}"]`) as HTMLElement | null; if (el) guard(el, undefined, 0, host.querySelector('.mon')); }
    });
  }
  // 🗿 석화 (진필살기 20초 · 홀리 방패 10초): 몬스터 회색 돌 · 남은 초 (정식 hall.js 94)
  const stoneNow = $derived(step ? stone(R, step.kind === 'boss' ? BOSS_ID : step.id) : null);
  // 🔥 연습 타격 (📜 2026-11-13 밤): 반 전체 한 판 더 · 연습 공격 맞힘 누적 · 체력은 그대로
  const pracN = $derived(step?.kind === 'monster' ? pracHitsAll(L, R, step.id) : 0);
  const stoneLeft = $derived(stoneNow ? Math.max(0, Math.ceil((stoneNow.until - now) / 1000)) : 0);
  $effect(() => { A?.stone(stoneLeft > 0); });
  // 🌟 진필살기 (📜 2026-11-13 밤 선생님 「종합실에서도 필살기 · 진필살기 · 오라 · 방패 · 눈빛 똑같이」): 새 석화(진필살기)를 본 순간 = 금빛 컷인 「眞」 + 눈빛 → 광역(본 이펙트 · 네 귀퉁이 · 충격파) → 🗿 석화 (학생 폰 trueUlt 과 같은 순서)
  let trueSeen = ''; const born = serverNow(); // ⏱ 서버 시각(방의 at 과 같은 시계)
  $effect(() => {
    const st = stoneNow; if (!st || st.holy) return; const key = `${step?.id}|${st.at}`; if (key === trueSeen) return;
    untrack(() => { trueSeen = key; if (st.at < born - 2000 || serverNow() - st.at > 8000) return; void tvTrue(st.by); });
  });
  async function tvTrue(u: string) {
    const p0 = R.players?.[u], hero = p0?.hero ?? 0, fxk = p0?.fx || ladder(hero)[3]!;
    await cutin(hero, fxk, { gold: true, who: whoOf(u) });
    const lay = fxLayer; if (!lay) return;
    const mb = document.createElement('div'); mb.style.cssText = `position:absolute;left:${box.mon.cx - box.mon.size / 2}px;top:${box.mon.top}px;width:${box.mon.size}px;height:${box.mon.size}px`; lay.appendChild(mb);
    await ultFor(lay, mb, fxk, hero, (c, ms) => A?.monTint(c, ms)); mb.remove();
  }
  // ⚡ 진필살기 충전 중 · 🌟 다음 통과자 금빛 컷인 (📜 v0.9 #26 C 되살림 · 🐞 11/26 선생님 「예전엔 서술형 스캔하면 에너지 모으는 중 · 성공하면 필살기」)
  //   players/{uid}/snap = 📸 찍는 중(그 몬스터) → 금빛 게이지(동시 3명 · +n명) · 찰칵 · 채점 끝나면 사라짐(실패 연출 없음) / players/{uid}/tcut/{몬스터} = 이미 굳은 몬스터 통과 = 금빛 컷인만(몬스터당 3명)
  const snapMid = $derived(step ? (step.kind === 'boss' ? BOSS_ID : step.id) : '');
  const charging = $derived(Object.entries(R.players || {}).filter(([, p]) => { const sn = (p as { snap?: { mid?: string; at?: number } }).snap; return !!sn && sn.mid === snapMid && now - Number(sn.at || 0) < 180000; }).map(([u, p]) => ({ u, at: Number((p as { snap?: { at?: number } }).snap?.at) || 0 })).sort((a, b) => a.at - b.at));
  let snapSeen = new Set<string>();
  $effect(() => { const keys = charging.map((c) => `${c.u}|${c.at}`); untrack(() => { if (keys.some((k) => !snapSeen.has(k)) && !quiet) sfx('energy-card', 0.7); snapSeen = new Set(keys); }); });
  const tcutSeen = new Set<string>();
  $effect(() => {
    const mid = snapMid; if (!mid) return;
    for (const [u, p] of Object.entries(R.players || {})) {
      const at = Number((p as { tcut?: Record<string, number> }).tcut?.[mid]) || 0, key = `${mid}|${u}|${at}`; if (!at || tcutSeen.has(key)) continue;
      untrack(() => { tcutSeen.add(key); if (at < born - 2000 || serverNow() - at > 8000) return; const p0 = R.players?.[u], hero = p0?.hero ?? 0; void cutin(hero, p0?.fx || ladder(hero)[3]!, { gold: true, who: whoOf(u) }); });
    }
  });
  (globalThis as { __tvTrue?: (k: number) => void }).__tvTrue = (k) => { const u = ids[k]; if (u) void tvTrue(u); };
  (globalThis as { __tvGuard?: (k: number) => void }).__tvGuard = (k) => { const u = ids[k]; if (u) void tvGuard([u]); }; // 시험 고리
  preloadFaces(); // 눈빛 얼굴 그림은 TV 가 열릴 때 미리
  // ✨ 오라 (정식 aura.js · TV = 입자 2개까지): Pixi = 캔버스 아래 층에 용사 자리마다 · DOM 장면 = HeroSprite 가 직접
  $effect(() => {
    const lay = auraLayer; if (!lay || mode !== 'pixi' || !W) return;
    const rows = heroes.map((h, k) => ({ sl: slots[k], lv: Number(R.players?.[h.u]?.enh) || 0, hero: h.hero })), sig = JSON.stringify(rows);
    if (sig === auraSig) return;
    untrack(() => {
      auraSig = sig; lay.replaceChildren();
      for (const { sl, lv, hero } of rows) { if (!sl || !lv) continue; const w = HERO.w * sl.s, hgt = HERO.h * sl.s, a = document.createElement('i'); a.className = 'art'; a.style.cssText = `position:absolute;left:${sl.x - w / 2}px;top:${sl.y - hgt}px;width:${w}px;height:${hgt}px`; lay.appendChild(a); const h8 = idle8HdOf(hero); deco(a, lv, true, heroHead(hero, true, h8), undefined, hero, heroBreath(h8)); } // 🐞 #97 TV 도 숨쉬기 띠 머리 · 같은 박자(Pixi heroF = 문서 시계)
    });
  });
  $effect(() => { if (split) untrack(() => { queue.length = 0; if (A) A.banner(null); domBan = ''; }); }); // 시연을 열면 떠 있던 띠도 내림
  /** 💚 힐 글자 (옛 정식 hall.js heal-tag 「💚 응원!」 · 🐞 11/20 TV 에 모션만 있고 글자 · 빛이 없어 안 보였음) = EXP 와 같은 머리 위 글자 */
  function healPop(u: string, text: string, n = 0) {
    if (A) { A.exp(u, text, 0x4cc38a); if (n) A.sparkle(u, n); return; }
    const k = ids.indexOf(u), sl = k >= 0 ? partyLayout(ids.length, W, H, split)[k] : null; if (!sl) return;
    domPop(text, sl.x, sl.y - 64 * sl.s, 'exp heal');
    // 💚 반짝이 (📜 2026-11-20): 몸 둘레 → 위로 · 0.8초 (DOM = CSS 애니메이션 · 그림 층 아래)
    const hh = 64 * sl.s, add = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + Math.random() * 0.6, d = hh * (0.2 + Math.random() * 0.15); return { k: ++fk, x: sl.x + Math.cos(a) * d, y: sl.y - hh * 0.45 + Math.sin(a) * d * 0.6, dx: (Math.random() - 0.5) * hh * 0.25, dy: -hh * (0.35 + Math.random() * 0.25), dl: Math.round(Math.random() * 120), s: Math.max(6, 9 * sl.s), w: i % 3 ? 0 : 1 }; });
    sparks = [...sparks, ...add]; setTimeout(() => { const ks = new Set(add.map((x) => x.k)); sparks = sparks.filter((x) => !ks.has(x.k)); }, 1000);
  }
  let sparks = $state<{ k: number; x: number; y: number; dx: number; dy: number; dl: number; s: number; w: number }[]>([]);
  function domPop(text: string, x: number, y: number, cls: string) { const k = ++fk; domFx = [...domFx, { k, text, x, y, cls }]; setTimeout(() => (domFx = domFx.filter((f) => f.k !== k)), 1300); }
  $effect(() => {
    if (!step) return;
    const st0 = step, key = `${R.state.step}|${st0.id}`, cur: Record<string, Snap> = {};
    for (const u of ids) cur[u] = snapOf(L, R, st0, u);
    const sp = split; // 🎮 시연을 닫는 순간에도 다시 돎
    untrack(() => {
      snapNow = cur;
      if (key !== seenKey) { seenKey = key; seen = cur; wasDown = !!hp?.down; dropQueue(); if (A) A.banner(null); domBan = ''; if (queue.length) play(); return; }
      // 🎮 시연 중 = TV 전투 연출 멈춤 (📜 2026-11-14 선생님 「멈춤」) — 학생 기록은 그대로 쌓이고 seen 을 붙잡아 둠 → 닫으면 그동안의 공격을 이어서 보여 줌
      if (sp) return;
      let hs = hitsOf(seen, cur);
      // 너무 많이 쌓였으면(8번 넘게) 학생마다 한 번으로 묶음 (데미지 합 · 맞힘 하나라도 있으면 맞힘)
      if (hs.length > 8) { const by = new Map<string, (typeof hs)[number]>(); for (const h of hs) { const o = by.get(h.u); if (!o) by.set(h.u, { ...h }); else { o.dmg += h.dmg; if (h.kind === 'hit') o.kind = 'hit'; o.perfect = o.perfect || h.perfect; o.ult = o.ult || h.ult; } } hs = [...by.values()]; }
      // 🎞 힐 받음 1.6초 · 힐 시전(⚡ 씀) 1.4초 · 다 맞힘 = 공격 연출 뒤 기쁨 1.4초
      for (const [u, a] of Object.entries(cur)) { const b = seen[u]; if (!b) continue; if ((a.heal ?? 0) > (b.heal ?? 0)) { tvPose(u, 'healed', 1600); healPop(u, '💚 +1', 8); } if ((a.gave ?? 0) > (b.gave ?? 0)) { tvPose(u, 'heal', 1400); healPop(u, '💚 응원', 4); } if ((a.bound ?? 0) > (b.bound ?? 0)) tvPose(u, 'attack', 900); /* ⛓ 묶기 시전 = 공격 자세 (#44 ⑦ · 전엔 💚 힐 모션) */ if (a.done && !b.done) setTimeout(() => tvPose(u, 'win', 1400), 350 * (queue.length + hs.length) + 1200); }
      seen = cur;
      if (hs.length) { enqueue(hs); play(); }
      const d = !!hp?.down;
      if (d && !wasDown) {
        A?.armKill(); // 🎆 마지막 일격 = 느리게 · 충격파 · 조각
        const pn = st0.kind === 'monster' ? pracHitsAll(L, R, st0.id) : 0, text0 = boss ? '🎉 보스 격파! 모두 함께 이겼다!' : `⚔ 몬스터 격파!${pn ? `\n🔥 연습 타격 ${pn}번` : ''}`;
        setTimeout(() => { const fin = [...hs].reverse().find((h) => h.kind === 'hit' && h.dmg > 0)?.u || lastHitU, text = fin ? `⚔ 마지막 일격 · ${whoOf(fin)}\n${text0}` : text0; if (A) A.banner(text); else domBan = text; }, 350 * (queue.length + 1)); // 📜 2026-11-16 c3 「마지막 일격 표기」
        setTimeout(() => ids.forEach((u, k) => { const x = xpOf(L, R, st0, u); if (!x) return; setTimeout(() => { if (A) A.exp(u, `+${x} EXP`); else { const sl = partyLayout(ids.length, W, H, split)[k]; if (sl) domPop(`+${x} EXP`, sl.x, sl.y - 64 * sl.s, 'exp'); } }, (k % 6) * 120); }), 350 * (queue.length + 1) + 600);
      }
      wasDown = d;
    });
  });
  // 화면 시험 고리(TV 장면 · 학생 화면엔 없음): 지금 그리는 방식 · 배치
  $effect(() => { (globalThis as { __arena?: unknown }).__arena = { mode, W, H, hp: hp ? `${hp.left} / ${hp.max}` : '', hpName: hpLabel, names: heroes.map((h) => `${h.ok ? '✓ ' : ''}${h.name}`), box: arenaBox(W, H, boss, split, vis), party: partyLayout(heroes.length, W, H, split) }; });

  const slots = $derived(partyLayout(heroes.length, W, H, split));
  // 💡 친구 힌트 말풍선 (📜 2026-11-17 #23 · 옛 정식 hall.js h-hint): 근거 줄마다 처음 준 1명 용사 머리 위 「💡 ○○의 힌트」 + 근거 문장 + 👍 +n (용사를 못 찾으면 왼쪽 위)
  const tvh = $derived(step?.kind === 'monster' && isChain(L, R, step.id) ? tvHint(L, R, step.id) : null);
  const tvhAt = $derived.by(() => { if (!tvh) return null; const k = heroes.findIndex((h) => h.u === tvh.uid), sl = k >= 0 ? slots[k] : null; return sl ? { x: sl.x, y: sl.y - 74 * (sl.s || 1), on: true } : { x: W * 0.16, y: H * 0.12, on: false }; });
  const vis = $derived.by(() => { try { const sp = spriteOf(sprite); return monVis(sp.sheet.src, sp.row, sp.sheet.poses.idle, sp.sheet.cell); } catch { return 1; } });
  const box = $derived(arenaBox(W, H, boss, split, vis));
  // 🐾 소레이드 졸개 (📜 2026-11-16 선생님 b13 「종합실에서 졸개들이 구현 안 되어 있음 · 학생 폰은 구현」 · 옛 정식 hall.js minionTags): 대장 앞 졸개 줄 · 이름표 「졸개 n」 + 반 체력(넘은 학생 / 기준) · 기준을 넘으면 쓰러짐 + 「💥 졸개 ① 쓰러짐!」
  const mins = $derived(step?.kind === 'monster' && !shadow ? chainDown(L, R, step.id, now) : []);
  let minSeen = ''; const CIRC = '①②③④⑤⑥⑦⑧';
  $effect(() => { const key = `${step?.id}`, d = mins.filter((m) => m.down).map((m) => m.k); untrack(() => { const [k0, prev] = minSeen.split('#'); const was = k0 === key ? (prev ? prev.split(',').map(Number) : []) : null; minSeen = `${key}#${d.join(',')}`; if (!was || !W) return; d.filter((k) => !was.includes(k)).forEach((k, j) => setTimeout(() => domPop(`💥 졸개 ${CIRC[k] ?? k + 1} 쓰러짐!`, box.mon.cx, box.mon.top + box.mon.size * 0.35, 'mdown'), j * 500)); }); });
  // ⏳ 몬스터 공격 게이지 (📜 2026-11-16 b13 「공격 게이지도 보였었는데 지금 없음」 · 옛 정식 #rh-atk = 체력바 바로 밑): 다 차면 몬스터 공격
  const gauge = $derived.by(() => (!step || shadow || !feat('mon-attack') ? null : gaugeView(L, R, now))); // ⏱ 옛 정식 표시 (11/17 #3 · 폰과 같은 함수)

</script>

<div class="arena2" class:split bind:this={host} data-mode={mode}>
  <div class="tvaura" bind:this={auraLayer} aria-hidden="true"></div>
  {#if mode === 'dom' && W && step && sprite}
    <!-- DOM 장면 = 캔버스와 같은 배치 (WebGL 없는 기기) -->
    <i class="sh" style:left="{box.shadow.cx - box.shadow.w / 2}px" style:top="{box.shadow.y - H * 0.018}px" style:width="{box.shadow.w}px" style:height="{H * 0.036}px"></i>
    <div class="mon" bind:this={monDom} class:shadow class:stoned={stoneLeft > 0} class:float={!hp?.down && !stoneLeft} style:left="{box.mon.cx - box.mon.size / 2}px" style:top="{box.mon.top}px"><Sprite ref={sprite} pose={hp?.down ? 'down' : domMon || 'idle'} size={box.mon.size} /><MonCrack lv={crackLv} /></div>
    {#if hp && !shadow}
      <div class="hp" style:left="{box.hp.x}px" style:top="{box.hp.y}px" style:width="{box.hp.w}px" style:--h="{box.hp.h}px"><span class="lab">{hpLabel}</span><div class="b"><i class="hitfx-lag" style:width="{hp.max ? (Math.max(0, hp.left) / hp.max) * 100 : 0}%"></i><i class="cur" style:width="{hp.max ? (Math.max(0, hp.left) / hp.max) * 100 : 0}%"></i><b>{hp.left} / {hp.max}</b></div></div>
    {/if}
    {#each heroes as h, k (h.u)}{@const sl = slots[k]}{#if sl}
      <div class="hr" data-u={h.u} class:off={h.off} class:lunge={lunge[h.u]} style:left="{sl.x}px" style:top="{sl.y}px" style:--dir={sl.flip ? -1 : 1} style:z-index={Math.round(sl.y)}>
        <span class="art" class:iced={iceDom > 0} style:transform="scaleX({sl.flip ? -1 : 1})"><HeroSprite id={h.hero} scale={sl.s} aura={Number(R.players?.[h.u]?.enh) || 0} tv pose={domPose[h.u] || baseOf(h.u) || undefined} />{#if iceDom > 0}<i class="iceb" class:melt={iceDom === 2}></i>{/if}</span>
        <span class="nm" class:ok={h.ok}>{h.ok ? '✓ ' : h.off ? `${offIcon(h.offK ?? 'net')} ` : ''}<NameTag name={h.name} on={cosClean((R.players?.[h.u] as { cos?: unknown } | undefined)?.cos)} tv /></span>
      </div>
    {/if}{/each}
    {#if domBan}<div class="ban" style:left="{split ? W * 0.27 : W / 2}px">{domBan}</div>{/if}
  {/if}
  {#if kBan}<div class="kban" role="status" data-k="tv-keychest">{kBan}</div>{/if}
  {#if tvh && tvhAt && W}{#key `${tvh.s}|${tvh.uid}|${tvh.more}`}<div class="hhint" class:free={!tvhAt.on} data-k="tv-hint" style:left="{tvhAt.x}px" style:top="{tvhAt.y}px"><b>💡 {tvh.nick}의 힌트</b><span>{tvh.text}</span>{#if tvh.more}<i>👍 +{tvh.more}</i>{/if}</div>{/key}{/if}
  {#if W && step && mins.length}{@const sz = box.mon.size * 0.3}{@const gap = sz * 1.35}<div class="mins" data-k="tv-minions">{#each mins as m (m.k)}<div class="mn" class:down={m.down} style:left="{box.mon.cx + (m.k - (mins.length - 1) / 2) * gap - sz / 2}px" style:top="{box.mon.top + box.mon.size * 1.02 - sz}px" style:width="{sz}px"><span class="mtag"><b>졸개{m.k + 1}</b><span class="mbar"><i style:width="{m.max ? (m.left / m.max) * 100 : 100}%"></i></span></span><Sprite ref={sprite} pose={m.down ? 'down' : 'idle'} size={sz} /></div>{/each}</div>{/if}
  {#if W && gauge}<div class="agauge" class:hot={gauge.hot} class:blue={gauge.blue} data-k="tv-gauge" style:left="{box.hp.x}px" style:top="{box.hp.y + box.hp.h + H * 0.012}px" style:width="{box.hp.w}px"><i style:width="{Math.round(gauge.p * 100)}%"></i><span>{gauge.txt}</span></div>{/if}
  {#each sparks as z (z.k)}<i class="spk" class:w={z.w} data-k="heal-spark" style:left="{z.x}px" style:top="{z.y}px" style:--dx="{z.dx}px" style:--dy="{z.dy}px" style:--s="{z.s}px" style:animation-delay="{z.dl}ms"></i>{/each}
  {#if mhitTv && W}{#key mhitTv.k}{#each slots as sl, k (k)}<MonHit kind={mhitTv.kind} x={sl.x} y={sl.y - 34 * sl.s} size={HERO.h * sl.s} {boss} left={!sl.flip} target={mode === 'dom' ? host?.querySelector<HTMLElement>(`.hr[data-u="${heroes[k]?.u}"] .art`) ?? null : null} z={5000} />{/each}{/key}{/if}
  {#each domFx as f (f.k)}<b class="pop {f.cls}" style:left="{f.x}px" style:top="{f.y}px">{f.text}</b>{/each} <!-- 숫자 · PERFECT! = DOM · Pixi 장면 둘 다 (📜 2026-11-16 c3) -->
  {#if charging.length && step}<div class="chg" data-k="tv-charge">{#each charging.slice(0, 3) as c (c.u)}<div class="cg"><b>⚡ {whoOf(c.u)} 진필살기 충전 중…</b><i style:animation-delay="{-Math.min(9, (now - c.at) / 1000)}s"></i></div>{/each}{#if charging.length > 3}<small>+{charging.length - 3}명</small>{/if}</div>{/if}
  {#if stoneLeft > 0 && step}<div class="stonelab" style:left="{box.mon.cx}px" style:top="{box.mon.top + box.mon.size * 0.9}px">🗿 {stoneNow?.holy ? '홀리 방패' : '진필살기'} 석화 {stoneLeft}초</div>{/if}
  {#if pracN > 0 && step && hp && !shadow}<div class="pracn" style:left="{box.hp.x + box.hp.w + 10}px" style:top="{box.hp.y + box.hp.h / 2}px">🔥 연습 타격 {pracN}</div>{/if}
  <div class="tvfx" bind:this={fxLayer} aria-hidden="true"></div>
  {#if perfOut}<pre class="perf">{perfOut}</pre>{/if}
</div>

<style>
  .arena2 { position: absolute; inset: 0; z-index: 1; overflow: hidden; }
  .mon.stoned { filter: grayscale(1) brightness(0.85) contrast(1.1); }
  .stonelab { position: absolute; z-index: 6; transform: translateX(-50%); padding: 0.5cqh 1.2cqw; border-radius: 99px; background: rgba(40, 40, 46, 0.9); border: 2px solid #c9c9d6; font-size: var(--tv-body); font-weight: 700; white-space: nowrap; }
  .perf { position: absolute; z-index: 3000; left: 2cqw; top: 12cqh; margin: 0; padding: 1cqh 1.4cqw; border-radius: 1cqh; background: rgba(0, 0, 0, 0.85); color: #fff; font-size: var(--tv-body); white-space: pre; }
  .pracn { position: absolute; z-index: 6; transform: translateY(-50%); padding: 0.3cqh 0.9cqw; border-radius: 99px; background: rgba(32, 35, 43, 0.85); border: 1px solid #8b90a0; color: #d6d9e0; font-size: var(--tv-small, 1.8cqh); font-weight: 700; white-space: nowrap; }
  .tvaura { position: absolute; inset: 0; z-index: 0; pointer-events: none; }
  .arena2 :global(canvas) { position: relative; z-index: 1; }
  .tvfx { position: absolute; inset: 0; z-index: 2000; pointer-events: none; overflow: hidden; }
  .sh { position: absolute; border-radius: 50%; background: radial-gradient(ellipse, rgba(0, 0, 0, 0.55), transparent 70%); }
  .mon { position: absolute; } .mon.shadow { filter: brightness(0.08) drop-shadow(0 0 2px #e5484d) drop-shadow(0 0 8px #e5484d); } /* 🌫 정찰 = 붉은 테두리 실루엣 */
  .mon.float { animation: bob 2.6s steps(2, jump-none) infinite; } /* #164 계단 · 정수 px */
  @keyframes bob { 50% { transform: translateY(-4px); } }
  .hp { position: absolute; display: flex; flex-direction: column; align-items: center; gap: 0.6cqh; font-size: var(--tv-body); font-weight: 700; text-shadow: 0 1px 2px #000; }
  .hp .lab { white-space: nowrap; }
  .hp .b { position: relative; width: 100%; height: var(--h); border-radius: 99px; background: #2a0d10; box-shadow: 0 0 0 3px rgba(0, 0, 0, 0.7); overflow: hidden; display: grid; place-items: center; }
  .hp .b i.cur { position: absolute; left: 0; top: 0; bottom: 0; background: #e5484d; transition: width 0.5s ease-out; z-index: 1; }
  .hp .b i.hitfx-lag { position: absolute; left: 0; top: 0; bottom: 0; background: rgba(255, 255, 255, 0.6); transition: width 0.3s ease-in 0.4s; } /* 🎯 #54 흰 잔상 */
  .hp .b b { z-index: 2; }
  .hp .b b { position: relative; }
  .art { position: relative; display: block; }
  .art.iced :global(.hs) { filter: saturate(0.6) brightness(1.15) hue-rotate(160deg) sepia(0.15); }
  .iceb { position: absolute; left: 22%; right: 22%; top: 6%; bottom: 0; clip-path: polygon(18% 0, 62% 3%, 92% 14%, 100% 46%, 94% 82%, 70% 100%, 26% 98%, 4% 80%, 0 40%, 6% 12%); background: linear-gradient(135deg, rgba(225, 248, 255, 0.55), rgba(150, 210, 240, 0.35) 45%, rgba(190, 235, 255, 0.5)); box-shadow: inset 0 0 10px #fff; }
  .iceb.melt { animation: imelt 0.6s ease-in forwards; } @keyframes imelt { to { opacity: 0; transform: translateY(4px); } }
  .kban { position: absolute; z-index: 61; left: 50%; top: 9cqh; transform: translateX(-50%); padding: 1cqh 2.4cqw; border-radius: 2cqh; background: #ffd25a; color: #2a1d05; font: 800 3.2cqh var(--font); box-shadow: 0 0.6cqh 1.6cqh rgba(0, 0, 0, 0.5); white-space: nowrap; }
  .hhint { position: absolute; z-index: 60; transform: translate(-50%, -100%); max-width: 34cqw; padding: 0.8cqh 1.2cqw; border-radius: 1.4cqh; background: #fff8e1; color: #2a1d05; box-shadow: 0 0.6cqh 1.6cqh rgba(0, 0, 0, 0.5); display: flex; flex-direction: column; gap: 0.3cqh; font-size: var(--tv-small, 1.8cqh); animation: hpop 0.3s ease-out; pointer-events: none; }
  .hhint.free { transform: none; } .hhint b { color: #b45309; } .hhint span { font-size: var(--tv-body, 2.4cqh); font-weight: 700; } .hhint i { font-style: normal; align-self: flex-end; color: #1f5d3a; font-weight: 800; }
  .hhint:not(.free)::after { content: ''; position: absolute; left: 50%; bottom: -1cqh; border: 1cqh solid transparent; border-top-color: #fff8e1; border-bottom: 0; transform: translateX(-50%); }
  @keyframes hpop { from { transform: translate(-50%, -100%) scale(0.6); opacity: 0; } }
  .hr { position: absolute; transform: translate(-50%, -100%); display: flex; flex-direction: column; align-items: center; transition: translate 0.18s ease-out; }
  .hr.lunge { translate: calc(var(--dir) * 4cqw) 0; }
  /* 📶 끊긴 학생 = 투명하게 하지 않음 (📜 2026-11-17 「끊긴학생 투명화 막아」) · 이름표 📶✕ 만 */
  .art { display: block; line-height: 0; }
  .nm { margin-top: 0.4cqh; font-size: var(--tv-small); font-weight: 700; background: rgba(8, 9, 12, 0.72); padding: 0.1cqh 0.6cqw; border-radius: 99px; white-space: nowrap; }
  .nm.ok { color: var(--ok); }
  .pop { position: absolute; transform: translate(-50%, -100%); font-size: var(--tv-big); font-weight: 700; color: #ffd166; text-shadow: 0 3px 0 #000; animation: up 1.1s ease-out forwards; pointer-events: none; }
  .tvfx :global(.ttag) { position: absolute; z-index: 20; transform: translate(-50%, -100%); font-weight: 800; text-shadow: 0 3px 0 #000; white-space: nowrap; pointer-events: none; animation: up 1.6s ease-out forwards; }
  .tvfx :global(.ttag.demo) { font-size: var(--tv-title); color: #e8ecf4; }
  .mins { position: absolute; inset: 0; pointer-events: none; z-index: 5; } .mn { position: absolute; display: flex; flex-direction: column; align-items: center; transition: opacity 0.4s, filter 0.4s; } .mn.down { opacity: 0.35; filter: grayscale(1); }
  .mtag { display: flex; flex-direction: column; align-items: center; gap: 2px; font-size: var(--tv-small); color: #fff; text-shadow: 0 1px 2px #000; } .mn.down .mtag { visibility: hidden; } .mbar { width: 70%; height: 0.8cqh; border-radius: 99px; background: #2a0d10; box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.6); overflow: hidden; } .mbar i { display: block; height: 100%; background: #e5484d; transition: width 0.4s; }
  /* ⏱ 옛 정식 TV 게이지 (.raid-atk): 막대 + 가운데 「⏱ 남은 초 · ⛓ n초 · ⏸ 집중모드」 · 80% 넘으면 빨강 깜빡 · 묶임 · 멈춤 = 파랑 */
  .agauge { position: absolute; height: 2.6cqh; border-radius: 0.6cqh; background: rgba(21, 18, 15, 0.9); border: 2px solid #6a4a1c; overflow: hidden; z-index: 6; pointer-events: none; }
  .agauge i { position: absolute; left: 0; top: 0; bottom: 0; background: linear-gradient(90deg, #ffd34a, #ff8a2a); }
  .agauge span { position: relative; display: block; text-align: center; font: 700 var(--tv-small)/2.3cqh var(--font); color: #fff; text-shadow: 1px 1px 0 #000, -1px 0 0 #000; font-variant-numeric: tabular-nums; }
  .agauge.hot i { background: linear-gradient(90deg, #ff8a2a, #ff2a3a); animation: gaugeHot 0.3s steps(2) infinite; }
  .agauge.blue { border-color: #5ab0ff; box-shadow: 0 0 6px #5ab0ff88; } .agauge.blue i { background: linear-gradient(90deg, #5ab0ff, #8fd0ff); animation: none; }
  @keyframes gaugeHot { 50% { filter: brightness(1.6); } }
  .pop.mdown { font-size: var(--tv-title); color: #ffd166; }
  .pop.perfect { transform: translate(-50%, -50%) rotate(-4deg); font-size: calc(var(--tv-big) * 1.6); font-weight: 900; color: #fff; -webkit-text-stroke: 3px #b3006b; text-shadow: 0 0 18px #ff4fd8, 0 0 40px #ffd84a; letter-spacing: 4px; z-index: 30; }
  .pop.miss { font-size: var(--tv-title); color: #cfd3db; } .pop.exp { font-size: var(--tv-body); color: #f5b84a; } .pop.exp.heal { color: #4cc38a; }
  .spk { position: absolute; z-index: 0; width: var(--s); height: var(--s); margin: calc(var(--s) / -2) 0 0 calc(var(--s) / -2); background: #6ee7a0; clip-path: polygon(50% 0, 78% 50%, 50% 100%, 22% 50%); pointer-events: none; opacity: 0; animation: spk 0.8s ease-out forwards; } .spk.w { background: #d7ffe6; }
  @keyframes spk { 0% { opacity: 0; transform: translate(0, 0) scale(1); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(0.6) rotate(70deg); } }
  @keyframes up { to { transform: translate(-50%, -180%); opacity: 0; } }
  .ban { position: absolute; top: 50%; transform: translate(-50%, -50%); font-size: var(--tv-big); font-weight: 700; color: #ffd166; padding: 1.6cqh 3cqw; border-radius: 2cqh; background: rgba(8, 9, 12, 0.78); border: 3px solid #f5b84a; white-space: pre; text-align: center; }
  .chg { position: absolute; left: 1.2%; top: 14%; z-index: 30; display: grid; gap: 0.4em; width: max-content; max-width: 46%; font-size: clamp(12px, 1.2vw, 22px); pointer-events: none; }
  .chg .cg { display: grid; gap: 0.25em; padding: 0.35em 0.7em; border-radius: 0.6em; background: rgba(30, 20, 4, 0.82); border: 2px solid #f5b84a; box-shadow: 0 0 14px rgba(255, 210, 90, 0.45); }
  .chg b { font: 800 1em var(--font); color: #ffd25a; white-space: nowrap; overflow: visible; }
  .chg i { display: block; height: 0.45em; border-radius: 999px; background: linear-gradient(90deg, #c98a1c, #fff3a0); transform-origin: left; animation: chgFill 10s linear forwards; }
  .chg small { font: 800 0.9em var(--font); color: #ffd25a; }
  @keyframes chgFill { from { transform: scaleX(0.05); } to { transform: scaleX(1); } }
  @media (prefers-reduced-motion: reduce) { .chg i { animation: none; } }
</style>
