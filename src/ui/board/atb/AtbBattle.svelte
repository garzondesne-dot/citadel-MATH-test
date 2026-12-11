<script lang="ts">
  // ⚔ 게시판 던전 ATB 전투 화면 (시안 atb-1-wide · atb-2-quiz · atb-5-cutin · 📜 결정 11 · 정리.md 2)
  //   가로 무대 · 왼쪽 용사 한 줄(원근 앞 100% → 맨 뒤 70% · 내 용사 맨 아래 가장 크게 · 발은 모두 바닥 위) · 오른쪽 보스 · 단추 [공격][스킬 ▸ 부채꼴][문제 풀기]
  //   📜 11/20 요청 #4 (Y1 ~ Y12): 충전 = 원문항 통째 · 최대 3 · 스킬 = 공격 둘레 고정 단추(요청 #9) · ATB = 내 초상 둘레 고리 · 친구 = 발밑 고리 · HP = 큰 숫자 + 가는 띠 · 카드 47% · 채점 → 충전 연출
  //   문제를 열면 = 보스가 앞으로 걸어 나오고 용사가 왼쪽으로 모임 → 빈 오른쪽에 양피지 문제 카드(보스를 가리지 않음)
  //   이 화면은 그리기 · 누르기만 · 규칙 = src/board/atb/engine.ts · 숫자 = tune.ts
  import { onDestroy, onMount, untrack } from 'svelte';
  import type { Given, LessonPack } from '../../../model/types';
  import { HEROES, TEACHER_HEROES, heroOf, ladder, skillName, SKILL_NAMES } from '../../../model/hero';
  import { dungeonOf, spriteOf } from '../../manifest';
  import HeroSprite from '../../camp/HeroSprite.svelte';
  import Sprite from '../../Sprite.svelte';
  import AtbIcon, { type IconName } from './AtbIcon.svelte';
  import FamShield from './FamShield.svelte';
  import Orb from './Orb.svelte';
  import Ic16, { ATK_IC16, type Ic16Name } from './Ic16.svelte';
  import { BOX, landBox } from './landBox.svelte';
  import AtbIntro from './AtbIntro.svelte';
  import { INTRO, FLEE_LINE, bossLine, markMet, metBefore, type LineK } from '../../../board/atb/story';
  import AtbFx, { fxUrl, fxCss } from './AtbFx.svelte';
  import MonCrack from '../../fx/MonCrack.svelte';
  import { crackShake, crackStep, hitBits, hitReel } from '../../fx/hitfx';
  import MonHit from '../../battle/MonHit.svelte';
  import { MHIT, mhitOf, atkHitOf, type MhitKind } from '../../manifest';
  import { rectIn, ROT_ATTR } from '../../rot';
  import QuizCard from './QuizCard.svelte';
  import RaidHp from '../../battle/RaidHp.svelte';
  import TimingBar from './TimingBar.svelte';
  import { attack, canSkill, earn, skillList, tick, useSkill, weak, type Ev, type SkillK, type State, type Timing, skillPeek, canReact, telegraphOf, tgKindOf, type TgKind, bossEveryOf, capOf, upcomingOf, calmed, missionOf, canBreak, orderNext, modOf, debugWin, orphanCell, askHelp, sendHelp, guardsOf } from '../../../board/atb/engine';
  import { REACT } from '../../../board/atb/tune';
  import { portraitOf } from '../../manifest';
  import { lookOfStats } from '../../../board/atb/heroes';
  // 📜 11/20 요청 #3 손맛: 레이드 공격 연출(용사별 · 속성별)을 그대로 · 몬스터 공격 잠금 = 레이드 값
  import { attack as fxAttack, fit, shake, type Pose } from '../../fx/attack';
  import { sfx, soundPref, setSound } from '../../sound.svelte';
  import { bgm, bgmRate } from '../../bgm';
  import { actx } from '../../webaudio';
  import type { HPose } from '../../manifest';
  import type { Act } from '../../../board/atb/net';
  import { subGain } from '../../../board/atb/quiz';
  import { edgeLv, flashA, BEAT, WHOOSH_SEC, COUNT_SEC, vib, heartbeat, whoosh, clang } from './tension';
  import { botStep, wrongOf, type Bot } from '../../../board/atb/bots';
  import { skip as skipSub, answer, nextOrigin, originsOf, startRun, easiestOf, questionsOf, noteSeen, shuffled, freshRun as newRun, sheetTitle, sheetNo, rngOf, loadSeen, saveSeen, seenKey, type Run } from '../../../board/atb/quiz';
  import { answerOf } from '../../../raid/raid';
  import { ATK, ATK_SPECIAL, atkName as bossAtkName, FAM_NAME, ROLE_SKILL, SIG, T, rage as RAGE, ATK_STATUS, STATUS_LOOK, type StatusLook, type Fam, type Role } from '../../../board/atb/tune';

  const { L, S, me, bots, seed = 'me', speed = 1, onend, onright, onfirst, fx = {}, bg = '', net, labels, skipOld = false, intro, noIntro = false, whoNames, onleave, leaveSolo = true, notice = null }: {
    /** 🚪 #113 ‹ 도중에 나가기 (없으면 단추 없음) · leaveSolo = 혼자 판(나가면 판 끝) · notice = 위 띠 한 줄 (친구가 떠남 등) */ onleave?: () => void; leaveSolo?: boolean; notice?: { t: string; n: number } | null;
    /** 📜 #80 컷인 「누구의 무슨 기술!」 이름 (나도 실명 · 같은 반 = 이름 · 다른 반 = 「1-3 이름」 · 봇 = 용사 이름 · 없으면 용사 이름) */ whoNames?: Record<number, string>;
    /** 🗺 조우 · 정찰 (요청 #69) 여럿이 판 = 부모(AtbNet)가 시각 · 준비를 맞춤 · 없으면 이 폰 혼자 · noIntro = 바로 전투(시험) */
    intro?: { t0: number; goAt: number | null; ready: number[]; short?: boolean; now: () => number; onready: () => void }; noIntro?: boolean;
    /** 📡 게시판 연결 (요청 #48): remote = 방장 아님(엔진 안 돌림 · 내 행동만 보냄) */ net?: { remote: boolean; send: (a: Act) => void }; /** 👥 자리마다 보이는 이름 (파티원 실명 · 나 = 「나」 · 봇 = 「🤖 모험가 A」) */ labels?: Record<number, string>; /** 받은 상태로 시작 = 지난 사건 다시 안 그림 */ skipOld?: boolean;
    L: LessonPack; S: State; /** 내 용사 번호 · -1 = 관전 */ me: number; bots: Bot[]; seed?: string; speed?: number; onend: (S: State) => void; /** 📕 #67 내가 소문항을 맞힌 몬스터 칸 (복습 완료 기록 · 손발 #1) */ onright?: (mid: string) => void; /** 🎲 랜덤 던전 배경 열쇠 (Y9 · 없으면 차시 배경) */ bg?: string;
    /** 용사마다 장착 스킬 id (컷인 이름) */ fx?: Record<number, string>;
    /** ⭐ 🐞 11/24 내 첫 시도 기록 (방장 상태가 덮어써도 부모가 다시 얹음 · 별 계산) */ onfirst?: (f: { ok: number; bad: number; none: number; total: number }) => void;
  } = $props();
  const FAM_ICON: Record<Fam, IconName> = { arms: 'fam-arms', flame: 'fam-flame', nature: 'fam-nature', wisdom: 'fam-wisdom', mystic: 'fam-mystic' };
  const ROLE_ICON: Record<Role, IconName> = { dealer: 'role-dealer', tank: 'role-tank', healer: 'role-healer', support: 'role-support' };

  // ── 시계 (이 폰 = 진행) ──
  // 🔄 돌린 화면(요청 #8 · 세로 폰) = 높이 · 너비가 바뀜 → 무대 크기는 돌린 뿌리 기준
  const rotNow = () => typeof document !== 'undefined' && !!document.querySelector(`[${ROT_ATTR}]`);
  let H = $state(typeof innerHeight === 'number' ? Math.min(innerHeight, innerWidth) : 390), Wd = $state(typeof innerWidth === 'number' ? Math.max(innerHeight, innerWidth) : 844);
  const onResize = () => { if (landBox.on) { H = BOX.h; Wd = BOX.w; return; } const r = rotNow(); H = r ? innerWidth : innerHeight; Wd = r ? innerHeight : innerWidth; }; /* 📐 #118 상자 = 기준 판 844 × 390 */
  $effect(() => { void landBox.on; void landBox.s; untrack(onResize); });
  onMount(onResize);
  if (typeof window !== 'undefined') addEventListener('resize', onResize);
  let paused = $state(false), ended = false, slowUntil = 0, slowSkip = 0, slowOn = $state(0);
  function slowmo(ms: number) { slowUntil = Date.now() + ms; const t = Date.now(); slowOn = t; setTimeout(() => { if (slowOn === t) slowOn = 0; }, ms); try { navigator.vibrate?.([30, 40, 30, 40, 60]); } catch { /* 무시 */ } }
  const STEP = 0.1;
  // 🗺 조우 → 정찰 → 3 · 2 · 1 → 전투 (📜 요청 #69) · 그동안 엔진 멈춤(보스 공격 · ATB · 시간) · 판 중간에 들어옴 = 바로 전투
  /** 🧪 옛 e2e 시험 = 조우 · 정찰 없이 바로 (localStorage atb-e2e-nointro · 학생 폰엔 없음) */
  const e2eNoIntro = () => { try { return localStorage.getItem('atb-e2e-nointro') === '1'; } catch { return false; } };
  const introNow = () => intro?.now() ?? Date.now();
  const iShort = untrack(() => intro?.short ?? metBefore(S.boss.no)), MEET = iShort ? INTRO.meetShort : INTRO.meet, SCOUT_END = untrack(() => (intro?.t0 ?? Date.now()) + INTRO.meet + INTRO.scout);
  const iT0 = untrack(() => intro?.t0 ?? Date.now()), skipIntro = untrack(() => noIntro || S.t > 0 || e2eNoIntro());
  let goLocal = $state<number | null>(null), nowMs = $state(Date.now());
  const goAt = $derived(intro ? intro.goAt : goLocal);
  const phase = $derived<'meet' | 'scout' | 'count' | 'fight'>(skipIntro ? 'fight' : nowMs < iT0 + MEET ? 'meet' : goAt == null ? (!intro && nowMs >= (iShort ? iT0 + MEET + INTRO.scoutShort : SCOUT_END) ? 'count' : 'scout') : nowMs < goAt + INTRO.count ? 'count' : 'fight');
  const introLeft = $derived(phase === 'scout' ? Math.max(0, Math.ceil(((iShort && !intro ? iT0 + MEET + INTRO.scoutShort : SCOUT_END) - nowMs) / 1000)) : phase === 'count' ? Math.max(0, Math.ceil(((goAt ?? nowMs) + INTRO.count - nowMs) / 1000)) : 0);
  const introReady = $derived(intro ? intro.ready : [...bots.map((b) => b.who), ...(goLocal != null && me >= 0 ? [me] : [])]);
  function introGo() { if (intro) intro.onready(); else if (goLocal == null) goLocal = Date.now(); }
  $effect(() => { if (!intro && phase === 'count' && goLocal == null) goLocal = nowMs; }); // 혼자 = 정찰 시간이 다 되면 바로 셈
  if (!skipIntro) setTimeout(() => sfx('block', 0.9), 350); // 쿵
  /** 💬 보스 말풍선 (요청 #64 · 분노 · 쓰러질 때 · 등장은 조우 화면) */
  let bossSay = $state<{ t: string; k: LineK; n: number } | null>(null);
  function say(k: LineK, ms: number, delay = 0) { const t = bossLine(S.boss.no, k); if (!t) return; setTimeout(() => { const n = Date.now(); bossSay = { t, k, n }; setTimeout(() => { if (bossSay?.n === n) bossSay = null; }, ms); }, delay); }
  const loop = setInterval(() => {
    nowMs = introNow();
    lockLeft = lockUntil > Date.now() ? Math.ceil((lockUntil - Date.now()) / 1000) : 0;
    // 🐞 11/20 「처치 뒤 결과 화면 안 넘어감」 = 판 끝을 시계 안(봇 · 틱)에서만 봤음 → 내 공격 · 스킬 · 넘침 자동 스킬로 끝나면 다음 틱이 S.end 에서 바로 빠져 onend 를 못 부름 · 판 끝 검사를 맨 앞에(멈춤과도 상관없이)
    if (S.end) { if (!ended) { ended = true; markMet(S.boss.no); if (S.end.win) killSeq(); else setTimeout(() => onend(S), 1800); } return; } /* 💬 이김 = 보스 「쓰러질 때」 대사 뒤 결과 (요청 #64) */
    if (paused || phase !== 'fight') return;
    if (net?.remote) { autoStep(); return; } // 📡 방장 아님 = 엔진은 방장 폰 · 화면은 받은 상태로
    if (Date.now() < slowUntil && ++slowSkip % 3) return; // 🎬 슬로 모션 (요청 #50 · 연출 · 0.4 ~ 0.6초 동안 1/3 속도)
    for (let i = 0; i < speed && !S.end; i++) { tick(S, STEP); for (const b of bots) botStep(L, S, b, busyOf); autoStep(); }
  }, STEP * 1000);
  /** ⚔ 문제 카드를 연 채 ATB 가 차면 = T.autoAtkDelay 뒤 자동 일반 공격 (치명 없음 · ×1 · 타이밍 바 없음 · 📜 요청 #11) · 카드를 닫았으면 지금처럼 타이밍 */
  /** 📡 내 행동 = 혼자 판 · 방장 폰이면 엔진에 바로 · 방장 아니면 방장에게 보냄 (요청 #48) */
  const ops = {
    attack: (t: Timing, auto = false): boolean => { if (!net?.remote) return attack(S, me, t, auto); net.send({ k: 'atk', s: me, timing: t, ...(auto ? { auto } : {}) }); return true; },
    skill: (k: SkillK, to?: number): boolean => { if (!net?.remote) return useSkill(S, me, k, to); net.send({ k: 'skill', s: me, sk: k, ...(to != null ? { to } : {}) }); return true; },
    /** 🛡 #103 도와줘 · 수호자가 힌트 보냄 */ ask: (): boolean => { if (!net?.remote) return askHelp(S, me); net.send({ k: 'ask', s: me }); return true; },
    aid: (to: number): boolean => { if (!net?.remote) return sendHelp(S, me, to); net.send({ k: 'aid', s: me, to }); return true; },
    earn: (e: { done: boolean; perfect: boolean; right: boolean; miss?: number; skip?: boolean }): void => { if (!net?.remote) { earn(S, me, e); return; } net.send({ k: 'earn', s: me, e: { done: e.done, perfect: e.perfect, right: e.right, ...(e.miss != null ? { miss: e.miss } : {}), ...(e.skip ? { skip: true } : {}) } }); },
  };
  /** 📡 방장 아님 = 충전 구슬을 미리 그릴 값 (엔진과 같은 규칙 · 진짜 값은 방장 상태로) */
  function predictCharge(e: { done: boolean; perfect: boolean; right: boolean; miss?: number }, ch0: number): Extract<Ev, { k: 'charge' }>[] {
    const out: Extract<Ev, { k: 'charge' }>[] = []; let ch = ch0;
    const one = (want: number, perfect: boolean) => { const n = Math.min(T.charge.max - ch, want); ch += n; out.push({ k: 'charge', t: S.t, who: me, add: n, perfect, over: want - n }); };
    if (e.right) one(subGain(e.miss ?? 0), false); if (e.done && e.perfect) one(T.charge.perfect, true); return out;
  }
  let fullAt = -1, autoTag = $state(0);
  /** ⚔ 풀이 중 자동 공격 켜기 · 끄기 (📜 요청 #24 ④ · 처음 켬 · 이 판 동안 마지막 값 기억) */
  const autoOn = true; /* 📜 #101 ⑥ 카드가 열려 있으면 기본 공격 자동(×1 · 치명 없음) · 켜기/끄기 없앰 · 닫으면 타이밍 바 */
  function autoStep() {
    const h = me >= 0 ? S.heroes[me] : null;
    if (!h || !open || !autoOn || !run || grading || over || skOpen || h.down || h.atb < 1 || S.t < h.stunUntil || S.end) { fullAt = -1; return; } /* 📜 #122 스킬 메뉴 열림 = 자동 공격 멈춤(ATB 가득 그대로 · 닫으면 다시 1초 뒤) */
    if (fullAt < 0) fullAt = S.t;
    if (S.t - fullAt >= T.autoAtkDelay) { fullAt = -1; ops.attack('ok', true); }
  }
  // 💥 몬스터 공격에 맞음 = 문제 카드 잠깐 잠금 (📜 요청 #20 ① = T.hitLockMs 1초)
  let lockUntil = 0, lockLeft = $state(0), lockTag = $state('');
  // 🎵 전투 배경음 (📜 요청 #21): 레이드 곡(후보 2 · 5 · 4 = raid-1 · 2 · 3) 판마다 번갈아 → 실드 · 보스 체력 30% 아래 = 보스 곡(후보 10 · 11) 1초 교차
  //   이김 = Victory Short(win · 한 번) · 짐 = 조용히 멈춤 · 음량 = 효과음보다 작게(0.7) · 문제 카드 열림 = 더 작게(0.3) · 🎵/🔇 = 소리 설정과 같은 값
  const bgmN = untrack(() => { try { const n = (+(localStorage.getItem('atb-bgm-n') || 0) || 0) + 1; localStorage.setItem('atb-bgm-n', String(n)); return n; } catch { return Math.floor(Math.random() * 6); } });
  const RAID = `raid-${(bgmN % 3) + 1}`, BOSS = `boss-${(bgmN % 2) + 1}`;
  const bgmK = $derived(S.end ? (S.end.win ? 'win' : null) : S.shieldUp || S.bossHp < S.bossMax * 0.3 ? BOSS : RAID);
  $effect(() => { bgm(bgmK, 'phone', { scale: open ? 0.3 : 0.7, fadeMs: 1000 }); });
  onDestroy(() => { bgm(S.end?.win ? 'win' : null, 'phone', { scale: 0.25, fadeMs: 1000 }); /* 결과 화면 = 승리 곡 아주 작게 끝까지(한 번) · 짐 = 멈춤 */ clearInterval(loop); if (typeof window !== 'undefined') removeEventListener('resize', onResize); });

  // ── 내 문제 ──
  // 🔁 📜 요청 #19 덧2 = 판마다 원문항 순서 섞음 · 판(버전) = 이 기기에서 최근 본 것 피함 · 친구가 지금 쓰는 판 피함
  const qRnd = untrack(() => rngOf(`${seed}|q`)), OS = untrack(() => shuffled(originsOf(L), qRnd)), vSeen = loadSeen();
  /** 이 원문항에서 다른 사람(봇 · 나)이 지금 쓰는 판 */
  function busyOf(mid: string, who: number): number[] { const xs = bots.filter((b) => b.who !== who && b.run?.mid === mid).map((b) => b.run!.ver); if (who !== me && run?.mid === mid) xs.push(run.ver); return xs; }
  function freshRun(mid: string): Run { const r = newRun(L, mid, seed, vSeen, busyOf(mid, me), qRnd); saveSeen(vSeen); return r; }
  let open = $state(false), run = $state<Run | null>(null), flash = $state(''), hintUsed = $state(false), done: Record<string, number> = {};
  let fT: ReturnType<typeof setTimeout> | undefined;
  const meH = $derived(me >= 0 ? S.heroes[me] : null);
  /** 📜 #98-b 3칸 시트(대기 · 공격 · 쓰러짐) = 대기 B · 맞음 칸이 없음 → 코드로(숨쉬기 · 움찔) · 5칸 시트면 그림 칸 그대로 */
  const bSheet3 = $derived.by(() => { const p = spriteOf(S.boss.sprite).sheet.poses; return { idleB: p.idleB != null, hit: p.hit != null }; });
  function openQuiz() {
    if (!run) { const mine = S.shieldUp && S.cells.some((c) => !c.broken && !!meH && (c.fam === meH.s.fam || orphanCell(S, c))); const o = nextOrigin(OS, done, mine && meH && !meH.ch ? easiestOf(OS)?.mid : null); if (o) run = freshRun(o.mid); hintUsed = false; }
    open = true;
  }
  /** 📝 채점 → ⚡ 충전 연출 (Y8 · 약 2초 · 누르면 건너뜀): 소문항 ○ × 차례로 → 카드가 쑥 빨려 들어가 에너지 → 충전 칸 */
  let grading = $state<{ marks: boolean[]; perfect: boolean; n: number; want: number; suck: boolean } | null>(null), gT: ReturnType<typeof setTimeout>[] = [];
  function finishGrade() {
    if (!grading) return; const n = grading.n, over = Math.max(0, grading.want - n), from = cardCenter(); gT.forEach(clearTimeout); gT = []; grading = null; run = null;
    // ✨ 퍼펙트 +1 = 금 구슬 1개 (소문항 구슬은 맞힐 때마다 이미 날아감 · 📜 요청 #41) · 넘친 금 구슬 = 내 용사에게(자동 스킬)
    for (let i = 0; i < n; i++) setTimeout(() => flyOrb(true, from, 'orbs', () => { pendOrb = Math.max(0, pendOrb - 1); tone(4); }), i * 180);
    for (let j = 0; j < over; j++) setTimeout(() => flyOrb(true, from, 'me', () => tone(4)), (n + j) * 180);
    if (n) setTimeout(() => { chgPop = '✨ 퍼펙트 +1'; setTimeout(() => (chgPop = ''), 1400); }, 450);
    setTimeout(() => { if (!run) open = false; }, Math.max(n, over) * 180 + 60); // 📜 요청 #10 ① 충전 뒤 = 문제 카드 닫음 · 무대가 다 보이게 · 다음 문제 = 「문제 풀기」를 눌러야
  }
  let chgPop = $state('');
  let barrierFx = $state(0), bossFrost = $state(0), bossCurse = $state(0);
  // 👹 분노 (요청 #37) = 진정 남은 초 · 배경음 빠르게 1.15
  const calmLeft = $derived(calmed(S) ? Math.ceil((S.calmUntil ?? 0) - S.t) : 0);
  $effect(() => { const r = !!S.rage && !calmLeft && !S.end; untrack(() => bgmRate(r ? 1.15 : 1)); });
  onDestroy(() => bgmRate(1));
  /** 아직 날아가는 구슬 수 = 단추 구슬은 닿을 때 한 칸씩 켜짐 (엔진 충전은 이미 들어감) */
  let pendOrb = $state(0);
  /** ½ 칸 글자 (요청 #49): 2.5 → 「2½」 · 0.5 → 「½」 */
  const halfTxt = (x: number) => (x % 1 ? `${Math.floor(x) || ''}½` : String(x));
  const shownCh = $derived(Math.max(0, (meH?.ch ?? 0) - pendOrb));
  /** 카드 머리 조각 자리 (요청 #41 구슬 출발) */
  const shardCenter = (k: number) => { const st = stageEl, c = st?.querySelectorAll('[data-k="atb-shards"] .sh')[k]; if (!st || !c) return cardCenter(); const R = rectIn(st), A = rectIn(c); return { x: A.left + A.width / 2 - R.left, y: A.top + A.height / 2 - R.top }; };
  const cardCenter = () => { const st = stageEl, c = st?.querySelector('.card'); if (!st || !c) return null; const R = rectIn(st), A = rectIn(c); return { x: A.left + A.width / 2 - R.left, y: A.top + A.height * 0.45 - R.top }; };
  /** 🎵 한 음씩 올라감 (도 · 미 · 솔 · 높은 도 …) · 효과음 설정 따름 */
  function tone(i: number) { if (!soundPref.sfx) return; const c = actx(); if (!c) return; const f = [523.25, 659.25, 783.99, 1046.5, 1318.5][Math.min(4, i)]!, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.24); }
  const firstTry: Record<string, boolean[]> = {};
  let mhit = $state<{ k: number; kind: MhitKind; to: number[] } | null>(null), mhN = 0;
  /** 💨 📜 #92 · #108 10분 상한 = 7:00 보스 말풍선 + 가장자리 짙게 · 9:00 「1분 뒤 도망」 + 위 셈 · 10:00 몬스터 도망(엔진 이름 후퇴) (방장 시각 = S.t 그대로 · 모든 폰 같은 때) */
  let fleeing = $state(false), leaveAsk = $state(false);
  /* ⚡ #125 막 찬 구슬 = 반짝(icons-v1 10) 0.7초 */
  let orbNew = $state<number[]>([]), orbWas = 0;
  $effect(() => { const c = Math.floor(shownCh); untrack(() => { if (c > orbWas) { const add = Array.from({ length: c - orbWas }, (_, i) => orbWas + i); orbNew = [...orbNew, ...add]; setTimeout(() => (orbNew = orbNew.filter((x) => !add.includes(x))), 700); } orbWas = c; }); });
  /** 🏆 #116 보스 처치 연출 (이김만 · 모두 같은 때 · 건너뛰기 없음): 히트 스톱 0.15초 → 슬로 1.2초 → 마지막 일격 용사 클로즈업 1초(금빛 띠) → 용사 4명 기뻐함 1.5초 + 🎺 팡파레 → 결과 (약 3.9초) */
  let kill = $state<{ ph: 'stop' | 'slow' | 'close' | 'cheer'; who: number } | null>(null);
  const killName = (who: number) => (whoNames?.[who] ?? labels?.[who]?.replace(/^🤖\s*/, '') ?? S.heroes[who]?.s.name ?? '').replace(/^나$/, S.heroes[who]?.s.name ?? '나');
  function lastHitter(): number { for (let i = S.ev.length - 1; i >= 0; i--) { const e = S.ev[i] as { k: string; who?: number; dmg?: number; v?: number }; if ((e.k === 'atk' || e.k === 'skill' || e.k === 'role') && (e.dmg ?? 0) > 0 && e.who != null) return e.who; if (e.k === 'fam' && e.who != null && (e.v ?? 0) > 0) return e.who; if (e.k === 'sig' && e.who != null && (e.v ?? 0) > 0) return e.who; } return me >= 0 ? me : 0; }
  function fanfare() { sfx('victory-fanfare', 0.9); } // 🔊 📜 #129 덧 = 진짜 팡파레 (임시 Web Audio 대신)
  function killSeq() {
    const who = lastHitter(); open = false; skOpen = false; over = ''; kill = { ph: 'stop', who };
    try { navigator.vibrate?.([80, 40, 120]); } catch { /* 무시 */ }
    setTimeout(() => { kill = { ph: 'slow', who }; bossPose = 'hit'; setTimeout(() => (bossPose = 'down'), 500); if (bossLine(S.boss.no, 'down')) say('down', 2200); }, 150);
    setTimeout(() => { kill = { ph: 'close', who }; }, 1350);
    setTimeout(() => { kill = { ph: 'cheer', who }; const o: Record<number, HPose | ''> = {}; for (const h of S.heroes) if (!h.down) o[h.id] = 'win'; hpose = o; fanfare(); }, 2350);
    setTimeout(() => onend(S), 3850);
  }
  $effect(() => { const nt = notice; if (nt) untrack(() => big(nt.t, 'note', 1500)); }); /* 🚪 #113 친구가 떠남 = 위 띠 */
  const iga = (w: string) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 ? '이' : '가'; };
  const capLeft = $derived(!S.end && S.t >= capOf(S).call ? Math.max(0, Math.ceil(capOf(S).end - S.t)) : null);
  const capOn = $derived(!S.end && S.t >= capOf(S).warn);
  let fN = $state(0), combo = 0, canSend = $state(false), skOpen = $state(false), gearOpen = $state(false);
  let qc = $state<{ send: () => void; sentAs: (g: Given) => void } | undefined>(), cardEl = $state<HTMLElement | undefined>(), dragY = $state(0), dragging = $state(false);
  /** 🤏 손잡이 바 끌어 넣기 = 닫힘 (📜 선생님 덧붙임 9) · 카드가 손을 따라 내려옴 · 28% 넘게 끌면 쏙 · 덜 끌면 되돌아감 · 돌린 화면 = 화면 가로가 안쪽 세로 */
  function grab(ev: PointerEvent) {
    ev.preventDefault(); const rot = !!stageEl?.closest('[data-rot90]'), x0 = ev.clientX, y0 = ev.clientY, h = cardEl?.offsetHeight ?? 300; dragging = true;
    const mv = (e: PointerEvent) => { dragY = Math.max(0, (rot ? -(e.clientX - x0) : e.clientY - y0) / (landBox.on ? landBox.s : 1)); }; /* 📐 #118 비율 고정 상자 = 배율 되돌림 */
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); dragging = false;
      if (dragY > h * 0.45) { dragY = h; setTimeout(() => { fold(); dragY = 0; }, 200); } else dragY = 0; }; /* 📜 #90 ③ 문턱 45% · 닫힘 = 접힘(진행 그대로) */
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  /** 📜 요청 #90 문제 카드 접기 = 카드는 그대로 둔 채 아래로 내림 (푼 단계 · 입력 · 고른 보기 · 스크롤 그대로) · 띠 누르면 다시 올라옴 */
  function fold() { if (grading) { finishGrade(); return; } open = false; }
  /** 📜 #90 ① 빈 곳 한 번 누름 = 접힘 (카드 · 단추 · 용사 · 보스 · 스킬 메뉴 밖) */
  function tapEmpty(e: MouseEvent) { if (!open || !run || phase !== 'fight' || dragging) return; const t = e.target as Element | null; if (!t || t.closest('button, a, input, textarea, select, label, [role="dialog"], [role="tooltip"], .card, .hero, .boss, nav, .tr, .foldbar, .ring, .pick')) return; if (skOpen) { skOpen = false; return; } if (over || reactNow) return; /* 📜 #101 ⑧ 빈 곳만 · 스킬 메뉴가 열려 있으면 메뉴만 닫음 · 대상 고르기 · 반응 단추 중엔 안 접힘 */ fold(); }
  /** 📜 #114 ① 충전 0 자동 열림 없앰(문제 풀이 단추만 금빛 맥박) · 📜 #90 ④ 가득(4칸)에 닿는 순간 접힘 · 같은 가득 참에서 또 접지 않음 · 컷인 · 채점 · 구슬 날아가는 중 · 정찰이면 끝난 뒤 */
  let chWas = untrack(() => meH?.ch ?? 0), fullDone = untrack(() => (meH?.ch ?? 0) >= T.charge.max), wantUp = $state(false), wantFold = $state(false), wantAt = 0, wake = $state(0);
  $effect(() => { const c = meH?.ch ?? 0; untrack(() => { if (c >= T.charge.max && chWas < T.charge.max && !fullDone) { wantFold = true; wantUp = false; fullDone = true; wantAt = Date.now() + 160; } if (c < T.charge.max) fullDone = false; chWas = c; }); });
  $effect(() => { void wake; if (!wantUp && !wantFold) return; if ((globalThis as unknown as { __atbNoAutoQ?: boolean }).__atbNoAutoQ) { wantUp = wantFold = false; return; } /* 🧪 예전 e2e 용 끄개 */ if (cut || grading || pendOrb > 0 || dragging || phase !== 'fight' || S.end) return; const w = wantAt - Date.now(); if (w > 0) { const id = setTimeout(() => wake++, w + 10); return () => clearTimeout(id); } untrack(() => { if (wantFold) { wantFold = false; if (open && run) fold(); } if (wantUp) { wantUp = false; skOpen = false; if (!open) openQuiz(); } }); });
  function startGrade(marks: boolean[], perfect: boolean, n: number) {
    grading = { marks, perfect, n, want: perfect ? T.charge.perfect : 0, suck: false }; // n = 퍼펙트 +1 중 실제로 들어간 칸 (넘치면 0)
    const t1 = 300 + marks.length * 260; // ○ △ 하나씩 0.26초 · 📜 채점 △ = 고쳐 맞힘 · 소리 = ○ 맑게 · △ 부드럽게(× 소리 안 씀)
    marks.forEach((m, i) => gT.push(setTimeout(() => { if (grading) sfx(m ? 'correct' : 'ink', m ? 0.35 : 0.3); }, 300 + i * 260)));
    gT.push(setTimeout(() => { if (grading) grading = { ...grading, suck: true }; sfx('scroll', 0.6); }, t1), setTimeout(finishGrade, t1 + 450));
  }
  function submit(g: Given) {
    if (!run || grading) return;
    if (lockLeft > 0) return;
    qc?.sentAs(g); // 🧾 #128 낸 칸 뒤집힘(✔ ✘)용 · 카드 단추 · e2e 모두 여기로
    const ev0 = S.evN, k0 = run.k, mid0 = run.mid, before = meH?.ch ?? 0, o = answer(L, run, seed, g, [...(vSeen[seenKey(L, run.mid)] ?? []), ...busyOf(run.mid, me)]); ops.earn(o.earn); if (o.earn.right) onright?.(mid0);
    // ⚡ 📜 요청 #41 = 맞힌 소문항 조각에서 구슬 1개가 바로 「스킬」 단추로 (카드 안 닫힘) · 넘치면 내 용사에게 · 퍼펙트 금 구슬은 채점 끝에
    let pfN = 0;
    { const ce = net?.remote ? predictCharge(o.earn, before) : (S.ev.filter((x) => (x.n ?? 0) > ev0 && x.k === 'charge' && x.who === me) as Extract<Ev, { k: 'charge' }>[]); // 📡 방장 아님 = 받기 전 미리 그림
      const sub = ce.find((x) => !x.perfect), pf = ce.find((x) => x.perfect), from = shardCenter(k0);
      if (sub) { const a = sub.add; if (!net?.remote) pendOrb += a; if (a) flyOrb(false, from, 'orbs', () => { pendOrb = Math.max(0, pendOrb - a); tone(Math.min(3, combo)); }, a < 1); if (sub.over) flyOrb(true, from, 'me', () => tone(4), sub.over < 1); if (!a && !sub.over) big('💤 다음 문제는 천천히!', 'slow', 800); } // 📜 요청 #49 반 칸 = 작은 구슬 · 0 칸 = 회색 한 줄
      if (pf) { if (!net?.remote) pendOrb += pf.add; pfN = pf.add; } void before; }
    if (o.earn.swapped) { const k = seenKey(L, run.mid); vSeen[k] = noteSeen(vSeen[k] ?? [], o.run.ver); saveSeen(vSeen); }
    flash = o.earn.done ? '' : o.earn.right ? (o.earn.gold ? 'gold' : 'ok') : o.earn.swapped ? 'swap' : 'wrong';
    clearTimeout(fT); fT = setTimeout(() => (flash = ''), 1300);
    // ⭐ 첫 시도 기록 = 소문항마다 처음 낸 답만 (📜 요청 #29 = 차시 정복 지도 별 규칙 gradeOf 그대로 · 틀림 · 안 푼 것 비율)
    { const a = (firstTry[mid0] ??= []); if (a[k0] === undefined && !o.earn.swapped) a[k0] = o.earn.right; else if (a[k0] === undefined && o.earn.swapped) a[k0] = false;
      if (meH) { const all = Object.values(firstTry).flat(), ok = all.filter((x) => x === true).length, bad = all.filter((x) => x === false).length, total = OS.reduce((s, x) => s + x.n, 0); meH.log.first = { ok, bad, none: Math.max(0, total - ok - bad), total }; onfirst?.(meH.log.first); } }
    fN++; // 📜 선생님 덧붙임 10 · 11 = 맞음 톡-톡 · 연달아 = 박자 맞춘 소리 · 틀림 = 찌잉(한 번 길게)
    if (o.earn.right) { combo++; sfx('correct', 0.5); if (combo >= 2) setTimeout(() => sfx('star', Math.min(0.5, 0.2 + combo * 0.06)), 92); try { navigator.vibrate?.([22, 70, 22]); } catch { /* 무시 */ } }
    else { combo = 0; try { navigator.vibrate?.(320); } catch { /* 무시 */ } }
    if (o.earn.done) { done[run.mid] = (done[run.mid] || 0) + 1; if (meH) { const sn = `${sheetNo(L, run.mid).no}${o.earn.perfect ? '✨' : ''}`; meH.log.sheets = [...(meH.log.sheets ?? []), sn]; } run = o.run; startGrade(o.earn.marks ?? [], o.earn.perfect, pfN); } else run = o.run;
  }
  /** ⏭ 📜 #123 넘기기 = 정답 본 뒤 다음 소문항 · 충전 0 · 맞힘 아님 · 첫 시도 = 이미 틀림(별 = 안 푼 소문항 쪽) · 도와줘 부탁 취소 (엔진) */
  function passSub() {
    if (!run || grading) return;
    const mid0 = run.mid, o = skipSub(L, run, seed); ops.earn(o.earn);
    flash = ''; combo = 0;
    if (o.earn.done) { done[run.mid] = (done[run.mid] || 0) + 1; if (meH) meH.log.sheets = [...(meH.log.sheets ?? []), `${sheetNo(L, mid0).no}`]; run = o.run; startGrade(o.earn.marks ?? [], false, 0); } else run = o.run;
  }
  /** 🛡 실드가 뜨면 = 내 칸을 깰 표가 없고 지금 문제가 가장 쉬운 칸이 아니면 → 가장 쉬운 칸으로 (U3 막힘 안전망 · 충전은 그대로) */
  function shieldSwap() {
    const ez = easiestOf(OS); if (!meH || !ez || meH.ch > 0 || !run || grading || run.mid === ez.mid) return;
    run = freshRun(ez.mid); hintUsed = false; flash = 'shieldSwap'; clearTimeout(fT); fT = setTimeout(() => (flash = ''), 2200);
  }
  const titleOf = (r: Run) => sheetTitle(L, r.mid, r.k, questionsOf(L, r, seed).length); // 📄 학습지 번호 (요청 #24 덧붙임)

  // ── 내 행동 ──
  let over = $state<'' | 'timing' | 'pick'>(''), tb = $state<{ stop: () => void }>(), pickK = $state<SkillK>('role');
  const ready = $derived(!!meH && !meH.down && meH.atb >= 1 && S.t >= meH.stunUntil && !S.end);
  /** 💠 지금 쓸 수 있는 스킬 (ok = 충전 · ATB 됨) */
  const skills = $derived(me >= 0 ? skillList(S, me) : []);
  const anySkill = $derived(skills.some((x) => x.ok));
  function doAttack() { if (ready && !over) over = 'timing'; }
  /** ⚔ 「공격」 단추 = 타이밍 바가 열리면 그 자리에서 「멈춤」 단추 (손가락 안 옮김 · 누르는 순간 멈춤) */
  function atkDown(e: PointerEvent) { if (over === 'timing') { e.preventDefault(); tb?.stop(); } }
  /** 💠 스킬 = 「⚔ 공격」 둘레 고정 자리 동그란 단추 (📜 요청 #9 · Y3 바뀜) · 한 번 톡 = 바로 발동 · 진동 = 발동 때 · 엄호 · 격려 · 부활(둘 이상) = 누구에게
   *   고정 칸 = 장착 · 역할 · 4레벨(Ⅳ) · 오라 방패(+10) · 각성(각성) — 모자라거나 다 쓰면 회색 · 쓸 수 있게 되는 순간 반짝 / 상황 칸 = 보호막 부수기 · 부활(그때만 나타남) */
  type Slot = { k: SkillK; cost: number; ok: boolean; fix: boolean };
  /** 📜 요청 #19 = ⚡ 내 스킬 · 역할 · 🌟 비장(각성 · 홀리 방패 · 없으면 칸 없음) + 💖 부활(그때만) · 실드가 뜨면 ⚡ 내 스킬 = 실드 칸 깸 */
  const slots = $derived.by((): Slot[] => {
    if (!meH) return []; const L0 = skillList(S, me);
    const out: Slot[] = L0.filter((x) => x.k !== 'revive').map((x) => ({ k: x.k, cost: x.cost, ok: x.ok || (x.k === 'tier4' && canSkill(S, me, 'shield')), fix: true }));
    if (meH.s.awk && !out.some((x) => x.k === 'awk')) out.push({ k: 'awk', cost: T.cost.awk, ok: false, fix: true }); // 판당 1번 다 씀 = 회색으로 남김
    for (const x of L0.filter((y) => y.k === 'revive')) out.push({ k: x.k, cost: x.cost, ok: x.ok, fix: false });
    if (reactNow) { const i = out.findIndex((x) => x.k === 'role'); if (i > 0) out.unshift(...out.splice(i, 1)); } // 🛡 반응 막기 = 역할 스킬 맨 앞 (요청 #35)
    return out;
  });
  // 🛡 📜 요청 #35 예고 · 반응 막기 안내
  const tg = $derived(S.end ? null : telegraphOf(S));
  const reactNow = $derived(me >= 0 && canReact(S, me));
  const REACT_TXT: Record<string, string> = { tank: '🛡 지금 엄호!', support: '🎵 지금 격려!', dealer: '✂ 지금 끊기!' }; /* 📜 #119 한 줄 */
  const ROLE_COL: Record<string, string> = { tank: '#3a7ad8', support: '#1fae9e', dealer: '#d8402a', healer: '#2faa5a' }; /* 📜 #124 역할 색 = 힐러 초록 · 탱커 파랑 · 서포터 청록 · 딜러 빨강 */
  /** 📜 #119 ① 알림 = 짧은 한 줄 (설명 · 「팀에 ○○ 없음」 없음) */
  const tgLine = $derived(tg ? (tg.cls === 'single' ? `⚠ ${S.target?.map((i) => tagName(i)).join(' · ') ?? ''} 노림` : tg.cls === 'aoe' ? '💥 광역 공격' : `🌀 ${tg.atk} 모으는 중`) : '');
  /* 🎯 📜 #131 ⑤ 예고 = 큰 아이콘(🎯 단일 · 💥 광역 · 🌀 모으기 · 👹 분노) + 남은 초 테 · 상태이상 작은 아이콘 · 짧은 이름(첫 판만 0.8초 · 이 기기 기록) */
  const TG_IC: Record<TgKind, string> = { single: '🎯', aoe: '💥', special: '🌀', rage: '👹' };
  const TG_NAME: Record<TgKind, string> = { single: '단일', aoe: '광역', special: '모으기', rage: '분노' };
  const ST_IC: Record<string, string> = { poison: '☠️', sleep: '💤', confuse: '💫', frost: '❄️', ice: '🧊', bind: '⛓', dark: '🌑', darkHit: '🌑', fog: '🌫', tongue: '🐌', fire: '🔥', fire13: '🔥', steam: '♨️', mirror: '🪞', reverse: '↩' };
  const tgKind = $derived(S.end ? null : tgKindOf(S));
  const tgWarn = $derived(S.nextAtk ? (ATK[S.nextAtk as keyof typeof ATK]?.warn ?? T.telegraph) : T.telegraph);
  const tgLeftS = $derived(Math.max(0, bossEveryOf(S) - S.bossT));
  const tgP = $derived(Math.max(0, Math.min(1, tgLeftS / Math.max(0.1, tgWarn))));
  const tgSec = $derived(Math.ceil(tgLeftS));
  const tgSt = $derived(S.nextAtk ? ST_IC[S.nextAtk] ?? '' : '');
  const tgStIc = $derived<Ic16Name | null>(S.nextAtk ? ATK_IC16[S.nextAtk] ?? null : null); /* 🎨 📜 #145 상태 = ui-ic16 */
  const LEARN_KEY = 'atb-tg-learned';
  const tgLearned = (() => { try { return localStorage.getItem(LEARN_KEY) === '1'; } catch { return false; } })();
  let tgName = $state(false), tgSeenKey = '';
  $effect(() => { const k = tgKind ? `${S.bossN}|${tgKind}` : ''; untrack(() => { if (!k || k === tgSeenKey) return; tgSeenKey = k; if (tgLearned) return; tgName = true; setTimeout(() => (tgName = false), 800); }); });
  $effect(() => { if (S.end && me >= 0) untrack(() => { try { localStorage.setItem(LEARN_KEY, '1'); } catch { /* 사생활 창 */ } }); });
  // 🎯 📜 요청 #50 A 역할 = 카운터 단추(화면 가운데 · 카드 위 · 남은 예고 고리) · ⚡ 0 = 작은 띠 · 임무
  const roleTg = $derived(me >= 0 && !!meH && !meH.down && !!tg && !S.blocked && REACT[tg.cls] === meH.s.role);
  const CTR_TXT: Record<string, string> = { tank: '🛡 엄호!', support: '🎵 격려!', dealer: '⚔ 끊기!' };
  const mis = $derived(me >= 0 && meH ? (void S.evN, missionOf(S, me)) : null);
  // 💥 B 속성 = 실드가 떴고 내 칸이 남았고 내 계열이 약점 → 2초 카드 위 알림 → 카드 뒤 가운데에 계속 (요청 #50 🔁)
  const brk = $derived(me >= 0 && !!meH && !meH.down && S.shieldUp && S.cells.some((c) => !c.broken && !!meH && (c.fam === meH.s.fam || (orphanCell(S, c) && meH.tickets > 0)))); /* 📜 #101 = 스킬 2 로 깰 수 있는 칸이 있을 때 */
  const brkOk = $derived(brk && canSkill(S, me, 'shield'));
  let brkFront = $state(0), famFlash = $state(0), wasBrk = false;
  $effect(() => { const b = brk; untrack(() => { if (b && !wasBrk) { const t = Date.now(); brkFront = t; famFlash = t; setTimeout(() => { if (brkFront === t) brkFront = 0; }, 2000); setTimeout(() => { if (famFlash === t) famFlash = 0; }, 1100); snd('skill-unlock', 0.7); try { navigator.vibrate?.([40, 30, 40]); } catch { /* 무시 */ } } wasBrk = b; }); });
  /** 👁 눈빛 컷인 (브레이크 · 카운터 성공 · 0.7초) */
  let eye = $state<{ who: number; col: string; n: number; big: string; small: string } | null>(null);
  /** 📜 #80 「한수의 ⚡ 번개 베기!」 = 누구 + 기술 (조사 「의」 · 이름 길면 글자만 줄임) */
  const whoOf = (id: number) => whoNames?.[id] || S.heroes[id]?.s.name || '';
  /** 📜 #82 스킬마다 그 스킬 그림 · 이름: 장착 · 넘침 자동 · 강타 = 장착 스킬 · 4레벨 = 그 계열 사다리 Ⅳ 칸 · 각성 = 각성 필살기(awkfx) */
  const skIdOf = (who: number, kind?: string) => (kind === 'tier4' ? (ladder(S.heroes[who]!.s.hero)[3] as string | undefined) ?? fx[who] : fx[who]);
  const skIc = (id: number, kind?: string) => { const k = skIdOf(id, kind); return k ? (SKILL_NAMES[k] ?? '').split(' ')[0] || '✦' : '✦'; };
  const fitPx = (t: string, w: number, max: number) => Math.max(14, Math.min(max, Math.floor(w / Math.max(1, [...t].length * 0.98))));
  function eyeCut(who: number, col: string, bigT: string, smallT: string, ms = 700) { const n = Date.now(); eye = { who, col, n, big: bigT, small: smallT }; setTimeout(() => { if (eye?.n === n) eye = null; }, ms + 500); }
  /** 🌀 특수 모으기 막대 (보스 머리 위 · 4초) */
  const chargeP = $derived(tg?.cls === 'special' ? (S.breathWarn != null && !S.target ? Math.min(1, (S.t - S.breathWarn) / SIG.breath.warn) : Math.min(1, Math.max(0, (S.bossT - (bossEveryOf(S) - (ATK[S.nextAtk!]?.warn ?? T.telegraph))) / (ATK[S.nextAtk!]?.warn ?? T.telegraph)))) : 0);
  let reactKey = '', healNowT = $state(0);
  $effect(() => { const r = reactNow, k = `${S.bossN}|${S.breathWarn ?? ''}`; untrack(() => { if (r && reactKey !== k) { reactKey = k; try { navigator.vibrate?.([60, 40, 60]); } catch { /* 무시 */ } snd('focus', 0.6); } }); });
  const breaksShield = $derived(me >= 0 && S.shieldUp && S.cells.some((c) => !c.broken && !!meH && (c.fam === meH.s.fam || orphanCell(S, c))));
  /** ✨ 쓸 수 있게 되는 순간 반짝 */
  let lit = $state<Record<string, number>>({}), wasOk: Record<string, boolean> = {};
  $effect(() => { const cur = slots.map((x) => [x.k, x.ok] as const); untrack(() => { for (const [k, ok] of cur) { if (ok && !wasOk[k]) { const t = Date.now(); lit = { ...lit, [k]: t }; setTimeout(() => { if (lit[k] === t) lit = { ...lit, [k]: 0 }; }, 700); } wasOk[k] = ok; } }); });
  const U = $derived(Math.max(0.8, Math.min(1.3, H / 390))); // 단추 크기 = 화면 높이 390 기준
  // 🔎 📜 요청 #19 덧3 스킬 미리 보기 = 단추 안 한 줄(어림값) · 꾹 0.4초 = 설명 카드(손 떼면 닫힘 · 발동 안 함) · 톡 = 바로 발동
  const pv = $derived.by(() => { void S.t; void S.evN; const o: Partial<Record<SkillK, ReturnType<typeof skillPeek>>> = {}; if (meH) for (const x of slots) o[x.k] = skillPeek(S, me, x.k); return o; });
  let peek = $state<SkillK | ''>(''), peekX = $state(0), peekUsed = false, pressT: ReturnType<typeof setTimeout> | undefined;
  function pressStart(k: SkillK, ev: PointerEvent) { const b = ev.currentTarget as HTMLElement; peekX = b.offsetLeft + b.offsetWidth / 2; clearTimeout(pressT); peekUsed = false; pressT = setTimeout(() => { peekUsed = true; /* 📜 #101 덧 = 💚 큰 힐 꾹 고르기 없앰 (자동 대상) */ peek = k; try { navigator.vibrate?.(15); } catch { /* 무시 */ } }, 400); }
  function pressEnd() { clearTimeout(pressT); peek = ''; }
  function fire(k: SkillK, to?: number) {
    if (!meH) return; const R = meH.s.role;
    if (to == null && !(k === 'role' && canReact(S, me)) && ((k === 'role' && (R === 'tank' || R === 'support')) || /* 📜 #101 덧 힐 = 고르기 없음 */ (k === 'revive' && S.heroes.filter((x) => x.down && x.id !== me).length > 1))) { pickK = k; over = 'pick'; return; }
    over = ''; skOpen = false; if (ops.skill(k, to)) { try { navigator.vibrate?.(k === 'awk' ? [60, 40, 160] : 60); } catch { /* 무시 */ } }
  }
  const pickTo = (to: number) => fire(pickK, to);
  /** 🛡 #103 도전자 카드 = 팀에 수호자 있으면 「💡 도와줘」(원문항마다 한 번) · 없으면 「💡 힌트」 · 수호자 폰 = 기다리는 친구 (먼저 부탁한 순) */
  const myAsk = $derived(me >= 0 ? S.asks?.[me] ?? null : null);
  const help = $derived({ mode: (me >= 0 && meH && !meH.gd && guardsOf(S, me).length ? 'ask' : 'auto') as 'ask' | 'auto', wait: !!myAsk && myAsk.by < 0, from: myAsk && myAsk.by >= 0 ? (labels?.[myAsk.by] ?? S.heroes[myAsk.by]?.s.name ?? '') : '', id: myAsk ? Math.round(myAsk.t * 100) : -1 });
  const askTo = $derived.by((): number | null => { if (!meH?.gd || meH.down || S.end) return null; const xs = Object.entries(S.asks ?? {}).filter(([k, a]) => a.by < 0 && +k !== me && !S.heroes[+k]?.down).sort((a, b) => a[1].t - b[1].t); return xs.length ? +xs[0]![0] : null; });
  function askHelpNow() { if (ops.ask()) { hintUsed = true; try { navigator.vibrate?.(30); } catch { /* 무시 */ } } }
  function aidNow(to: number) { skOpen = false; if (ops.aid(to)) { try { navigator.vibrate?.(60); } catch { /* 무시 */ } } }
  /** ⚡ #125 변신 단추 둘째 줄 「구슬 n」 = 구슬 그림 n개 */
  const subN = (t: string) => { const m = /구슬 ([\d.]+)$/.exec(t); return m ? Math.ceil(parseFloat(m[1]!) || 1) : 0; };
  const subTxt = (t: string) => t.replace(/\s*·?\s*구슬 [\d.]+$/, '');
  /** 📜 #102 ④ 상황 = 「스킬」 단추가 그 스킬 단추로 바뀜 (강조 순서 = emph) · 누르면 바로 발동 · ☰ = 메뉴 */
  const EMPH_IC: Partial<Record<SkillK, string>> = { role: '🛡', heal: '🩹', revive: '💖', tier4: '💥' };
  /** 🎨 그림 아이콘 (ui-ic4 · atb-counter-ui · 📜 UI-FINAL 7절) */
  const ART = (p: string) => `${import.meta.env.BASE_URL}art/board-atb/${p}.webp`;
  const IC4: Partial<Record<SkillK, string>> = { tier4: ART('ic4/sk2'), revive: ART('ic4/revive') };
  /** 📜 UI-FINAL-1122 3절 변신 순서 = 반응 막기(탱커 · 표적 나 = 「🛡 막기!」 · 친구 = 「🛡 엄호! ○○ 지키기」) > 친구 30% 아래 회복(힐러 「💚 힐!」 · 그 밖 「🩹 응급붕대!」) > 수호자 「💡 ○○ 도와줘!」 > 「💖 부활!」 > 딜러 「✂ 끊기!」 > 약점 용사 실드 「💥 스킬 2!」 · 충전 있을 때만(도와줘 = 충전 없이) */
  const morph = $derived.by((): { k: SkillK | 'aid'; t: string; sub: string; dk: string; img?: string; ic?: IconName; tic?: string } | null => {
    if (!meH || meH.down || over === 'timing') return null; const R = meH.s.role, ok = (k: SkillK) => slots.some((x) => x.k === k && x.ok), cost = (k: SkillK) => slots.find((x) => x.k === k)?.cost ?? 0, c = (k: SkillK) => (cost(k) ? `구슬 ${cost(k)}` : '구슬 없이');
    const low = S.heroes.filter((h) => !h.down && h.hp < h.s.maxHp * T.lowHp).sort((a, b) => a.hp / a.s.maxHp - b.hp / b.s.maxHp)[0];
    if (reactNow && R === 'tank' && ok('role')) { const tg = S.target?.[0]; return tg == null || tg === me ? { k: 'role', t: '막기!', sub: c('role'), dk: 'atb-counter', tic: tgKind ? TG_IC[tgKind] : undefined, img: ART('counter/btn-cover') } : { k: 'role', t: '엄호!', sub: `${tagName(tg)} 지키기 · ${c('role')}`, dk: 'atb-counter', tic: tgKind ? TG_IC[tgKind] : undefined, img: ART('counter/btn-cover') }; }
    if (reactNow && R === 'support' && ok('role')) return { k: 'role', t: '격려!', sub: `모두 지키기 · ${c('role')}`, dk: 'atb-counter', tic: tgKind ? TG_IC[tgKind] : undefined, img: ART('counter/btn-boost') }; /* 📜 11/22 선생님 = 광역 반응 = 서포터 「🎵 격려! 모두 지키기」 (막기 · 엄호와 같은 1순위) */
    if (low && R === 'healer' && ok('role')) return { k: 'role', ic: 'role-healer', t: '힐!', sub: `${tagName(low.id)} · ${c('role')}`, dk: 'atb-morph-heal' };
    if (low && ok('heal')) return { k: 'heal', ic: 'role-healer', t: '응급붕대!', sub: `${tagName(low.id)} · ${c('heal')}`, dk: 'atb-morph-heal' };
    if (askTo != null) return { k: 'aid', t: `💡 ${tagName(askTo)} 도와줘!`, sub: '힌트 보내기 · 구슬 없이', dk: 'atb-aid' };
    if (ok('revive')) { const d = S.heroes.find((h) => h.down && h.id !== me); return { k: 'revive', img: IC4.revive, t: '부활!', sub: `${d ? tagName(d.id) + ' · ' : ''}${c('revive')}`, dk: 'atb-morph-revive' }; }
    if (reactNow && R === 'dealer' && ok('role')) return { k: 'role', t: '끊기!', sub: `모으기 끊기 · ${c('role')}`, dk: 'atb-counter', tic: tgKind ? TG_IC[tgKind] : undefined, img: ART('counter/btn-cut') };
    if (S.shieldUp && canBreak(S, me) && ok('tier4')) return { k: 'tier4', img: IC4.tier4, t: '스킬 2!', sub: `실드 1칸 · ${c('tier4')}`, dk: 'atb-break' };
    return null;
  });
  const SK_NAME = (k: SkillK) => k === 'shield' ? '보호막 부수기' : k === 'equip' ? '스킬 1' : k === 'tier4' ? '스킬 2' : k === 'role' ? (meH ? ROLE_SKILL[meH.s.role] : '역할') : k === 'aura' ? '홀리 방패' : k === 'awk' ? '각성' : k === 'heal' ? '응급붕대' : '부활';
  const SK_ICON: Record<SkillK, string> = { shield: '🔨', equip: '✦', tier4: '💥', role: '', aura: '🛡', awk: '✨', revive: '💖', heal: '🩹' };
  const onTiming = (t: Timing) => { over = ''; ops.attack(t); };

  // ── 연출 (사건 → 떠오르는 숫자 · 공격 자세 · 컷인) ──
  type Pop = { id: number; x: number; y: number; t: string; cls: string };
  let pops = $state<Pop[]>([]), seen = untrack(() => (skipOld ? S.evN : 0)), pk = 0, hpose = $state<Record<number, HPose | ''>>({}), hurtOn = $state<Record<number, boolean>>({}), bossPose = $state<'idle' | 'attack' | 'hit' | 'down'>('idle'), cut = $state<{ who: number; awk: boolean; name: string; short: boolean; line: string } | null>(null);
  // 🛡 실드 (📜 요청 #12): 칸마다 연출 단계(hold = 아직 멀쩡해 보임 · crack = 금 감 · shatter = 조각나며 사라짐) · 방패막 물결 · 산산조각 · 큰 문구
  // 🎨 실드 그림 (작업대 atb-shield · atb-shield-slots · 11/20): 방패막 4칸 × 3줄(서 있음 · 막음 · 깨짐) · 칸 아이콘 5계열 × 3줄(멀쩡 · 금 감 · 깨짐)
  const SHIELD_URL = `${import.meta.env.BASE_URL}art/board-atb/atb-shield-v1.webp`;
  /** 📜 #129 ① 방패막 금 = 깬 칸 수만큼 한 줄씩 (꺾인 선 · 반구 안쪽) */
  const CRACKS = ['M50 18 L46 34 L53 44 L47 60', 'M30 40 L40 46 L36 58 L44 70', 'M70 36 L60 48 L66 58 L58 72', 'M22 62 L34 64 L40 76', 'M78 60 L66 66 L62 80', 'M50 60 L55 72 L49 86'];
  /** 📜 #102 ⑦ 실드 칸 = atb-shield-slots (5계열 × 3단계: 멀쩡 · 금 감 · 깨짐) */
  const SLOT_URL = `${import.meta.env.BASE_URL}art/board-atb/atb-shield-slots-v1.webp`, FAM_X: Record<Fam, number> = { arms: 0, flame: 25, nature: 50, wisdom: 75, mystic: 100 };
  /** 📜 #102 ⑥ 홀리 방패 = rage-barrier 반구(파티 전체) + aura-guardshield 한 번(발동한 용사 위) */
  let holyFx = $state<{ who: number; n: number } | null>(null);
  /** 🎨 📜 #147 홀리 반구 그림 (3줄 × 4칸 · 1줄 발동 · 2줄 유지 · 3줄 막음 · 검은 바탕 = screen) · 📜 #148 예고 (1줄 🎯 조준 · 2줄 💥 바닥 · 3줄 🌀 소용돌이) */
  const absU = (p: string) => (typeof document !== 'undefined' ? new URL(`${import.meta.env.BASE_URL}${p}`, document.baseURI).href : `${import.meta.env.BASE_URL}${p}`); /* CSS 변수 url = 절대 주소 (상대면 스타일 파일 기준으로 풀림) */
  const HOLYDOME = absU('art/board-atb/atb-holy-dome-v2.webp'), TELE = absU('art/board-atb/atb-tele-v2.webp');
  /** 🛡 📜 #146 홀리 반구 = 석화 동안 남음 (엔진 시각 · 맞기 직전 발동이라 막음이 곧바로 와도 반구가 바로 사라지지 않게) */
  let holyUntil = $state(0), holyAt = 0;
  const FAM_COL: Record<Fam, string> = { arms: '#d8dcf0', flame: '#ff7a2a', nature: '#6ee05a', wisdom: '#5ab0ff', mystic: '#c88aff' };
  let cellAnim = $state<Record<number, 'hold' | 'crack' | 'shatter'>>({}), barrier = $state<'' | 'up' | 'ripple' | 'shatter' | 'cracked'>(''), bigMsg = $state<{ t: string; cls: string } | null>(null), bossShield = $state(false);
  let msgN = 0, cutN = 0; // $state 는 넣은 객체를 프록시로 바꿈 → 같은지 = 번호로
  // 🎛 📜 요청 #76 연출 정리: 화면 전체를 덮는 연출은 한 번에 하나(컷인 4 > 브레이크 3 > 분노 진입 2 > 쿵 · 광역 번쩍 1) · 화면 흔들림 = 큰 일만(보스 특수 · 분노 진입 · 쓰러짐)
  //   번쩍 = 1초에 3번 이하(광과민 안전) · 문제 카드가 열려 있으면 화면 흔들림 대신 보스만 · 번쩍은 카드 아래 층
  let ovUntil = 0, ovPri = 0; const flashTs: number[] = [];
  const FXLOG: { k: string; t: number; ok: boolean }[] = []; /* 🧪 #76 훑기 표 (__atb.fxlog) */
  function claim(pri: number, ms: number, k = ''): boolean { const now = Date.now(), ok = !(now < ovUntil && pri < ovPri); if (ok) { ovUntil = now + ms; ovPri = pri; } FXLOG.push({ k: k || `p${pri}`, t: now, ok }); return ok; }
  function canFlash(k = 'flash'): boolean { const now = Date.now(); while (flashTs.length && now - flashTs[0]! > 1000) flashTs.shift(); const ok = flashTs.length < 3; if (ok) flashTs.push(now); FXLOG.push({ k, t: now, ok }); return ok; }
  function bigShake(px: number, ms: number, k = 'shake'): void { FXLOG.push({ k, t: Date.now(), ok: true }); shake((open ? bossEl : stageEl) ?? null, open ? Math.round(px * 0.6) : px, ms); }
  /** 📜 UI-FINAL 0절 큰 글 = 위 가운데 띠 한 줄 · 1.5초 · 차례로(밀리면 오래된 것 버림 · 3개까지) · 같은 글 10초 쉼 */
  const bigQ: { t: string; cls: string }[] = [], bigLast: Record<string, number> = {};
  function bigNext() { const m = bigQ.shift(); if (!m) { bigMsg = null; return; } const n = ++msgN; bigMsg = m; setTimeout(() => { if (msgN === n) bigNext(); }, 1500); }
  /** 📜 #119 ② 차례 = 팀 위기(분노 · 쓰러짐 · 부활 · 위험) → 전투 변화(실드 · 깨기 · 홀리) → 칭찬 · 겹치면 앞 것 먼저 */
  const PRIO = (cls: string, t: string) => (/sos|rage|down/.test(cls) || /분노|쓰러|부활|위험|도망/.test(t) ? 0 : /실드|약점|홀리|격려|막음|떠나/.test(t) || /shield|weak|note/.test(cls) ? 1 : 2);
  const big = (t: string, cls: string, _ms = 1500) => { const now = Date.now(); if (now - (bigLast[t] ?? -1e9) < 10000) return; bigLast[t] = now; const pr = PRIO(cls, t), at = bigQ.findIndex((m) => PRIO(m.cls, m.t) > pr); if (at < 0) bigQ.push({ t, cls }); else bigQ.splice(at, 0, { t, cls }); if (bigQ.length > 3) bigQ.pop(); if (!bigMsg) bigNext(); };
  const setCell = (i: number, v: 'hold' | 'crack' | 'shatter' | null) => { const n = { ...cellAnim }; if (v) n[i] = v; else delete n[i]; cellAnim = n; };
  /** 🛡 보호막 부수기 = 그 용사 공격이 방패막에 부딪혀 물결 → 칸 금 감 → 조각나며 사라짐(한 칸씩 · 쨍) · 마지막 = 방패막 산산조각 + 약점 시간 */
  function shieldHit(e: Extract<Ev, { k: 'shield' }>) {
    if (e.who === me && meH && S.boss.weak.includes(meH.s.fam)) { const col = FAM_COL[meH.s.fam]; if (claim(3, 900, 'break')) { eyeCut(me, col, `${whoOf(me)}의 💥 속성 브레이크!`, 'SHIELD BREAK!', 700); slowmo(600); } sfx('chain-break', 1); } /* 📜 #76 흔들림 없음 (브레이크 = 눈빛 · 슬로) */ // 💥 요청 #50 B4 브레이크 성공
    e.cells.forEach((i) => setCell(i, 'hold')); if (e.last) shatterWait = true; // 무방비 모양은 산산조각 뒤에
    const go = () => {
      barrier = 'ripple'; setTimeout(() => { if (barrier === 'ripple') barrier = 'up'; }, 500);
      e.cells.forEach((i, j) => setTimeout(() => { setCell(i, 'crack'); sfx('shield-crack', e.last && j === e.cells.length - 1 ? 0.5 : 0.8); setTimeout(() => { setCell(i, 'shatter'); setTimeout(() => setCell(i, null), 450); }, 380); }, j * 420)); // 🔊 📜 #129 ① 칸 = 「쩍」 + 방패막 금 한 줄 더(brokeN)
      if (e.last) { shatterWait = true; setTimeout(shatterAll, e.cells.length * 420 + 300); }
    };
    const h = S.heroes[e.who], box = heroEls[e.who];
    if (!h || !stageEl || !bossEl || !box || busy.has(e.who)) { go(); return; }
    busy.add(e.who);
    void fxAttack(stageEl, { calm: true, heroBox: box, monBox: bossEl, hero: h.s.hero, fx: fit(h.s.hero, fx[e.who] || 'flame'), finish: true, hits: 1, mult: 1.2, noDmg: true, vol: me < 0 || e.who === me ? 1 : 0.45, rest: 'idle', pose: (p) => setPose(e.who, p), onHit: go }).catch(() => {}).finally(() => { busy.delete(e.who); setPose(e.who, 'idle'); });
  }
  /* 💥 📜 #129 ② 마지막 칸 = 방패막 유리처럼 산산조각: 히트 스톱 0.12초 + 하얀 번쩍 → 금 간 반구 0.1초 → 유리 조각 26개 사방으로 튀고 떨어져 바닥에서 반짝 → 사라짐(약 0.8초) · 흔들림 · 쨍그랑 · 위 띠 「💥 실드 파괴!」
     ③ 무방비 = 휘청(뒤로 밀림 0.4초) → 머리 위 빙글 별 · 몸 붉게 맥박 · 숨쉬기 2배 느리게 · 발밑 금 간 바닥 · 이름 옆 「💢 무방비 n초」 · 게이지 금색 줄이 줄어듦 · 피해 숫자 크게 + 금색 ×2 · 끝 = 몸 세움 0.3초 */
  type Shard = { id: number; x: number; y: number; dx: number; dy: number; r: number; s: number; c: string; d: number; k: number };
  let hstop = $state(false), sflash = $state(0), glass = $state<{ n: number; parts: Shard[] } | null>(null), daze = $state(false), stag = $state(false), rise = $state(false), dazeMax = 1, shatterWait = false;
  const SHARD_C = ['#bfe8ff', '#9fd6ff', '#e6f7ff', '#ffffff', '#ffe9a8'];
  function shatterAll() {
    hstop = true; setTimeout(() => (hstop = false), 120); if (canFlash('shatter')) { sflash = Date.now(); const f = sflash; setTimeout(() => { if (sflash === f) sflash = 0; }, 260); }
    barrier = 'cracked';
    setTimeout(() => {
      barrier = 'shatter'; setTimeout(() => { if (barrier === 'shatter') barrier = ''; }, 700);
      const n = Date.now(), parts: Shard[] = Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2 + Math.random() * 0.4, v = 0.5 + Math.random() * 0.6; return { id: i, x: 50 + Math.cos(a) * 26, y: 45 + Math.sin(a) * 30, dx: Math.cos(a) * v * 90, dy: Math.sin(a) * v * 60 - 30, r: (Math.random() - 0.5) * 720, s: 5 + Math.round(Math.random() * 7), c: SHARD_C[i % SHARD_C.length]!, d: Math.round(Math.random() * 80), k: i % 3 }; });
      glass = { n, parts }; setTimeout(() => { if (glass?.n === n) glass = null; }, 1000);
      bigShake(12, 420, 'shatter'); sfx('shield-shatter', 0.95); big('💥 실드 파괴!', 'shatter');
      setTimeout(dazeIn, 260);
    }, 220);
  }
  function dazeIn() { shatterWait = false; if (!weak(S) || daze) return; daze = true; stag = true; bossPose = 'hit'; dazeMax = Math.max(1, S.weakUntil - S.t); sfx('boss-stagger', 0.85); setTimeout(() => { stag = false; if (bossPose === 'hit') bossPose = 'idle'; }, 420); }
  /* 무방비 끝 = 몸 세움 · 다른 길로 약점 시간이 생겨도(늘림 등) 1.6초 뒤 무방비 모양 */
  $effect(() => { const w = weakLeft > 0; untrack(() => { if (!w && daze) { daze = false; rise = true; setTimeout(() => (rise = false), 300); } else if (w && !daze) { const tryIn = (n: number) => setTimeout(() => { if (!weak(S) || daze) return; if (shatterWait && n < 4) tryIn(n + 1); else dazeIn(); }, 1600); tryIn(0); } }); });
  const brokeN = $derived(S.cells.filter((c) => c.broken).length);
  /** 🛡 실드 생김 = 화면 가운데 큰 문구 · 진동 · 보스 웅크렸다 일어나며 포효 · 방패막 펼침 */
  // 🛡 📜 요청 #32 실드 생김 = 방패막 + 빈 방패 칸 먼저(0.3초) → 칸마다 차례로 그 속성 방패가 가운데 크게(3배) → 작아지며 제 칸으로 쏙 + 「팅」(한 음씩 올라감) + 계열 색 반짝
  //   → 다 합쳐지면 「🛡 실드! 약점 = …」 · 약 1.5초 · 전투 · 문제 풀이 안 멈춤 · 화면 아무 데나 누르면 바로 끝 모양
  let pendCells = $state<Set<number>>(new Set()), flies = $state<{ id: number; i: number; fam: Fam; x0: number; y0: number; dx: number; dy: number }[]>([]), flyN = 0, shT: ReturnType<typeof setTimeout>[] = [], flashCell = $state(-1);
  function ting(i: number) { if (!soundPref.sfx) return; const c = actx(); if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = 1046.5 * Math.pow(1.122, i); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.36); }
  function shieldDone() {
    shT.forEach(clearTimeout); shT = []; flies = []; pendCells = new Set(); removeEventListener('pointerdown', shieldDone, true);
    const wk = S.boss.weak.map((f) => FAM_NAME[f]).join(' · '); /* 📜 #117 이모지 속성 표시 없앰 */ big(`🛡 실드! 약점 = ${wk}`, 'shield');
  }
  function shieldUpFx() {
    try { navigator.vibrate?.(80); } catch { /* 무시 */ } sfx('holy-on', 0.8);
    const n = S.cells.length; pendCells = new Set(S.cells.map((_, i) => i)); flies = [];
    addEventListener('pointerdown', shieldDone, true);
    S.cells.forEach((c, i) => shT.push(setTimeout(() => {
      const st = stageEl, el = st?.querySelectorAll('[data-k="atb-cells"] .cell2')[i]; if (!st || !el) return;
      const R = rectIn(st), A = rectIn(el), x0 = R.width * 0.5, y0 = R.height * 0.42, dx = A.left + A.width / 2 - R.left - x0, dy = A.top + A.height / 2 - R.top - y0, id = ++flyN;
      flies = [...flies, { id, i, fam: c.fam, x0, y0, dx, dy }];
      shT.push(setTimeout(() => { flies = flies.filter((f) => f.id !== id); const p = new Set(pendCells); p.delete(i); pendCells = p; ting(i); flashCell = i; setTimeout(() => { if (flashCell === i) flashCell = -1; }, 260); }, 420));
    }, 300 + i * 220)));
    shT.push(setTimeout(shieldDone, 300 + n * 220 + 460));
    bossShield = true; setTimeout(() => (bossShield = false), 900); barrier = 'up';
    bossEl?.animate?.([{ scale: '1 1' }, { scale: '1.08 0.82', offset: 0.3 }, { scale: '0.94 1.12', offset: 0.6 }, { scale: '1 1' }], { duration: 800, easing: 'ease-out' });
  }
  /** ⚡ 충전 가득 (📜 요청 #13) = 공격 단추 안 동그라미 · 스킬 단추 빛 · 「가득! 스킬을 써요」 한 번 */
  // 🔊 📜 요청 #23 효과음 더하기 (있던 파일만) · 30명 교실 = 0.15초 안에 겹치면 하나만
  let lastSnd = 0;
  const snd = (k: string, v = 0.6) => { const t = Date.now(); if (t - lastSnd < 150) return; lastSnd = t; sfx(k, v); };
  const fullCh = $derived(!!meH && meH.ch >= T.charge.max);
  let wasFull = false, fullMsg = $state(0);
  $effect(() => { const f = fullCh; untrack(() => { if (f && !wasFull && me >= 0) { const t = Date.now(); fullMsg = t; setTimeout(() => { if (fullMsg === t) fullMsg = 0; }, 1600); snd('skill-unlock', 0.6); } wasFull = f; }); }); // 📜 요청 #31 ④ 단추 위 「스킬 쓸 수 있어요!」 한 번
  /** 🆘 위험 체력 (📜 요청 #18): 30% 아래(T.lowHp) = 체력 막대 · 숫자 빨갛게 깜박 + 머리 위 🆘 · 처음 내려갈 때 한 줄(친구) · 진동(나) · 힐러 💚 · 💖 부활 단추 반짝 */
  /** 😵 상태 그림 자리 (📜 요청 #40 ②) = 수면 · 속박(묶임) > 혼란 · 물결 · 어둠 · 냉기(느려짐) · 풀리면 사라짐 · 그림 오면 data-slot 자리에 바꿔 끼움 */
  const statusOf = (h: State['heroes'][number]): StatusLook | null => (h.down || S.end ? null : S.t < h.stunUntil && h.stunKind ? h.stunKind : S.t < h.slowUntil && h.slowKind ? (ATK_STATUS[h.slowKind] ?? null) : null);
  const isLow = (h: State['heroes'][number]) => !h.down && h.hp < h.s.maxHp * T.lowHp;
  const lowIds = $derived(S.heroes.filter(isLow).map((h) => h.id));
  /** 📜 #101 ⑦ · 덧 상황 강조 = 한 번에 하나 · 반응 막기 > 친구 체력 30% 아래 회복(응급붕대 · 힐러 💚 힐) > 부활 > 스킬 2(실드) */
  const emph = $derived.by((): SkillK | null => { if (!meH || meH.down) return null; const ok = (k: SkillK) => slots.some((x) => x.k === k && x.ok); if (reactNow && ok('role')) return 'role'; if (lowIds.length) { if (meH.s.role === 'healer' && ok('role')) return 'role'; if (ok('heal')) return 'heal'; } if (ok('revive')) return 'revive'; if (S.shieldUp && canBreak(S, me) && ok('tier4')) return 'tier4'; return null; });
  let wasLow = new Set<number>();
  $effect(() => { const now = new Set(lowIds); untrack(() => { for (const id of now) if (!wasLow.has(id)) { if (id === me) { try { navigator.vibrate?.([60, 40, 60]); } catch { /* 무시 */ } } else if (me >= 0) big(`🆘 ${S.heroes[id]!.s.name} 위험!`, 'sosmsg', 1300); if (me >= 0) snd('heart-break', 0.55); } wasLow = now; }); });
  /** ⚔ 약점 상성 = 보스 약점 계열 용사 (📜 요청 #12 ④) */
  const isWeak = (id: number) => { const h = S.heroes[id]; return !!h && S.boss.weak.includes(h.s.fam); };
  let stageEl = $state<HTMLElement>(), bossEl = $state<HTMLElement>(), boom = $state(false), gaugeFlash = $state(false);
  const heroEls: Record<number, HTMLElement> = {}, busy = new Set<number>();
  const setPose = (who: number, p: Pose | HPose) => { hpose = { ...hpose, [who]: p === 'idle' ? '' : (p as HPose) }; };
  /** ⚔ 용사가 몬스터 앞까지 달려가 치고 제자리로 (레이드 attack · 원거리 = 제자리 탄) · 맞는 순간 = 숫자 · 몬스터 아픔 */
  function playAtk(e: Extract<Ev, { k: 'atk' | 'skill' | 'role' }>) {
    const h = S.heroes[e.who]; if (!h) return;
    const d = (e as { dmg?: number }).dmg ?? 0, isSk = e.k === 'skill', ult = isSk && e.kind === 'awk', big = isSk && e.kind !== 'equip', miss = e.k === 'atk' && e.timing === 'miss', crit = e.k === 'atk' && e.timing === 'crit';
    const fk = fit(h.s.hero, skIdOf(e.who, e.k === 'skill' ? e.kind : undefined) || 'flame'); let hit = false, shown = 0; // 📜 #82 그 스킬 그림
    // 👹 📜 요청 #38 · #42 = 피해 숫자 단계(보통 흰 · 치명 노랑 · 약점 빨강 · 스킬 크게 · 각성 금) · 여러 타 = 하나씩 + 마지막 「합계」 · 내 것 2배 · 친구 0.7배 옅게
    const mine = e.who === me, wk = weak(S), tier = miss ? 'miss' : ult ? 'ult' : isSk ? 'sk' : crit ? 'crit' : wk ? 'weak' : 'norm', wkFam = wk && S.boss.weak.includes(h.s.fam); // 📜 요청 #50 B5 약점 계열로 약점 시간에
    const onHit = (info?: { k: number; n: number }) => {
      if (!info && hit) return; // 끝(finally) 한 번 더 = 이미 다 띄웠으면 그만
      const n = Math.max(1, info?.n ?? 1), k = info?.k ?? n - 1, bx = open ? 86 : 72, x = bx + (Math.random() - 0.5) * 6, y = 34 - k * 3;
      if (!miss && d) { const part = k === n - 1 ? d - shown : Math.round(d / n); shown += part; pop(x, y, `${tier === 'crit' && n === 1 ? '💥 치명! ' : ''}${tier === 'weak' ? '약점! ' : ''}−${part}`, `dmg ${tier} ${mine ? 'me' : 'fr'}${wk ? ' x2' : ''}`, mine ? 900 : 600); }
      if (k < n - 1) { burstBits(isSk || crit ? 2 : 1); return; }
      if (hit) return; hit = true;
      if (miss) pop(x, 36, '빗나감', `dmg miss ${mine ? 'me' : 'fr'}`, mine ? 900 : 600);
      else if (n > 1 && d) setTimeout(() => pop(bx, 26, `합계 −${d}`, `dmg sum ${tier} ${mine ? 'me' : 'fr'}`, mine ? 1100 : 700), 120);
      if (d) { bossPose = 'hit'; setTimeout(() => (bossPose = S.end?.win ? 'down' : 'idle'), 420); burstBits(isSk || crit ? 2 : 1); if (isSk || crit || wkFam) bossReel(wkFam); }
      if (d && wkFam) { pop(bx, 18, '약점!', `weakbig ${mine ? 'me' : 'fr'}`, mine ? 1000 : 700); const t = Date.now(); weakFx = { fam: h.s.fam, n: t }; setTimeout(() => { if (weakFx?.n === t) weakFx = null; }, 650); }
    };
    const box = heroEls[e.who];
    if (!stageEl || !bossEl || !box || busy.has(e.who)) { onHit(); return; }
    busy.add(e.who);
    void fxAttack(stageEl, { calm: true, cutHost: stageEl /* 📜 #152 각성 컷인 = 가로 전투 상자 안 */, heroBox: box, monBox: bossEl, hero: ult ? lookOfStats(h.s) : h.s.hero, ultimate: ult /* 📜 #82 각성 = 각성 필살기 그림(awkfx · 없으면 큰 폭발) */, fx: fk, miss, finish: isSk || crit || e.k === 'role', hits: big ? 3 : isSk ? 2 : 1, mult: ult ? 1.8 : big ? 1.5 : isSk ? 1.25 : crit ? 1.15 : 1, noDmg: true, vol: me < 0 || e.who === me ? 1 : 0.45, rest: 'idle', pose: (p) => setPose(e.who, p), onHit })
      .catch(() => {}).finally(() => { busy.delete(e.who); onHit(); setPose(e.who, 'idle'); });
  }
  /** 💥 몬스터 파편 (📜 요청 #38 ⑥) = 그 몬스터 맞는 그림 종류(mhitOf) 짝 색 · 모양 · 4 ~ 6개 0.4초 · 큰 공격 2배 · 저사양(코어 4 이하) · 움직임 줄이기 = 3개 */
  /** 💥 파편 = 공용 hitBits (📜 #38 ⑥ · #54 레이드와 같은 조각) */
  function burstBits(mul = 1) { const st = stageEl, b = bossEl; if (!st || !b) return; const R = rectIn(st), B = rectIn(b); hitBits(st, B.left + B.width * 0.42 - R.left, B.top + B.height * 0.45 - R.top, mhitOf(S.boss.sprite), mul); }
  /** 👹 큰 공격 = 보스가 뒤로 더 밀리며 비틀 (기울기 −6° → 0 · 📜 요청 #38 ④) */
  let weakFx = $state<{ fam: Fam; n: number } | null>(null);
  const bossReel = (strong = false) => hitReel(bossEl ?? null, strong, Wd * 0.03); // 공용 (#54)
  // 🪨 체력 75 · 50 · 25% 를 넘는 순간 = 크게 휘청 + 「쿵」 + 몸에 금 한 단계 (📜 요청 #38 ⑤ · 금 = 보스 몸 모양 안에서만 · 분노보다 먼저)
  let crackLv = $state(0), lastRatio = 1;
  $effect(() => { const hp = S.bossHp, mx = S.bossMax, r = mx ? hp / mx : 1; untrack(() => { const lv = crackStep(crackLv, hp, mx); if (lv != null && r < lastRatio) { crackLv = lv; if (claim(1, 400, 'crack')) crackShake(bossEl ?? null, Math.round(Wd * 0.02)); sfx('dummy-hit', 0.8); } /* 📜 #76 쿵 = 보스만 흔들 (화면 흔들림 없음) */ lastRatio = r; }); }); // 공용 crackStep · crackShake (#54)
  /** 💥 광역이 터짐 = 용사 줄 가운데서 붉은 충격파 (레이드 필살기 충격파 .ult-ring 을 붉게) */
  function ring() {
    const st = stageEl; if (!st) return; const R = rectIn(st), x = R.width * (open ? 0.17 : 0.25), y = R.height * 0.6, d = R.width * 0.9;
    const el = document.createElement('i'); el.className = 'ult-ring'; el.style.cssText = `left:${x}px;top:${y}px;width:${d}px;height:${d}px;--c:#ff3a1a`; st.appendChild(el); setTimeout(() => el.remove(), 650);
  }
  /** 💢 용사가 맞음 = 맞음 자세 · 붉게 번쩍 (👹 「맞는 그림」 10종이 오면 .hitpic 자리에 겹침) */
  /** 🎨 한 번 도는 그림 (📜 fx 조각 · 관통 · 감전 · 약점 · 축복 · 순풍 · 엄호 · 끊기) · x · y = 무대 % */
  let fxs = $state<{ id: number; name: string; x: number; y: number; w: number; ms: number }[]>([]), fxN = 0;
  function spawnFx(name: string, x: number, y: number, w = 96, ms = 650) { const id = ++fxN; fxs = [...fxs, { id, name, x, y, w, ms }]; setTimeout(() => (fxs = fxs.filter((f) => f.id !== id)), ms + 250); }
  const heroMid = (id: number) => { const p = posOf(id); return { x: p.x, y: p.y - ((base * p.s * 64 * 0.5) / Math.max(1, H)) * 100 }; };
  const bossMid = () => ({ x: open ? 86 : 73, y: 74 - ((bossSize * 0.5) / Math.max(1, H)) * 100 });
  let healOn = $state<Record<number, number>>({});
  function heal1(id: number) { const t = Date.now(); healOn = { ...healOn, [id]: t }; setTimeout(() => { if (healOn[id] === t) healOn = { ...healOn, [id]: 0 }; }, 600); } /* 💚 초록 반짝 */
  function hurt(id: number) { hurtOn = { ...hurtOn, [id]: true }; if (!busy.has(id)) setPose(id, 'hit'); setTimeout(() => { hurtOn = { ...hurtOn, [id]: false }; if (!busy.has(id) && !S.heroes[id]?.down) setPose(id, 'idle'); }, 450); }
  /** ✨ 채점이 끝나면 = 카드 자리에서 에너지 구슬이 내 충전 칸으로 날아가 차오름 (Y8) */
  function flyOrb(gold = true, from: { x: number; y: number } | null = null, to: 'orbs' | 'me' = 'orbs', cb?: () => void, half = false) {
    const st = stageEl, a = st?.querySelector('.card') ?? st?.querySelector('[data-k="atb-boss"]'), b = to === 'me' ? (heroEls[me] ?? null) : st?.querySelector('[data-k="atb-orbs"]') ?? st?.querySelector('[data-k="atb-attack"]'); if (!st || (!a && !from) || !b) { cb?.(); return; }
    const R = rectIn(st), B = rectIn(b), A = a ? rectIn(a) : null;
    const x0 = from ? from.x : A!.left + A!.width / 2 - R.left, y0 = from ? from.y : A!.top + A!.height / 2 - R.top, dx = B.left + B.width / 2 - R.left - x0, dy = B.top + B.height * (to === 'me' ? 0.4 : 0.5) - R.top - y0;
    const el = document.createElement('i'); el.className = (gold ? 'atb-orb g' : 'atb-orb') + (half ? ' half' : ''); el.style.left = `${x0}px`; el.style.top = `${y0}px`; st.appendChild(el);
    const fin = () => { el.remove(); burst(x0 + dx, y0 + dy, to === 'me'); if (!cb) sfx(gold ? 'star-bonus' : 'energy-card', 0.55); cb?.(); gaugeFlash = true; setTimeout(() => (gaugeFlash = false), 450); };
    if (!el.animate) { fin(); return; }
    const an = el.animate([{ transform: 'translate(-50%, -50%) scale(0.5)', opacity: 0.6 }, { transform: `translate(calc(-50% + ${dx * 0.45}px), calc(-50% + ${dy * 0.45 - 90}px)) scale(1.3)`, opacity: 1, offset: 0.45 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.6)`, opacity: 1 }], { duration: 620, easing: 'ease-in' });
    an.onfinish = fin;
  }
  /** 💥 흡수 터짐 (구슬이 닿은 자리 · 넘침 = 금빛) */
  function burst(x: number, y: number, gold: boolean) { const st = stageEl; if (!st) return; const el = document.createElement('i'); el.className = gold ? 'atb-burst g' : 'atb-burst'; el.style.left = `${x}px`; el.style.top = `${y}px`; st.appendChild(el); setTimeout(() => el.remove(), 480); }
  const pop = (x: number, y: number, t: string, cls: string, ms = 1100) => { const id = ++pk; pops = [...pops.slice(-12), { id, x, y, t, cls }]; setTimeout(() => (pops = pops.filter((p) => p.id !== id)), ms); };
  $effect(() => { const n = S.evN; untrack(() => { if (n < seen) seen = 0; for (const e of S.ev) if ((e.n ?? 0) > seen) handle(e); seen = n; }); });
  function handle(e: Ev) {
    const bx = open ? 86 : 72;
    if (e.k === 'down') bigShake(8, 400, 'shake-down'); // 📜 #76 쓰러짐 = 큰 일
    if (e.k === 'atk' || e.k === 'skill' || (e.k === 'role' && e.dmg)) {
      // ⚡ 스킬 = 컷인(필살기 1.7초 · 내 스킬 0.9초) 뒤 큰 이펙트
      // 💠 스킬 = 컷인(각성 1.7초 · 4레벨 1.1초 · 내 장착 0.9초) 뒤 큰 이펙트
      const bigSk = e.k === 'skill' && !e.auto && (e.kind === 'tier4' || e.kind === 'awk'), /* 📜 #102 ⑤ 컷인 = 스킬 2 · 각성만 (스킬 1 · 넘침 자동 = 없음) */ ms = e.k === 'skill' ? (e.kind === 'awk' ? 1700 : e.kind === 'tier4' ? 1100 : 900) : 0;
      if (e.k === 'skill' && bigSk) { const sid = skIdOf(e.who, e.kind), nm = e.kind === 'awk' ? (sid ? `각성 ${skillName(sid)}` : '각성') : sid ? skillName(sid) : '스킬', c = { who: e.who, awk: e.kind === 'awk', name: nm, short: e.kind === 'equip', line: `${whoOf(e.who)}의 ${e.kind === 'awk' ? '✨' : skIc(e.who, e.kind)} ${nm}!` }; const cn = ++cutN; claim(4, ms, 'cutin'); cut = c; setTimeout(() => { if (cutN === cn) cut = null; }, ms); sfx(e.kind === 'awk' ? 'true-ult' : 'special', 0.8); }
      if (e.k === 'skill' && e.auto && e.who === me) pop(posOf(me).x, posOf(me).y - 30, `${whoOf(me)} 자동 스킬!`, 'role', 1000); // 📜 요청 #13 · #79 ③ 작은 글만
      if (e.k === 'atk' && e.auto && e.who === me) { const t = Date.now(); autoTag = t; setTimeout(() => { if (autoTag === t) autoTag = 0; }, 1100); }
      if (bigSk) setTimeout(() => playAtk(e as Extract<Ev, { k: 'skill' }>), ms - 200); else playAtk(e as Extract<Ev, { k: 'atk' | 'skill' | 'role' }>);
    } else if (e.k === 'shield') shieldHit(e);
    else if (e.k === 'boss') {
      if (barrierArmed) { barrierArmed = false; setTimeout(() => domeBlock('barrier'), 230); } // 🎵 서포터 결계로 막은 광역 = 돔 파문
      // 👹 몬스터 공격 = 앞으로 덮침 → 맞음(용사 붉게 · 맞음 자세) · 광역 = 화면 크게 흔들림 + 붉은 번쩍 · 내가 맞음 = 문제 카드 흔들 + 잠금
      bossPose = 'attack'; setTimeout(() => (bossPose = 'idle'), 600);
      bossEl?.animate?.([{ translate: '0 0' }, { translate: `${-Math.round(Wd * 0.06)}px 6px`, offset: 0.4 }, { translate: '0 0' }], { duration: 520, easing: 'ease-out' });
      setTimeout(() => {
        // 👹 몬스터 맞는 그림 (📜 요청 #27 · 레이드 #26 과 같은 함수 mhitOf · MonHit) = 보스 몸짓 → 맞는 용사 위 6칸 0.42초 · 광역 = 모두 동시에 · 게시판 보스 = 1.5배
        const kind = atkHitOf(e.kind, S.boss.sprite), mk = ++mhN; /* 📜 요청 #40 ① 공격 종류 먼저 (ATK_HIT) · 없으면 보스 짝 */ mhit = { k: mk, kind, to: [...e.to] }; setTimeout(() => { if (mhit?.k === mk) mhit = null; }, MHIT.ms + 40);
        e.to.forEach((id, i) => { pop(posOf(id).x, posOf(id).y - 22, `−${e.dmg[i]}`, e.aoe ? 'hurt big' : 'hurt'); hurt(id); });
        const spc = !!e.kind && ATK_SPECIAL.has(e.kind); /* 📜 #76 흔들림 = 보스 특수만 · 광역 번쩍 = 한 번에 하나 · 1초 3번 이하 */
        if (spc && e.to.length) bigShake(e.aoe ? 10 : 6, 480, 'shake-special');
        if (e.aoe) { if (claim(1, 620, 'aoe-boom') && canFlash('aoe-boom')) { boom = true; setTimeout(() => (boom = false), 620); } ring(); sfx('smash', 0.9); try { navigator.vibrate?.([50, 30, 90]); } catch { /* 무시 */ } }
        else sfx('hurt', 0.6);
        { const i = e.to.indexOf(me); if (me >= 0 && i >= 0 && canFlash('hit-flash')) hflash = { n: Date.now(), a: flashA(e.dmg[i] ?? 0, S.heroes[me]!.s.maxHp) }; } // 🛡 요청 #39 ① 내가 맞음 = 가장자리 붉게 번쩍(피해 비율만큼)
        if (me >= 0 && e.to.includes(me) && !S.heroes[me]?.down) { lockUntil = Date.now() + T.hitLockMs; lockLeft = Math.ceil((lockUntil - Date.now()) / 1000); lockTag = `💥 ${e.atk || (e.aoe ? '광역' : '공격')}!`; }
      }, 230);
    }
    else if (e.k === 'role' && e.role === 'healer') { // 💚 큰 힐 · 구조 (요청 #46)
      if (e.to != null) { pop(posOf(e.to).x, posOf(e.to).y - 24, `💚 +${e.v ?? 0}`, 'heal big'); heal1(e.to); }
      snd('heart-up', 0.7);
      if (e.rescue && e.to != null) { if (e.who === me && claim(3, 900, 'rescue')) eyeCut(me, '#2faa5a', `${whoOf(me)}의 💚 구조!`, 'RESCUE!', 700); else big(`💚 ${whoOf(e.who)}의 구조!`, 'note', 1300); if (e.to === me) setTimeout(() => big(`💚 ${name(e.who)}가 살려 줬어요`, 'note', 1600), 900); }
    }
    else if (e.k === 'role') { pop(e.to != null ? posOf(e.to).x : 20, 30, ROLE_SKILL[e.role], 'role'); }
    else if (e.k === 'heal') { // 🩹 응급붕대 · 💚 힐러 일반 공격 = 팀 모두 5% (작게)
      if (e.kind === 'aid' && e.to != null) { pop(posOf(e.to).x, posOf(e.to).y - 24, `🩹 +${e.v}`, 'heal'); heal1(e.to); snd('heart-up', 0.5); }
      else for (const h of S.heroes) if (!h.down) { pop(posOf(h.id).x, posOf(h.id).y - 18, `+${Math.round(h.s.maxHp * T.role.healer.atkHeal)}`, 'heal sm'); heal1(h.id); }
    }
    else if (e.k === 'ask') { if (meH?.gd && e.who !== me) { big(`💡 ${name(e.who)} 도와줘!`, 'role', 1400); try { navigator.vibrate?.([40, 30, 40]); } catch { /* 무시 */ } snd('holy-on', 0.45); } else if (e.who === me) pop(posOf(me).x, posOf(me).y - 24, '💡 도와줘!', 'role'); }
    else if (e.k === 'aid') { const p = posOf(e.to); if (e.ok == null) { pop(posOf(e.who).x, posOf(e.who).y - 24, '💡 힌트 보냄', 'role'); if (e.to === me) big(`🛡 ${name(e.who)}가 힌트를 보냈어요`, 'weak', 1400); } else if (e.ok) { pop(p.x, p.y - 30, '🤝 구조 성공!', 'heal'); if (e.who === me || e.to === me) big('🤝 구조 성공!', 'weak', 1400); sfx('heal', 0.6); } }
    else if (e.k === 'cap') { if (e.at === 'warn') { const n = Date.now(); bossSay = { t: bossLine(S.boss.no, 'flee') ?? FLEE_LINE, k: 'flee', n }; setTimeout(() => { if (bossSay?.n === n) bossSay = null; }, 4000); sfx('mon-appear', 0.5); } else { big(`⏳ 1분 뒤 ${S.boss.name}${iga(S.boss.name)} 도망쳐요!`, 'note', 2200); sfx('mon-appear', 0.7); } } /* 💨 #108 7:00 = 보스 말풍선 · 9:00 = 도망 예고 */
    else if (e.k === 'revive') { pop(posOf(e.to).x, posOf(e.to).y - 24, '부활!', 'role'); snd('heart-up', 0.75); } // 📜 #92 팀 부활 횟수 없음 → 💖 n → m 판 없앰
    else if (e.k === 'shieldUp') { shieldUpFx(); shieldSwap(); }
    else if (e.k === 'aura') { const n = Date.now(); holyFx = { who: e.who, n }; holyAt = n; holyUntil = S.t + e.stone; if (canFlash('holy')) { sflash = n; setTimeout(() => { if (sflash === n) sflash = 0; }, 160); } /* 📜 #131 ② 하얀 번쩍 0.15초 */ barrierFx = n; setTimeout(() => { if (holyFx?.n === n) holyFx = null; }, 1300); setTimeout(() => { if (barrierFx === n) barrierFx = 0; }, 2400); big(`🛡 홀리 방패! ${whoOf(e.who)} · 보스 ${e.stone}초 굳음`, 'weak', 1800); sfx('holy-on', 0.8); } /* 📜 #102 ⑥ 자동 홀리 = 반구 + 방패 한 번 + 위 띠 */
    else if (e.k === 'react') { { const EN = e.how === 'cover' ? '🛡 GUARD!' : e.how === 'barrier' ? '🎵 CHEER!' : '⚔ BREAK!', KO = e.how === 'cover' ? '막았다!' : e.how === 'barrier' ? '격려!' : '끊었다!', col = ROLE_COL[S.heroes[e.who]!.s.role] ?? '#fff'; const KN = e.how === 'cover' ? '🛡 막기' : e.how === 'barrier' ? '🎵 결계' : '⚔ 끊기'; void EN; void col; pop(posOf(e.who).x, posOf(e.who).y - 40, `${whoOf(e.who)}의 ${KN}!`, 'role'); if (e.who === me) { slowmo(300); sfx('block', 1); } } /* 📜 #102 ⑤ 역할 반응 = 그 자리 연출(막기 호 · 끊기 번쩍) · 눈빛 컷인 없음 */ /* 📜 #80 누구의 무슨 기술 */ /* 👁 요청 #50 덧 카운터 성공 */ if (e.how === 'cover' && e.to != null) { const m = heroMid(e.to); spawnFx('rage-cover', m.x, m.y, 110, 700); } else if (e.how === 'cut') { const bm = bossMid(); spawnFx('rage-interrupt', bm.x, bm.y, Math.round(bossSize * 0.8), 650); } blockFx(e.how === 'cut' ? [] : [...(S.target ?? [])]); const t = e.how === 'cover' ? '🛡 막았다!' : e.how === 'barrier' ? '🎵 결계!' : '⚔ 끊었다!'; pop(posOf(e.who).x, posOf(e.who).y - 26, t, 'role'); if (e.who !== me) sfx(e.how === 'cut' ? 'smash' : 'block', 0.8); if (e.how === 'cut') { bossPose = 'hit'; setTimeout(() => (bossPose = 'idle'), 500); } if (e.how === 'barrier') { barrierFx = Date.now(); setTimeout(() => (barrierFx = 0), 4200); } }
    else if (e.k === 'fam') { // 🌈 계열 덧효과 (요청 #36) · 작게 0.8초
      const B0 = { x: bx + (open ? 0 : 4), y: 40 };
      { const bm = bossMid(), W2 = Math.round(bossSize * 0.7), FXN: Record<string, string> = { pierce: 'st-pierce', burn: 'st-burn', freeze: 'st-freeze', expose: 'st-weak', shock: 'st-shock', curse: 'st-curse' }; if (FXN[e.fx] && !e.tick) spawnFx(FXN[e.fx]!, bm.x, bm.y, W2, e.fx === 'pierce' ? 520 : 800); if (e.fx === 'bless' && e.to != null) { const m = heroMid(e.to); spawnFx('st-bless', m.x, m.y, 90, 800); } if (e.fx === 'gust') { const m = heroMid(e.who); spawnFx('st-wind', m.x, m.y, 90, 800); } } // 🎨 그림 = 덧효과 조각
      if (e.fx === 'pierce') pop(B0.x, B0.y, '관통!', 'fam');
      else if (e.fx === 'burn') pop(B0.x + 3, B0.y + 6, e.tick ? `🔥 −${e.v}` : '🔥 화상!', 'fam');
      else if (e.fx === 'freeze') { pop(B0.x, B0.y, '🧊 얼림!', 'fam'); bossFrost = Date.now(); setTimeout(() => (bossFrost = 0), 1600); }
      else if (e.fx === 'expose') pop(B0.x, B0.y, '약점 노출!', 'fam');
      else if (e.fx === 'bless' && e.to != null) pop(posOf(e.to).x, posOf(e.to).y - 24, '✨ 축복! +5', 'fam');
      else if (e.fx === 'shock') { pop(B0.x, B0.y, '감전!', 'fam'); bossFrost = Date.now(); setTimeout(() => (bossFrost = 0), 900); }
      else if (e.fx === 'gust') pop(posOf(e.who).x, posOf(e.who).y - 26, '🌪 순풍! ATB +30%', 'fam');
      else if (e.fx === 'curse') { pop(B0.x, B0.y, '🌑 저주!', 'fam'); bossCurse = Date.now(); setTimeout(() => (bossCurse = 0), 3000); }
    }
    else if (e.k === 'rage') { // 👹 분노 (요청 #37)
      if (e.on === 'rage') { say('rage', 2800, 900); setTimeout(() => { const wait = Math.max(0, ovUntil - Date.now()); setTimeout(() => { claim(2, 1600, 'rage-in'); big('👹 분노!', 'rage', 1600); sfx('mon-appear-boss', 0.9); bigShake(12, 700, 'shake-rage'); if (canFlash('rage-burst')) { rageBurst = Date.now(); setTimeout(() => (rageBurst = 0), 900); } }, wait); }, 450); /* 📜 #76 분노 = 들어갈 때 한 번 세게(붉은 화면) · 그다음 가장자리만 옅게 · 컷인 중이면 끝난 뒤 */ /* 금 연출(#38)이 먼저 · 분노가 뒤 */ try { navigator.vibrate?.([80, 40, 120]); } catch { /* 무시 */ } bossPose = 'attack'; setTimeout(() => (bossPose = 'idle'), 700); }
      else if (e.on === 'calm') { big('😮‍💨 진정!', 'note', 1400); sfx('heart-up', 0.6); bossPose = 'hit'; setTimeout(() => (bossPose = 'idle'), 800); }
      else if (e.on === 'calmEnd') { big('👹 다시 분노!', 'rage', 1100); sfx('mon-appear-boss', 0.6); }
      else if (e.on === 'perf') pop(bx, 52, `😮‍💨 진정 ${e.n}/${RAGE.calmPerfect}`, 'fam');
    }
    else if (e.k === 'sig' && e.what === 'healNow') { if (meH?.s.role === 'healer' && !meH.down) { const t = Date.now(); healNowT = t; setTimeout(() => { if (healNowT === t) healNowT = 0; }, 3500); } }
    else if (e.k === 'guard') { domeBlock('aura'); barrierArmed = false; sfx('block', 0.9); bossPose = 'attack'; setTimeout(() => (bossPose = 'idle'), 500); }
    else if (e.k === 'charge' && e.who !== me) pop(posOf(e.who).x, posOf(e.who).y - 26, `구슬 +${halfTxt(e.add)}`, 'role');
    else if (e.k === 'sig') {
      if (e.what === 'breathHeal') pop(bx, 30, `+${e.v} 회복`, 'heal');
      else if (e.what === 'breathCut') pop(bx, 26, '숨 끊음!', 'shield');
      else if (e.what === 'reflect' && e.who != null) pop(posOf(e.who).x, posOf(e.who).y - 22, `−${e.v} 반사`, 'hurt');
      else if (e.what === 'unbind' && e.who != null) pop(posOf(e.who).x, posOf(e.who).y - 24, '풀림!', 'role');
      else if (e.what === 'mirrorOn') pop(bx, 26, '🪞 거울빛', 'shield');
      // 📜 요청 #57 v4 대표 행동
      else if (e.what === 'contra') pop(bx, 24, `💥 모순! −${e.v}`, 'crit', 1500);
      else if (e.what === 'reverseBack') pop(bx, 24, `↩ 거꾸로! −${e.v}`, 'crit', 1500);
      else if (e.what === 'chain' && e.who != null) pop(posOf(e.who).x, posOf(e.who).y - 26, `⛓ 사슬 −${e.v}`, 'role');
      else if (e.what === 'refreeze') pop(bx, 26, '🧊 얼음 갑옷 다시!', 'shield', 1500);
      else if (e.what === 'retarget' && e.who != null) pop(posOf(e.who).x, posOf(e.who).y - 30, '👀 표적 바뀜!', 'hurt');
    }
    else if (e.k === 'end' && e.win) bossPose = 'down';
    else if (e.k === 'end' && !e.win) { snd('game-no', 0.7); if (e.why === '후퇴') { fleeing = true; sfx('mon-appear', 0.6); } } /* 💨 #108 10:00 = 오른쪽으로 달려 나감 + 연기 */ // 이김 = 승리 곡(#21)이 소리
  }

  // ── 자리 (원근 한 줄 · 내 용사 = 맨 앞 · 맨 아래 · 가장 크게) ──
  const order = $derived(me >= 0 ? [me, ...S.heroes.map((h) => h.id).filter((i) => i !== me)] : S.heroes.map((h) => h.id));
  // 📜 요청 #15 = 오라 · 날개 · 이름표가 이웃과 안 겹치게 간격(가로 11% · 이름표 84px) · 그리는 순서 = 뒤 → 앞(z) · 원근 100 → 70%
  // 📜 요청 #24 ① = 처음부터 문제 카드 자리(26.5 ~ 73.5%)를 비운 자리 · 크기 고정 · 카드가 열려도 용사는 안 움직임(맨 뒤 용사 일부 가려져도 됨) · 몬스터만 움직임
  /** 🦶 용사 자리 = 발밑(그림 아래 끝 실제 픽셀 · #121 nd) 기준 · 📜 요청 #45 처음엔 모두 땅 위: 배경 12종 땅이 시작되는 줄(약 52 ~ 55%) 아래로만 · 안쪽 = 조금 작게 · 이름표 안 겹치게 가로 간격 · 맨 앞(아래) = 나 */
  /** 📜 #102 ③ 지그재그(앞뒤 엇갈림 · 서로 안 겹침) · 왼쪽 아래 · 맨 앞 오른쪽 = 나 · 같은 크기 (시안 x 8 · 19.5 · 31 · 42.5% · 발 73 / 81.5%) */
  const ROWV = [{ x: 42.5, y: 74, s: 0.76 }, { x: 31, y: 66, s: 0.76 }, { x: 19.5, y: 74, s: 0.76 }, { x: 8, y: 66, s: 0.76 }]; /* 발 = 이름표가 단추 줄 위에 남게 */
  /** 카드 열림 = 왼쪽 칸(55%) 안 2 × 2 · 작게 (시안 = 앞줄 나 · 뒷줄 둘) */
  const OPEN2 = [{ x: 19.3, y: 76 }, { x: 7.7, y: 70 }, { x: 17, y: 54 }, { x: 5.5, y: 48 }];
  const posOf = (id: number) => { const k = Math.max(0, order.indexOf(id)), r = ROWV[k] ?? ROWV[0]!, o = OPEN2[k]; return open && o ? { x: o.x, y: o.y, s: 0.5 } : r; };
  const base = $derived(Math.max(1, (H * 0.27) / 64)); // 맨 앞 용사 키 = 화면 높이 27%
  // 🛡 📜 요청 #76 ③ 결계 돔 = 오라 방패(S.guard) · 서포터 결계(반응 막기) 가 걸린 동안 파티 전체를 덮는 반투명 돔 하나 · 막는 순간 파문 + 「🛡 결계로 막음!」 → 조각
  const domeKind = $derived<'' | 'aura' | 'barrier'>(S.end ? '' : S.guard || S.t < holyUntil ? 'aura' : S.blocked?.how === 'barrier' ? 'barrier' : '');
  let domeFx = $state<{ k: 'aura' | 'barrier'; n: number } | null>(null), barrierArmed = false;
  $effect(() => { if (domeKind === 'barrier') barrierArmed = true; });
  function domeBlock(k: 'aura' | 'barrier') { const wait = k === 'aura' ? Math.max(0, holyAt + 650 - Date.now()) : 0; if (wait) { setTimeout(() => domeBlock(k), wait); return; } /* 📜 #146 반구가 다 펼쳐진 뒤 막는 불꽃 */ const n = Date.now(); domeFx = { k, n }; big(k === 'aura' ? '🛡 홀리 방패로 막음!' : '🎵 격려! 피해 −30%', 'note', 1300); setTimeout(() => { if (domeFx?.n === n) domeFx = null; }, 1000); }
  /* 🛡 📜 #146 덧: 반구 자리 = 실제 용사 그림 상자(화면에 그려진 몸 · 돌린 화면 rectIn)로 잼 → 기기 · 화면 높이가 달라도 파티를 덮음 (어림 계산은 첫 프레임 대신만) */
  let domeReal = $state<{ x0: number; w: number; y0: number; h: number } | null>(null);
  $effect(() => { void S.t; const on = !!(domeKind || domeFx || aoeWarn); if (!on) { domeReal = null; return; } untrack(() => { const st = stageEl; if (!st) return; const R = rectIn(st); if (!R.width || !R.height) return; const bx = S.heroes.filter((h) => !h.down).map((h) => heroEls[h.id]).filter(Boolean).map((e) => rectIn(e!)); if (!bx.length) return; const l = Math.min(...bx.map((b) => b.left)), r = Math.max(...bx.map((b) => b.right)), t = Math.min(...bx.map((b) => b.top)), btm = Math.max(...bx.map((b) => b.bottom)); const px = (R.width * 0.03), py = (btm - t) * 0.18; const x0 = Math.max(0, ((l - px - R.left) / R.width) * 100), x1 = Math.min(100, ((r + px - R.left) / R.width) * 100), y0 = Math.max(0, ((t - py - R.top) / R.height) * 100), y1 = Math.min(100, ((btm + py * 0.4 - R.top) / R.height) * 100); domeReal = { x0: +x0.toFixed(2), w: +(x1 - x0).toFixed(2), y0: +y0.toFixed(2), h: +(y1 - y0).toFixed(2) }; }); });
  const domeBox = $derived.by(() => {
    if (domeReal) return domeReal;
    const ps = S.heroes.filter((h) => !h.down).map((h) => posOf(h.id)); if (!ps.length) return null;
    const hh = ((base * 0.84 * 64) / Math.max(1, H)) * 100, x0 = Math.min(...ps.map((p) => p.x)) - 8, x1 = Math.max(...ps.map((p) => p.x)) + 8, y1 = Math.max(...ps.map((p) => p.y)) + 3, y0 = Math.min(...ps.map((p) => p.y)) - hh - 8;
    return { x0: Math.max(0, x0), w: Math.min(100, x1) - Math.max(0, x0), y0: Math.max(0, y0), h: y1 - Math.max(0, y0) };
  });
  const bossSize = $derived(Math.round(H * (open ? 0.27 : 0.42))); // 📜 #102 ③ 사선 대치 = 접힘 보스 오른쪽 가운데 높이 · 열림 = 왼쪽 칸(55%) 안 오른쪽 위에 작게
  const BX = $derived(open ? '40.5%' : '74%'), BY = $derived(open ? '61.5%' : '66%');
  const stone = $derived(S.t < S.stoneUntil ? Math.ceil(S.stoneUntil - S.t) : 0);
  const C = 2 * Math.PI * 30; // 내 초상 고리 둘레 (r 30)
  const tele = $derived(S.target && !weak(S) ? Math.max(0, Math.ceil(bossEveryOf(S) - S.bossT)) : 0);
  const bossLeft = $derived(weak(S) ? 1 : Math.max(0, 1 - S.bossT / bossEveryOf(S)));
  // 👹 보스 ATB 게이지 (📜 요청 #7 ②): 체력바 바로 아래 · 차오름 · 예고(약 2초 전) = 붉게 깜빡 + 다음 공격 아이콘 · 이름 · 누구
  const ATK_IC: Record<string, string> = { basic: '💥', aoe: '⚠', smash: '💢', poison: '☠️', sleep: '💤', fire: '🔥', fire13: '🔥', fog: '🌊', tongue: '👅', ice: '🧊', confuse: '🌀', frost: '❄️', tail: '💥', dark: '🌑', darkHit: '🌑', mirror: '🪞', bind: '⛓', scale: '⚖️',
    pounce: '🐆', mace: '🔨', scaleAoe: '⚖️', swallow: '🐸', falseHyp: '🕯', steam: '♨️', hammer: '🔨', reverse: '↩', whip: '⛓', meteor: '☄️', breathAtk: '🫁' }; // 📜 #57 v4
  const upcoming = $derived(upcomingOf(S));
  const stoneG = $derived(S.t < S.stoneUntil ? Math.ceil(S.stoneUntil - S.t) : 0);
  const bossGauge = $derived.by(() => {
    if (S.end) return null;
    if (weak(S)) return { p: Math.max(0, Math.min(1, (S.weakUntil - S.t) / Math.max(dazeMax, S.weakUntil - S.t))), txt: `💢 무방비 ${Math.ceil(S.weakUntil - S.t)}초 · 공격 멈춤 · 피해 2배`, gold: true }; // 📜 #129 ③ 금색 줄이 줄어듦
    if (stoneG) return { p: Math.min(1, S.bossT / bossEveryOf(S)), txt: `석화 ${stoneG}초 · 공격 멈춤`, blue: true, ic: ART('ic4/stone') };
    const left = Math.max(0, Math.ceil(bossEveryOf(S) - S.bossT)), ic = ATK_IC[upcoming] ?? '💥', nm = ATK[upcoming as keyof typeof ATK] ? bossAtkName(S.boss, upcoming) : '공격';
    if (S.target) { const who = S.aoeNext ? '모두' : S.target.map((i) => name(i)).join(' · '); void who; void ic; return { p: S.bossT / bossEveryOf(S), txt: `${nm} · ${left}초`, hot: true }; } // 📜 #131 ⑤ 누구 · 종류 = 옆 예고 칸 아이콘
    return { p: S.bossT / bossEveryOf(S), txt: `다음 ${ic} ${nm} · ${left}초` };
  });
  const bossX = $derived(open ? 86 : 73), bossY = $derived(74 - (bossSize / 2 / Math.max(1, H)) * 100);
  const meAimed = $derived(me >= 0 && !!tele && !!S.target?.includes(me));
  let aimedOnce = false;
  $effect(() => { const a = meAimed; untrack(() => { if (a && !aimedOnce) { try { navigator.vibrate?.(40); } catch { /* 무시 */ } } aimedOnce = a; }); });
  const atkName = $derived(S.nextAtk ? bossAtkName(S.boss, S.nextAtk) : S.aoeNext ? '광역' : '공격');
  /** ⚠ 광역 예고 = 용사 줄 바닥이 붉게 깜빡 (📜 요청 #3 ⑤) */
  const aoeWarn = $derived(!!tele && S.aoeNext);
  let wasAim = false, wasAoe = false;
  $effect(() => { const a = meAimed, w = aoeWarn; untrack(() => { if (a && !wasAim) snd('focus', 0.6); else if (w && !wasAoe) snd('countdown', 0.5); wasAim = a; wasAoe = w; }); }); // ⚠ 나를 노려요 · 광역 예고 = 처음 뜰 때 한 번
  // 🛡 📜 요청 #39 용사 피격 긴장감 — A 내 화면 가장자리 (내 폰만) · B 맞기 직전 조준 원 3 · 2 · 1 · 쉭 · 막으면 챙
  const meRatio = $derived(meH && !meH.down && !S.end ? meH.hp / meH.s.maxHp : 1);
  const edge = $derived(me >= 0 ? edgeLv(meRatio) : 0);
  let hflash = $state<{ n: number; a: number } | null>(null), beatN = $state(0), rageBurst = $state(0);
  $effect(() => { const on = edge >= 3; if (!on) return; const go = () => { beatN++; heartbeat(0.35); vib(BEAT.buzz); }; untrack(go); const iv = setInterval(go, BEAT.every * 1000); return () => clearInterval(iv); }); // 💓 30% 아래 = 3초마다 쿵-쿵 + 진동 2번 · 회복 · 쓰러짐 · 끝 = 멈춤
  /** 예고 남은 시간 · 전체(4초) → 원 조임 · 3 · 2 · 1 */
  const aimT = $derived.by(() => {
    if (!tg || S.blocked || weak(S)) return null;
    if (S.target && S.nextAtk) { const warn = ATK[S.nextAtk]?.warn ?? T.telegraph; return { left: Math.max(0, bossEveryOf(S) - S.bossT), warn }; }
    if (S.breathWarn != null) return { left: Math.max(0, S.breathWarn + SIG.breath.warn - S.t), warn: SIG.breath.warn };
    return null;
  });
  const ringK = $derived(aimT ? Math.max(0, Math.min(1, aimT.left / aimT.warn)) : 0);
  const cntN = $derived(aimT && aimT.left > 0 && aimT.left <= COUNT_SEC ? Math.ceil(aimT.left) : 0);
  let lastCnt = 0, whooshKey = '', stopWhoosh: (() => void) | null = null, shatter = $state<{ n: number; ids: number[] } | null>(null);
  $effect(() => { const n = cntN, a = meAimed; untrack(() => { if (n && n !== lastCnt && a) vib(25); lastCnt = n; }); }); // 👆 나를 노리면 3 · 2 · 1 = 톡 · 톡 · 톡
  $effect(() => { const t = aimT, c = tg?.cls, k = `${S.bossN}|${S.breathWarn ?? ''}`; untrack(() => { if (t && c && t.left > 0 && t.left <= WHOOSH_SEC && whooshKey !== k) { whooshKey = k; stopWhoosh?.(); stopWhoosh = whoosh(c, t.left); } if (!t && stopWhoosh && S.blocked) { stopWhoosh(); stopWhoosh = null; } }); }); // 💨 마지막 1.5초 쉭 (광역 낮고 큼 · 단일 높고 날카로움 · 특수 웅웅)
  function blockFx(ids: number[]) { stopWhoosh?.(); stopWhoosh = null; vib(0); clang(0.5); if (!ids.length) return; const n = Date.now(); shatter = { n, ids }; setTimeout(() => { if (shatter?.n === n) shatter = null; }, 560); } // 🛡 막힘 = 원이 챙 깨짐 · 소리 · 진동 멈춤
  onDestroy(() => stopWhoosh?.());
  const tiltTxt = $derived(S.boss.tele === 'scale' && S.target ? (S.aoeNext ? '⚖ 수평 → 모두' : `⚖ ${S.tilt === 'L' ? '왼쪽' : '오른쪽'}으로 기욺 → ${S.heroes[S.target[0]!]?.s.name ?? ''}`) : '');
  const breathLeft = $derived(S.breathWarn != null ? Math.max(0, Math.ceil(S.breathWarn + SIG.breath.warn - S.t)) : 0);
  const mirrorLeft = $derived(S.t < S.mirrorUntil ? Math.ceil(S.mirrorUntil - S.t) : 0);
  // 📜 요청 #57 v4: 13 등호의 순간 남은 초 · 15 다음 차례 · 17 되돌릴 값 · 14 묶인 나 = 사슬 안내
  const eqLeft = $derived(S.boss.sig === 'eqMoment' && S.t < (S.eqUntil ?? 0) ? Math.ceil((S.eqUntil ?? 0) - S.t) : 0);
  const ordNext = $derived(S.target && !S.aoeNext ? null : orderNext(S));
  const revTxt = $derived(S.nextAtk === 'reverse' && S.target ? (S.revV ? `↩ 되돌리기 ${S.revV} → ${labels?.[S.target[0]!] ?? S.heroes[S.target[0]!]?.s.name ?? ''} · 딜러가 끊으면 보스가 맞아요` : '↩ 되돌릴 스킬 피해 없음') : '');
  const chainMe = $derived(S.boss.sig === 'chain' && me >= 0 && !!meH && meH.stunKind === 'bind' && S.t < meH.stunUntil);
  const armor = $derived(S.boss.sig === 'iceArmor' && S.cells.some((c) => !c.broken));
  const weakLeft = $derived(weak(S) ? Math.ceil(S.weakUntil - S.t) : 0);
  const pct = (a: number, b: number) => `${Math.max(0, Math.min(100, (a / Math.max(1, b)) * 100))}%`;
  const name = (id: number) => labels?.[id] ?? `${S.heroes[id]!.s.name}${id === me ? '(나)' : ''}`;
  /** 📜 #91 이름표 A = [속성 방패][역할] 이름 · 이름 4자 넘으면 줄임 · 용사 이름 글자 · 이모지 뺌 · 봇 = 「봇A」 (레벨 = 체력바 끝) */
  const tagName = (id: number) => { const l = labels?.[id]; const t = (l ? l.replace(/^🤖\s*모험가\s*/, '봇').replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').trim() : id === me ? '나' : S.heroes[id]!.s.name) || S.heroes[id]!.s.name; const bot = /\(봇\)$/.test(t), b = bot ? t.replace(/\(봇\)$/, '') : t, c = [...b].length > 4 ? [...b].slice(0, (bot ? 3 : 4)).join('') + '…' : b; return bot ? `${c}(봇)` : c; }; /* 🚪 #113 나간 자리 = 「○○(봇)」 꼬리는 남김 */
  // 🧪 화면 시험 고리 (봇 없이 내 차례 만들기)
  (globalThis as unknown as { __atb?: object }).__atb = { S: untrack(() => S), full: () => { if (meH) meH.atb = 1; }, charge: (n: number) => { if (meH) meH.ch = Math.min(T.charge.max, meH.ch + n); }, skip: () => finishGrade(), pause: (v: boolean) => (paused = v), solve: () => { if (!run) openQuiz(); const q = run ? questionsOf(L, run, seed)[run.k] : null; if (q) submit(answerOf(q)); }, miss: () => { if (!run) openQuiz(); const q = run ? questionsOf(L, run, seed)[run.k] : null; if (q) submit(wrongOf(q)); }, close: () => { open = false; }, win: () => debugWin(S), /* 🧪 손발 #1 e2e (trial55 · atb65 · cap200 · atb48) */ lock: () => { lockUntil = Date.now() + T.hitLockMs; lockLeft = 1; lockTag = '💥 시험!'; }, /** 📏 요청 #19 덧1 카드 폭 재기 = 원문항 · 판 · 소문항 바로 띄움 (소문항 수 돌려줌) */ show: (mid: string, ver: number, k: number) => { const r = startRun(mid, ver); const n = questionsOf(L, r, seed).length; run = { ...r, k: Math.min(k, n - 1) }; open = true; return n; }, origins: () => OS.map((o) => o.mid), every: () => bossEveryOf(S), fxlog: () => FXLOG.slice(), /* 🧪 #131 캡처 = 내 스킬 바로 */ use: (k: SkillK, to?: number) => useSkill(S, me, k, to), flash: (d: number) => { if (meH) hflash = { n: Date.now(), a: flashA(d, meH.s.maxHp) }; } };
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="stage" class:hstop onclick={tapEmpty} class:kstop={kill?.ph === 'stop'} class:kslow={kill?.ph === 'slow'} class:kclose={kill?.ph === 'close'} class:kcheer={kill?.ph === 'cheer'} style:--kx="{kill ? posOf(kill.who).x : 50}%" style:--ky="{kill ? posOf(kill.who).y - 12 : 50}%" class:capon={capOn} class:meet={phase === 'meet'} class:slowmo={!!slowOn} class:q={open} class:weak={weakLeft > 0} style:background-image="url({dungeonOf(bg || L.theme)})" data-k="atb-stage" style:--ui-orb0={fxCss('ui-orb-empty')} style:--ui-orb1={fxCss('ui-orb-full')} style:--ui-sk={fxCss('ui-skill-btn')} style:--ui-sk-rd={fxCss('ui-skill-btn-ready')} style:--ui-sk-on={fxCss('ui-skill-btn-open')} style:--u={U} style:--fx-orb={fxCss('charge-orb')} style:--fx-burst={fxCss('charge-burst')} style:--fx-ring={fxCss('charge-ring')} bind:this={stageEl}>
  <!-- ⚠ 광역 예고 = 용사 줄 바닥 붉게 깜빡 · 터질 때 붉은 번쩍 -->
  {#if aoeWarn && domeBox}<i class="tfloor" style:left="{domeBox.x0 - 2}%" style:width="{domeBox.w + 4}%" style:top="{domeBox.y0 + domeBox.h}%" style:--tl="url({TELE})" data-k="atb-aoe-floor" aria-hidden="true"></i>{/if}<!-- 🎨 📜 #148 💥 광역 = 파티 발밑 바닥 그림 -->
  <!-- 📜 요청 #24 ⑥ 빨간 점선 없앰 · 예고 = 보스 체력바 아래 한 줄 + 표적 발밑 -->
  {#if boom}<i class="boom" aria-hidden="true"></i>{/if}
  <!-- 🚪 #113 ‹ = 왼쪽 맨 위 · 확인 창 → 나가기 -->
  {#if onleave && !S.end}<button type="button" class="leaveb" data-k="atb-leave" aria-label="전투에서 나가기" onclick={() => (leaveAsk = true)}>‹</button>{/if}
  {#if leaveAsk && onleave}<div class="leavebg" role="dialog" aria-modal="true" aria-label="전투에서 나가기" data-k="atb-leave-ask"><div class="leavebox"><b>전투에서 나갈까요?</b><p>{leaveSolo ? '혼자 판은 여기서 끝나요 (벌 없음)' : '내 용사는 봇이 이어서 싸워요'}<br />맞힌 문제 몫 💎은 받아요</p><div class="lbtn"><button type="button" class="go" data-k="atb-leave-go" onclick={() => { leaveAsk = false; onleave?.(); }}>나가기</button><button type="button" class="stay" data-k="atb-leave-stay" onclick={() => (leaveAsk = false)}>계속 싸우기</button></div></div></div>{/if}
  <!-- ⚙ = 오른쪽 맨 위 고정 (📜 요청 #24 ①) · 배경음 · 효과음 · 팀 부활 = 평소 숨김(쓸 때만 💖 깨지며 3 → 2 · ⑤) -->
  <div class="tr"><button type="button" class="gear" data-k="atb-gear" aria-label="설정" aria-expanded={gearOpen} onclick={() => { gearOpen = !gearOpen; sfx('click', 0.4); }}>⚙</button>
    {#if gearOpen}<div class="gmenu" role="menu"><button type="button" class:off={!soundPref.bgm} data-k="atb-bgm" aria-pressed={soundPref.bgm} onclick={() => { setSound({ bgm: !soundPref.bgm }); sfx('click', 0.5); }}>{soundPref.bgm ? '🎵 배경음 켜짐' : '🔇 배경음 꺼짐'}</button><button type="button" class:off={!soundPref.sfx} data-k="atb-sfx" aria-pressed={soundPref.sfx} onclick={() => setSound({ sfx: !soundPref.sfx })}>{soundPref.sfx ? '🔊 효과음 켜짐' : '🔈 효과음 꺼짐'}</button><span class="gr">💖 팀 부활 {S.revives} / {T.revives}</span></div>{/if}
  </div>
  {#if capLeft != null}<div class="capt" role="timer" data-k="atb-cap-left" aria-label="도망까지 {capLeft}초">⏳ {Math.floor(capLeft / 60)}:{String(capLeft % 60).padStart(2, '0')}</div>{/if}
  {#if reactNow && meH}<div class="reactb mini" style:--rc={ROLE_COL[meH.s.role]} role="alert" data-k="atb-react-band">{REACT_TXT[meH.s.role]}</div>
  {:else if healNowT}<div class="reactb heal" role="alert" data-k="atb-heal-now">💚 지금 힐!</div>
  {/if} <!-- 📜 #119 ② 한 자리 = 내 행동 > 큰 글(팀 위기 > 전투 변화 > 칭찬) > 예고 -->
  {#if edge}<i class="hedge lv{edge}" class:beat={edge >= 3} style:--lb="{T.lowBeat}s" aria-hidden="true" data-k="atb-hedge" data-lv={edge}>{#key beatN}<i class="bt"></i>{/key}</i>{/if}
  {#if hflash}{#key hflash.n}<i class="hflash" style:--a={hflash.a} aria-hidden="true" data-k="atb-hflash"></i>{/key}{/if}
  <!-- 🎯 📜 요청 #50 카운터 단추 (카드 위 가운데 · 남은 예고 고리) · ⚡ 0 = 작은 띠 -->
  <!-- 📜 #102 ④ 카운터 큰 단추 없앰 = 스킬 단추가 바뀜 -->
  {#if roleTg && meH && meH.ch < 1}<div class="ctrno" role="status" data-k="atb-counter-noch"><Orb st="empty" size={16} /> 구슬이 없어요 · 문제를 풀어요</div>{/if}
  {#if mis}<div class="mis" class:done={mis.done} data-k="atb-mission">{mis.done ? '✔ 임무 완수!' : `${mis.ic} 임무 ${mis.txt} ${mis.got}/${mis.need}`}</div>{/if}
  <!-- 💥 속성 브레이크 = 실드 뜨면 2초 카드 위 → 카드 뒤 가운데 (요청 #50 🔁) -->
  <!-- 📜 #102 ④ 실드 깨기 판 없앰 = 스킬 단추가 「💥 스킬 2」로 바뀜 -->
  {#if eye}{#key eye.n}<div class="eye" style:--ec={eye.col} data-k="atb-eye" aria-live="polite">{#if portraitOf(S.heroes[eye.who]!.s.hero)}{@const pt = portraitOf(S.heroes[eye.who]!.s.hero)!}<i class="face" style="background-image:url({pt.url});background-size:{pt.cols * 100}% {pt.rows * 100}%;background-position:{(pt.c[0] / Math.max(1, pt.cols - 1)) * 100}% {(pt.c[1] / Math.max(1, pt.rows - 1)) * 100}%"></i>{/if}<i class="glint l"></i><i class="glint r"></i><b class="eyet" data-k="atb-eye-text" style:font-size="{fitPx(eye.big, Wd * 0.58, Math.min(48, H * 0.09))}px">{eye.big}</b><small>{eye.small}</small></div>{/key}{/if}
  {#if weakFx}{#key weakFx.n}<i class="wkfx" aria-hidden="true" style:left={BX}><FamShield fam={weakFx.fam} size={Math.round(64 * U)} /></i>{/key}{/if}
  {#if S.rage && !calmLeft && !S.end}<i class="ragedge" aria-hidden="true" data-k="atb-ragedge"></i>{/if}
  {#if rageBurst}{#key rageBurst}<i class="rageburst" aria-hidden="true" data-k="atb-rageburst"></i>{/key}{/if}
  {#each fxs as f (f.id)}<AtbFx name={f.name} x="{f.x}%" y="{f.y}%" w={f.w} loop={false} ms={f.ms} z={36} />{/each}
  {#if sflash}<i class="sflash" aria-hidden="true"></i>{/if}

  <!-- 보스 -->
  <div class="bossui" style:left={open ? '27.5%' : '50%'} style:width={open ? '47%' : '46%'}>
    {#if stone}<i class="stonek" data-k="atb-stone" aria-hidden="true"></i>{/if}<!-- 📜 #91 ⑩ 석화 글 = 체력바 아래 한 줄만 (알약 뺌) -->
    <div class="rhp" class:rage={S.rage && !calmLeft} data-k="atb-tele-g">{#if weakLeft || stoneG}<span class="bsts">{#if weakLeft}<span class="bst daze" data-k="atb-daze" title="무방비 · 피해 2배"><i><Ic16 name="daze" size={20} /></i><b>무방비 {weakLeft}초</b></span>{/if}{#if stoneG}<span class="bst" data-k="atb-boss-stat" title="석화"><img src={ART('ic4/stone')} alt="석화" /><b>{stoneG}</b></span>{/if}</span>{/if}<RaidHp name={`Lv.${S.diff === 'easy' ? 1 : S.diff === 'normal' ? 2 : 3} ${S.boss.name}${S.rage ? ' · 👹 분노' : ''}`} left={S.bossHp} max={S.bossMax} gauge={bossGauge} align="center" inside marks={[{ at: T.shieldAt, k: 'shield' }, { at: RAGE.at, k: 'rage' }]} /></div>
    {#if S.cells.length}
      <div class="cells" data-k="atb-cells" aria-label="실드 {S.cells.filter((c) => !c.broken).length}칸 남음">
        {#each S.cells as c, i (i)}
          {@const st = cellAnim[i] ?? (c.broken ? 'gone' : 'ok')}
          <span class="cell2 {st}" class:fl={flashCell === i} class:mine={!c.broken && !!meH && c.fam === meH.s.fam} class:orphan={orphanCell(S, c)} style:--fc={FAM_COL[c.fam]} data-st={pendCells.has(i) ? 'empty' : st} title="{FAM_NAME[c.fam]}{orphanCell(S, c) ? ' · 📜 도움표로' : ''}" data-fam={c.fam}><i class="slot" style:background-image="url({SLOT_URL})" style:background-position="{FAM_X[c.fam]}% {pendCells.has(i) ? 0 : st === 'gone' || st === 'shatter' ? 100 : st === 'crack' || (st === 'hold' && cellAnim[i] != null) ? 50 : 0}%" data-k="atb-slot" aria-label={FAM_NAME[c.fam]}></i>{#if S.boss.sig === 'lock'}<i class="lk" aria-hidden="true">{c.broken ? '🔓' : '🔒'}</i>{/if}</span>
        {/each}
      </div>
    {/if}
    <!-- 📜 #131 ④ 보스 이름 · 체력 · 예고 막대 · 실드 칸 = 자리 고정 · 상황 줄은 그 아래 겹쳐 뜨는 층(자리 차지 0) -->
    <div class="bsub">
    {#if tele && tiltTxt}<div class="tele" role="status" data-k="atb-tele">{tiltTxt}</div>{/if}
    {#if breathLeft}<div class="tele sig" role="status" data-k="atb-breath">🫁 숨 고르기 {breathLeft}초 · 실드를 깨면 끊겨요</div>{/if}
    {#if mirrorLeft}<div class="tele sig" role="status" data-k="atb-mirror">🪞 거울빛 {mirrorLeft}초 · 일반 공격 {Math.round((modOf(S)?.mirrorBack ?? SIG.mirror.back) * 100)}% 되돌아옴</div>{/if}
    {#if eqLeft}<div class="tele sig" role="status" data-k="atb-eq">＝ 등호의 순간 {eqLeft}초 · 받는 피해 +{Math.round((SIG.eq.mul - 1) * 100)}%</div>{/if}
    {#if revTxt}<div class="tele sig" role="status" data-k="atb-rev">{revTxt}</div>{/if}
    {#if chainMe}<div class="tele sig" role="status" data-k="atb-chain">⛓ 묶여도 문제를 맞히면 사슬로 보스 피해!</div>{/if}
    {#if tg?.cls === 'special'}<div class="chbar" data-k="atb-charge-bar"><i style:width="{Math.round(chargeP * 100)}%"></i><span>🌀 {tg.atk} 모으는 중</span></div>{/if}
    {#if S.rage}<div class="calmb" class:on={calmLeft > 0} data-k="atb-calm">{#if calmLeft > 0}😮‍💨 진정 {calmLeft}초 · 공격 안 함{:else}👹 분노 · 퍼펙트 {S.ragePerf ?? 0}/{RAGE.calmPerfect} 모이면 진정{/if}</div>{/if}
    </div>
    {#if tgKind}{@const P = tgP}<div class="tgslot k-{tgKind}" class:hot={P < 0.35} data-k="atb-tgslot" data-kind={tgKind} role="status" aria-label="보스 예고 {TG_NAME[tgKind]} · {tg?.atk ?? ''}"><svg viewBox="0 0 56 56" aria-hidden="true"><circle class="tr" cx="28" cy="28" r="25" /><circle class="tp" cx="28" cy="28" r="25" stroke-dasharray={2 * Math.PI * 25} stroke-dashoffset={2 * Math.PI * 25 * (1 - P)} /></svg><b class="ti"><Ic16 name={tgKind} size={34} label={TG_NAME[tgKind]} /></b>{#if tgStIc}<i class="tst"><Ic16 name={tgStIc} size={22} /></i>{:else if tgSt}<i class="tst">{tgSt}</i>{/if}<small class="tsec">{tgSec}</small>{#if tgName}<span class="tnm" data-k="atb-tgname">{tg?.atk}</span>{/if}</div>{/if}
  </div>
  {#if barrier || (S.shieldUp && S.cells.some((c) => !c.broken))}<i class="barrier {barrier || 'up'}" style:left={BX} style:width="{Math.round(bossSize * 1.25)}px" style:height="{Math.round(bossSize * 1.25)}px" style:background-image="url({SHIELD_URL})" data-k="atb-barrier" data-broke={brokeN} aria-hidden="true">{#if brokeN || barrier === 'cracked'}<svg class="bcrk" viewBox="0 0 100 100" preserveAspectRatio="none">{#each CRACKS.slice(0, barrier === 'cracked' ? CRACKS.length : brokeN) as d, i (i)}<path {d} />{/each}</svg>{/if}</i>{/if}
  {#if glass}{#key glass.n}<div class="glass" style:left={BX} style:top={BY} style:width="{Math.round(bossSize * 1.25)}px" style:height="{Math.round(bossSize * 1.25)}px" data-k="atb-glass" aria-hidden="true">{#each glass.parts as g (g.id)}<i class="gs k{g.k}" style:left="{g.x}%" style:top="{g.y}%" style:--dx="{g.dx}px" style:--dy="{g.dy}px" style:--r="{g.r}deg" style:--c={g.c} style:width="{g.s}px" style:height="{g.s}px" style:animation-delay="{g.d}ms"></i>{/each}</div>{/key}{/if}
  {#if daze}<i class="dfloor" style:left={BX} style:top={BY} style:width="{Math.round(bossSize * 0.9)}px" data-k="atb-dfloor" aria-hidden="true"></i>{/if}
  {#if tg?.cls === 'special' && !S.blocked && !weak(S)}<i class="tvort" style:left={BX} style:top={BY} style:width="{Math.round(bossSize * 1.15)}px" style:height="{Math.round(bossSize * 1.15)}px" style:--tl="url({TELE})" style:--f={tgLeftS < 0.35 ? 3 : tgP > 0.66 ? 0 : tgP > 0.33 ? 1 : 2} data-k="atb-tele-vort" aria-hidden="true"></i>{/if}<!-- 🎨 📜 #148 🌀 모으기 = 보스 둘레 소용돌이 (끊기 · 막음 = 사라짐) -->
  <div class="boss" class:drop={phase === 'meet'} class:roar={bossShield} class:stone={stone > 0 && !daze} class:dazed={daze} class:stag class:rise class:burning={!!S.burn} class:frost={!!bossFrost} class:cursed={!!bossCurse} class:raging={S.rage && !calmLeft} class:flee={fleeing} style:left={BX} style:top={BY} style:width="{bossSize}px" style:height="{bossSize}px" data-k="atb-boss" data-flip={S.boss.flip?.[bossPose] ? 1 : 0} bind:this={bossEl}>{#if S.rage && !calmLeft}<AtbFx name="rage-aura" x="50%" y="86%" w={Math.round(bossSize * 0.85)} ms={800} z={0} /><AtbFx name="rage-steam" x="50%" y="14%" w={Math.round(bossSize * 0.4)} ms={1000} z={3} />{/if}{#if calmLeft}<AtbFx name="rage-calm" x="50%" y="8%" w={Math.round(bossSize * 0.55)} ms={900} z={3} />{/if}{#if S.burn}<AtbFx name="st-burn" x="50%" y="30%" w={Math.round(bossSize * 0.45)} ms={700} z={3} />{/if}{#if bossCurse}<AtbFx name="st-curse" x="50%" y="45%" w={Math.round(bossSize * 0.6)} ms={900} z={3} />{/if}<i class="bflip" class:soft-idle={bossPose === 'idle' && !bSheet3.idleB} class:soft-hit={bossPose === 'hit' && !bSheet3.hit} class:flip={!!S.boss.flip?.[bossPose]} class:armor class:shine={mirrorLeft > 0} class:breath={breathLeft > 0}><Sprite ref={S.boss.sprite} pose={bossPose} size={bossSize} />{#if crackLv}<MonCrack lv={crackLv} />{/if}</i>{#if daze}<i class="stars" data-k="atb-stars" aria-hidden="true"><i></i><i></i><i></i></i>{/if}</div>

  {#each flies as f (f.id)}<span class="shfly" style:left="{f.x0}px" style:top="{f.y0}px" style:--dx="{f.dx}px" style:--dy="{f.dy}px" data-k="atb-shfly" data-fam={f.fam}><FamShield fam={f.fam} size={132} /></span>{/each}

  <!-- 용사 -->
  {#if (domeKind || domeFx) && domeBox}<i class="dome {domeKind || domeFx?.k}" class:hit={!!domeFx} class:born={!!holyFx} style:--hd="url({HOLYDOME})" style:left="{domeBox.x0}%" style:top="{domeBox.y0}%" style:width="{domeBox.w}%" style:height="{domeBox.h}%" data-k="atb-dome" data-kind={domeKind || domeFx?.k} aria-hidden="true">{#if (domeKind || domeFx?.k) === 'aura'}{#key `${holyFx?.n ?? 0}|${domeFx?.n ?? 0}`}<i class="hsp" class:born={!!holyFx && !domeFx} class:hit={!!domeFx} data-k="atb-holy-sp" aria-hidden="true"></i>{/key}<b class="hchip" data-k="atb-holy-chip">🛡 홀리 방패!</b>{/if}{#if domeFx && domeFx.k !== 'aura'}{#key domeFx.n}<i class="rip"></i>{#each [0, 1, 2, 3, 4, 5, 6, 7] as j (j)}<i class="shd" style:--r="{j * 45 + 10}deg"></i>{/each}{/key}{/if}</i>{/if}
  {#each S.heroes as h (h.id)}
    {@const p = posOf(h.id)}
    {@const sc = +(base * p.s).toFixed(2)}
    <div class="hero" class:lowp={lowIds.includes(h.id)} style:--lb="{T.lowBeat}s" class:down={h.down} class:mine={h.id === me} class:hurt={hurtOn[h.id]} class:healed={!!healOn[h.id]}  style:left="{p.x}%" style:top="{p.y}%" style:--zi={10 + (4 - order.indexOf(h.id))} data-k="atb-hero" data-id={h.id}>
      {#if isWeak(h.id) && !h.down}<i class="wglow" style:--fc={FAM_COL[h.s.fam]} aria-hidden="true"></i><i class="wbadge" style:--fc={FAM_COL[h.s.fam]} style:top="{-Math.round(base * p.s * 64 * 1.02) - 40}px" data-k="atb-weak"><FamShield fam={h.s.fam} size={14} /> 약점!</i>{/if}
      {#if S.target?.includes(h.id) && tele}{#if S.boss.tele === 'gaze' && !S.aoeNext}<i class="gaze" aria-label="보스가 바라봄">👁</i>{:else}<i class="tgt" aria-label="표적"></i>{/if}{#if aimT && (h.id === me || !S.aoeNext)}<i class="aimring {tg?.cls ?? ''}" style:top="{-Math.round(base * p.s * 64 * 0.5)}px" style:--k={ringK.toFixed(3)} data-k="atb-aimring" aria-hidden="true">{#if cntN}<b data-k="atb-aimcnt">{cntN}</b>{/if}</i>{/if}{#if !S.aoeNext && tgKind !== 'special'}<i class="taim" style:top="{-Math.round(base * p.s * 64 * 1.05)}px" style:--tl="url({TELE})" style:--f={tgLeftS < 0.3 ? 3 : tgP > 0.66 ? 0 : tgP > 0.33 ? 1 : 2} data-k="atb-aim" aria-label="노림"></i>{/if}<!-- 🎨 📜 #148 🎯 단일 = 노린 용사 머리 위 조준 (1 → 3 · 맞기 직전 4) -->{/if}
      <!-- 🌟 오라 = 몸과 따로 아래 층 (📜 요청 #20 ③ · 어떤 오라도 몸을 안 가림 · 오라끼리는 안쪽(뒤) 용사가 위) · 전용 10강 오라 = 원래 용사로 찾음 -->
      {#if h.s.enh > 0 && !h.down}<div class="aul" class:off={busy.has(h.id) || (!!hpose[h.id] && hpose[h.id] !== 'hit') || domeKind === 'aura'} style:z-index={2 + order.indexOf(h.id)} aria-hidden="true"><HeroSprite id={lookOfStats(h.s)} scale={sc} aura={h.s.enh} /></div>{/if}
      <div class="spr" style:transform="translate(-50%, -100%)" bind:this={heroEls[h.id]}><HeroSprite id={lookOfStats(h.s)} scale={sc} aura={0} row={0} play={!h.down} pose={h.down ? 'fall' /* 🧙 #1 쓰러짐 = fall 줄(한 번 · 누운 칸에서 멈춤) · 옛 = 앉기(8줄) 정지 칸 */ : hpose[h.id] ? hpose[h.id] || undefined : lowIds.includes(h.id) ? 'pant' : undefined} /><i class="hitpic" data-k="atb-hitpic" aria-hidden="true"></i></div>
      {#if mhit && mhit.to.includes(h.id)}{#key mhit.k}<MonHit kind={mhit.kind} x={0} y={-Math.round(base * p.s * 64 * 0.5)} size={Math.round(base * p.s * 64)} boss z={19} />{/key}{/if}
      {#if shatter?.ids.includes(h.id)}<i class="ringx" style:top="{-Math.round(base * p.s * 64 * 0.5)}px" data-k="atb-ringx" aria-hidden="true">{#each [0, 1, 2, 3, 4, 5] as j}<i style:--r="{j * 60}deg"></i>{/each}</i>{/if}
      {#if ordNext === h.id && !h.down}<i class="ordn" style:top="{-Math.round(base * p.s * 64 * 1.02) - 22}px" data-k="atb-order" aria-label="다음 차례">🎯 다음</i>{/if}{#if (h.mark ?? 0) > 0 && !h.down}<i class="mark" data-k="atb-mark" aria-label="톱니 표식">⚙{h.mark! > 1 ? `×${h.mark}` : ''}</i>{/if}
      {#if h.cover}<i class="cov"><AtbIcon name="role-tank" size={20} label="엄호" /></i>{/if}
      {#if lowIds.includes(h.id)}<i class="sweat" style:top="{-Math.round(base * p.s * 64 * 0.86)}px" aria-hidden="true" data-k="atb-sweat">💧</i>{/if}
      {#if lowIds.includes(h.id)}<i class="sos" style:top="{-Math.round(base * p.s * 64 * 1.02) - (isWeak(h.id) ? 62 : 40)}px" data-k="atb-sos" aria-label="위험">🆘</i>{/if}
      {#if statusOf(h)}{@const st = statusOf(h)!}<i class="stx {st}" style:top="{-Math.round(base * p.s * 64 * 1.02) - (lowIds.includes(h.id) || isWeak(h.id) ? 62 : 36)}px" data-k="atb-status" data-st={st} data-slot="atb-status-hero:{st}" aria-label={STATUS_LOOK[st].txt}><AtbFx name="hst-{st === 'fog' ? 'water' : st}" x="50%" y="50%" w={46} ms={900} z={1} /></i>{/if}
      <!-- 📜 요청 #24 ① 머리 위 얇은 초록 HP 바 + 「69/100」 · 발밑 「Lv.1 이름 + 역할」 · 그 아래 금색 ATB · 가득 = 작은 ⚡ · 이름표 상자 없음 -->
      <div class="hpb" class:low={lowIds.includes(h.id)} style:top="{-Math.round(base * p.s * 64 * 0.98) - 16}px" data-k="atb-hpb"><i class="thin hp"><b style:width={pct(h.hp, h.s.maxHp)}></b></i><span class="hn">{h.hp}/{h.s.maxHp}<small class="lv">Lv{h.s.lv}</small></span></div>
      <div class="tag" class:full={h.atb >= 1 && !h.down} class:low={lowIds.includes(h.id)} class:aimed={h.id === me && meAimed} class:famflash={h.id === me && !!famFlash} class:wk={h.id === me && isWeak(me)} style:--fc={FAM_COL[h.s.fam]} data-k={h.id === me ? 'atb-me' : undefined}>
        <b><FamShield fam={h.s.fam} size={18} /><AtbIcon name={ROLE_ICON[h.s.role]} size={16} /><span class="nm">{tagName(h.id)}</span>{#if h.gd}<i class="gdb" data-k="atb-gd" title="수호자">🛡</i>{/if}</b>
        <span class="ar"><i class="thin atb" aria-label="ATB"><b style:width="{Math.round(Math.min(1, h.atb) * 100)}%"></b></i>{#if h.atb >= 1 && !h.down}<i class="az" aria-label="ATB 가득">⚔</i>{/if}</span>
      </div>
    </div>
  {/each}

  <!-- 🛡 📜 #146 발동한 용사 위 금빛 방패(aura-guardshield) 따로 그리기 없앰 = 파티 덮는 금빛 반구 하나만 -->
  {#each pops as p (p.id)}<span class="pop {p.cls}" style:left="{p.x}%" style:top="{p.y}%">{p.t}</span>{/each}
  {#if bossSay}{#key bossSay.n}<p class="bsay {bossSay.k}" style:left={BX} role="status" data-k="atb-boss-say" data-say={bossSay.k}>「{bossSay.t}」</p>{/key}{/if}
  {#if phase !== 'fight'}<AtbIntro {S} {me} phase={phase} left={introLeft} short={iShort} ready={introReady} {labels} onready={introGo} />{/if}

  <!-- 문제 카드 -->
  {#if run}
    {#if grading?.suck}<AtbFx name="charge-suck" x="50%" y="45%" w={Math.round(H * 0.5)} loop={false} ms={450} z={42} />{/if}
    <div class="card" class:suck={grading?.suck} class:drag={dragging} class:fold={!open} inert={!open} data-fold={open ? 0 : 1} style:translate={open ? `0 ${dragY}px` : '0 112%'} bind:this={cardEl}><QuizCard bind:this={qc} {L} {run} {seed} title={titleOf(run)} hintOk={!hintUsed} {help} onask={askHelpNow} onpass={passSub} onhint={() => (hintUsed = true)} {flash} flashN={fN} locked={lockLeft} {lockTag} {grading} auto={!!autoTag} onskip={finishGrade} onsubmit={submit} ongrab={grab} onfill={(v) => (canSend = v)} /></div>
  {/if}

  {#if run && !open && !S.end && phase === 'fight'}<button type="button" class="foldbar" data-k="atb-quiz-fold" onclick={openQuiz}><b>{titleOf(run).replace(/^\s*\d+차시\s*학습지\s*·\s*/, '').replace(/\s*·\s*\d+\/\d+$/, '')}</b> ▲ 문제 풀기</button>{/if}

  <!-- 단추 -->
  {#if me >= 0 && meH}
    <!-- 📜 요청 #19 = 아래 가로 한 줄: 문제 풀기 · ⚡ 내 스킬 · 역할 · 🌟 비장 · (💖) · ⚔ 공격 · 보스 · 용사는 모두 이 줄 위 -->
    <!-- 📜 요청 #24 ② 아래 단추 고정 3개 (카드를 열고 닫아도 자리 그대로): 왼쪽 ⚔ 공격(풀이 중 = 자동 공격 켜기 · 끄기) · 가운데 📜 문제 풀이(열리면 = ✅ 제출) · 오른쪽 스킬 ⚡(누르면 위로 메뉴) -->
    <nav class="btns v2 v3" class:q={open} class:wk={isWeak(me)} class:full3={fullCh} aria-label="행동" style:--u={U} style:--fc={FAM_COL[meH.s.fam]}>
      {#if open && over !== 'timing'}<div class="b atk tg on" data-k="atb-autoon" role="status"><span class="ai"><img class="uic" src={fxUrl('ui-ic-attack')} alt="" /></span><span class="two">공격<small data-k="atb-auto-state">{skOpen ? '⏸ 자동 멈춤' : '자동 중'}</small></span></div>
      {:else}<button type="button" class="b atk" class:hot={ready || over === 'timing'} class:stopb={over === 'timing'} disabled={!ready && over !== 'timing'} data-k="atb-attack" data-stop={over === 'timing' ? 1 : 0} onpointerdown={atkDown} onclick={doAttack}>{#if over === 'timing'}⏹ 멈춤!{:else}<span class="ai"><img class="uic" src={fxUrl('ui-ic-attack')} alt="" /></span> 공격{/if}</button>{/if}
      <div class="skw">
        {#if morph}<button type="button" class="b skb morph" style:--rc={meH ? ROLE_COL[meH.s.role] : undefined} data-k={morph.dk} data-sk={morph.k} onclick={() => { const m = morph!; if (m.k === 'aid') { if (askTo != null) aidNow(askTo); } else fire(m.k); }}><b class="mt">{#if morph.tic}<i class="tgb" data-k="atb-morph-tg" aria-label="막을 공격" data-emo={morph.tic}>{#if tgKind}<Ic16 name={tgKind} size={26} />{:else}{morph.tic}{/if}</i>{/if}{#if morph.img}<img class="mic" src={morph.img} alt="" />{:else if morph.ic}<span class="mic"><AtbIcon name={morph.ic} size={28} /></span>{/if}{morph.t}</b><small>{subTxt(morph.sub)}{#if subN(morph.sub)}{#if subTxt(morph.sub)} · {/if}{#each Array(subN(morph.sub)) as _, j (j)}<Orb size={16} />{/each}{/if}</small></button><button type="button" class="skmore" class:on={skOpen} data-k="atb-skill-btn" aria-expanded={skOpen} aria-label="스킬 메뉴" onclick={() => (skOpen = !skOpen)}>☰</button>{:else}<button type="button" class="b skb" style:--rc={meH ? ROLE_COL[meH.s.role] : undefined} class:hot={slots.some((x) => x.ok)} class:on={skOpen} data-k="atb-skill-btn" aria-expanded={skOpen} onclick={() => (skOpen = !skOpen)}><AtbIcon name="zap" size={26} /> 스킬{#if emph}<span class="badge" data-k="atb-sk-badge" aria-hidden="true">{#if IC4[emph]}<img class="ic4" src={IC4[emph]} alt="" />{:else}{EMPH_IC[emph]}{/if}</span>{/if}</button>{/if}
        {#if fullMsg && !skOpen}<b class="fullmsg" data-k="atb-fullmsg" role="status"><Orb size={16} /> 스킬 쓸 수 있어요!</b>{/if}
      </div>
      <!-- 📜 #102 스킬 메뉴 = 단추 줄(nav) 기준 왼쪽 끝 (가운데 스킬 단추 기준이면 왼쪽 밖) -->
        <div class="ring skm" class:open={skOpen} data-k="atb-skills" aria-label="스킬" aria-hidden={!skOpen}>
        {#each slots as sk (sk.k)}
          <button type="button" class="sk2 {sk.k}" style:--acc={sk.k === 'role' ? ROLE_COL[meH.s.role] : sk.k === 'heal' ? ROLE_COL.healer : sk.k === 'revive' ? '#d0508a' : sk.k === 'aura' ? '#c8a82a' : FAM_COL[meH.s.fam]} class:situ={!sk.fix} class:lit={!!lit[sk.k]} class:need={emph === sk.k} class:dis={!sk.ok || over === 'timing'} aria-disabled={!sk.ok || over === 'timing'} data-k="atb-sk-{sk.k}" aria-label="{SK_NAME(sk.k)} · 기력 {sk.cost} · {pv[sk.k]?.line ?? ''}" onpointerdown={(ev) => pressStart(sk.k, ev)} onpointerup={pressEnd} onpointerleave={pressEnd} onpointercancel={pressEnd} oncontextmenu={(ev) => ev.preventDefault()} onclick={() => { if (peekUsed) { peekUsed = false; return; } if (sk.ok && over !== 'timing') fire(sk.k); }}>
            <span class="ic">{#if sk.k === 'role'}<AtbIcon name={ROLE_ICON[meH.s.role]} size={28} />{:else if sk.k === 'heal'}<AtbIcon name="role-healer" size={28} />{:else if sk.k === 'revive'}<img class="ic4 big" src={IC4.revive} alt="" />{:else if sk.k === 'aura'}<AtbIcon name="shield" size={28} />{:else}<FamShield fam={meH.s.fam} size={28} />{/if}{#if sk.k === 'tier4' && breaksShield}<i class="shb" data-k="atb-sk-shield-badge" title="실드도 깸">🛡</i>{/if}</span>
            <span class="nm">{SK_NAME(sk.k)}{#if sk.k === 'tier4' && breaksShield}<small data-k="atb-sk-shield-line">실드 1칸</small>{:else if sk.k === 'equip' && fx[me]}<small>{skillName(fx[me]!)}{meH.s.tier >= 4 ? ' Ⅳ' : ''}</small>{:else if sk.k === 'aura' || sk.k === 'awk'}<small>🌟 비장</small>{/if}{#if pv[sk.k]}<em class="pv" class:gold={pv[sk.k]!.gold} data-k="atb-pv-{sk.k}">{pv[sk.k]!.line}</em>{/if}</span>
            <span class="co" data-k="atb-cost-{sk.k}">{#each Array(sk.cost) as _, j (j)}<Orb st={j + 1 <= meH.ch ? 'full' : j < meH.ch ? 'half' : 'empty'} size={18} />{/each}{#if meH.ch < sk.cost}<small class="need1"><Orb size={14} /> {halfTxt(sk.cost - meH.ch)}개 더 풀면</small>{/if}</span>
          </button>
        {/each}
        {#if peek && pv[peek]}{@const P = pv[peek]!}<span class="peekc" role="tooltip" data-k="atb-peek" style:left="{peekX}px"><b>{P.name}</b><span>{P.desc}</span><span class="pl">{P.line}</span><small><Orb size={14} /> {P.cost} · {P.per}</small>{#if P.why}<small class="why">지금 못 씀: {P.why}</small>{/if}</span>{/if}
        </div>
      {#if open}<div class="orbline"><span class="orbs" class:flash={gaugeFlash} data-k="atb-orbs" aria-label="기력 {halfTxt(meH.ch)} / {T.charge.max}">{#each Array(T.charge.max) as _, j (j)}<Orb st={j + 1 <= shownCh ? (orbNew.includes(j) ? 'new' : 'full') : j < shownCh ? 'half' : 'empty'} size={Math.round(20 * U)} />{/each}{#if shownCh >= T.charge.max}<b class="ringfx" data-k="atb-fullring" aria-hidden="true"></b>{/if}</span></div>
      {:else}<button type="button" class="b quiz main" class:pulse0={(meH?.ch ?? 0) <= 0 && !S.end} data-k="atb-quiz-open" disabled={!!S.end} onclick={openQuiz}><span class="orbs" class:flash={gaugeFlash} data-k="atb-orbs" aria-label="기력 {halfTxt(meH.ch)} / {T.charge.max}">{#each Array(T.charge.max) as _, j (j)}<Orb st={j + 1 <= shownCh ? (orbNew.includes(j) ? 'new' : 'full') : j < shownCh ? 'half' : 'empty'} size={Math.round(20 * U)} />{/each}{#if shownCh >= T.charge.max}<b class="ringfx" data-k="atb-fullring" aria-hidden="true"><i></i><i></i><i></i></b>{/if}</span><img class="uic" src={fxUrl('ui-ic-quiz')} alt="" /> 문제 풀이</button>{/if}
      {#if chgPop}<b class="chpop" data-k="atb-chg-pop">{chgPop}</b>{/if}
    </nav>
  {:else}
    <p class="watch" role="status">👀 봇 {S.heroes.length}명 관전 · {Math.floor(S.t / 60)}:{String(Math.floor(S.t % 60)).padStart(2, '0')} · ×{speed}</p>
  {/if}

  {#if over === 'timing'}<TimingBar bind:this={tb} ondone={onTiming} />{/if}
  {#if over === 'pick' && meH}
    <div class="pick" role="dialog" aria-label="누구에게"><b>{pickK === 'revive' ? '부활' : pickK === 'heal' ? '🩹 응급붕대' : meH.s.role === 'healer' ? '💚 큰 힐' : ROLE_SKILL[meH.s.role]} · 누구에게?</b>{#each S.heroes.filter((x) => (pickK === 'revive' ? x.down && x.id !== me : !x.down && (meH.s.role === 'tank' || pickK === 'heal' || meH.s.role === 'healer' || x.id !== me))) as x (x.id)}<button type="button" data-k="atb-pick-{x.id}" onclick={() => pickTo(x.id)}>{name(x.id)}{pickK === 'heal' || (pickK === 'role' && meH.s.role === 'healer') ? ` ${Math.round((x.hp / x.s.maxHp) * 100)}%` : ''}{S.target?.includes(x.id) ? ' ⚠표적' : ''}</button>{/each}<button type="button" class="x" onclick={() => (over = '')}>취소</button></div>
  {/if}
  {#if cut}
    <div class="cut" class:short={cut.short} data-k="atb-cutin" aria-live="polite">
      <div class="band"><HeroSprite id={lookOfStats(S.heroes[cut.who]!.s)} scale={Math.max(2, Math.round(H / 90))} row={2} play /></div>
      <p class="cn" data-k="atb-cut-line"><small>{cut.short ? '스킬' : cut.awk ? '✨ 각성' : '스킬 2'}</small><span style:font-size="{fitPx(cut.line, Wd * 0.9, Math.min(54, H * 0.1))}px">{cut.line}</span></p>
    </div>
  {/if}
  {#if kill?.ph === 'close'}{@const kp = portraitOf(S.heroes[kill.who]!.s.hero)}<div class="kband" data-k="atb-lasthit" style:--kc={FAM_COL[S.heroes[kill.who]!.s.fam]}><div class="kb">{#if kp}<i class="kface" style="background-image:url({kp.url});background-size:{kp.cols * 100}% {kp.rows * 100}%;background-position:{(kp.c[0] / Math.max(1, kp.cols - 1)) * 100}% {(kp.c[1] / Math.max(1, kp.rows - 1)) * 100}%"></i>{/if}<b>⚔ 마지막 일격!</b><span>{killName(kill.who)}</span></div></div>{/if}
  {#if bigMsg && !(reactNow && meH) && !healNowT}<div class="bigmsg {bigMsg.cls}" class:burst={/실드 파괴|막았다|SHIELD/.test(bigMsg.t)} style:--burst="url({ART('counter/burst')})" role="alert" data-k="atb-bigmsg">{bigMsg.t}</div>{/if}
  {#if S.end}<div class="endb" class:win={S.end.win} role="status">{S.end.win ? '⚔ 처치!' : `💀 ${S.end.why}`}</div>{/if}
</div>

<style>
  .stage { position: fixed; z-index: 50; /* 🐞 #68 게시판 · 캠프 시트(z 15 · 20 · 21) 위 = 결과 화면과 같은 층 */ inset: 0 var(--safe-r, 0px) 0 var(--safe-l, 0px); overflow: hidden; background: #1a1424 center / cover no-repeat; color: #fff; font-family: var(--font); user-select: none; -webkit-user-select: none; touch-action: manipulation; }
  .stage::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(#0000 55%, #0006); }
  .stage.weak::after { background: radial-gradient(ellipse at 70% 50%, #ffcf4a33, #0000 60%), linear-gradient(#0000 55%, #0006); }
  .tr { position: absolute; top: 2%; right: 1.5%; z-index: 20; display: flex; align-items: center; gap: 6px; }
  .weakb { position: absolute; top: 2%; left: 50%; transform: translateX(-50%); z-index: 22; display: flex; align-items: center; gap: 6px; padding: 4px 14px; border-radius: 12px; background: linear-gradient(#ffdf7a, #f0a92a); color: #3a1d00; font: 800 16px var(--font); box-shadow: 0 0 16px #ffcf4a; animation: pulse 0.8s ease-in-out infinite; }
  @keyframes pulse { 50% { transform: translateX(-50%) scale(1.06); } }
  .bossui { position: absolute; top: 11%; z-index: 12; display: flex; flex-direction: column; align-items: center; gap: 6px; transition: left 0.45s ease; }
  .tele { padding: 3px 12px; border-radius: 10px; border: 2px solid #ffcf6a; background: linear-gradient(#c81e1e, #8e1010); font: 800 14px var(--font); box-shadow: 0 0 10px #ff3a2a88; animation: blink 0.8s ease-in-out infinite; }
  @keyframes blink { 50% { filter: brightness(1.3); } } /* 📜 #76 광과민 안전 = 깜박 0.8초 주기 이상(1초 3번 넘지 않게 · 전: 0.35 ~ 0.6초 계단 깜박) */
  /* ❤ HP = 큰 숫자 + 가는 색 띠 (Y6) */
  .thin { display: block; width: 100%; height: 5px; border-radius: 3px; background: #0009; overflow: hidden; box-shadow: 0 0 0 1px #0006; }
  .thin b { display: block; height: 100%; transition: width 0.25s; } .thin.hp b { background: linear-gradient(90deg, #7de06a, #2faa3a); } .thin.atb { height: 4px; } .thin.atb b { background: linear-gradient(90deg, #ffe46a, #e6b81e); }
  /* 🧑 내 초상 HUD (Y5) */
  @keyframes glow2 { 50% { box-shadow: 0 0 22px #ffe27a; } }
  .chs, .slots, .co { display: flex; gap: 3px; }
  .cs { display: inline-block; width: 12px; height: 12px; border-radius: 50%; border: 2px solid #8fd0ff88; background: #0a1a3a; }
  .cs.on { border-color: #fff; background: radial-gradient(circle, #fff 0 25%, #8fe0ff 50%, #3a8ef0); box-shadow: 0 0 6px #8fd0ff; }
  .chs.flash { animation: gflash 0.45s; }
  .hn { font: 800 10px var(--font-plain); color: #e0ffd8; text-align: center; line-height: 1; text-shadow: 0 1px 0 #000; }
  .boss.stone :global(*) { filter: grayscale(1) brightness(0.85) contrast(1.2); }
  /* 🛡 📜 #76 결계 돔 (오라 = 금빛 · 서포터 결계 = 주황 · 반투명 · 막음 = 파문 + 조각) */
  .dome { position: absolute; z-index: 24; pointer-events: none; --dc: #ffe27a; border-radius: 50% 50% 14% 14% / 62% 62% 22% 22%; border: 2px solid color-mix(in srgb, var(--dc) 75%, transparent); background: radial-gradient(ellipse at 50% 85%, color-mix(in srgb, var(--dc) 10%, transparent) 30%, color-mix(in srgb, var(--dc) 26%, transparent) 75%, color-mix(in srgb, var(--dc) 40%, transparent) 100%); box-shadow: 0 0 18px color-mix(in srgb, var(--dc) 60%, transparent), inset 0 0 28px color-mix(in srgb, var(--dc) 45%, transparent); animation: domein 0.45s ease-out, domeidle 2.4s ease-in-out 0.45s infinite; }
  .dome.barrier { --dc: #ffb85a; }
  @keyframes domein { from { transform: scale(0.6); opacity: 0; } }
  @keyframes domeidle { 50% { opacity: 0.75; } }
  .dome.hit { animation: domebrk 0.9s ease-out forwards; }
  .dome.aura.hit { animation: domehit 0.6s ease-out; } @keyframes domehit { 0% { filter: brightness(2.2); transform: scale(1.04); } 100% { filter: none; transform: none; } } /* 📜 #146 홀리 = 막아도 석화 동안 남음 (깨지지 않음) */
  @keyframes domebrk { 0% { opacity: 1; filter: brightness(1.8); } 35% { opacity: 1; filter: brightness(1.2); } 100% { opacity: 0; transform: scale(1.06); } }
  .dome .rip { position: absolute; inset: 10%; border-radius: inherit; border: 3px solid #fff; animation: rip 0.5s ease-out forwards; }
  @keyframes rip { from { transform: scale(0.4); opacity: 1; } to { transform: scale(1.25); opacity: 0; } }
  .dome .shd { position: absolute; left: 50%; top: 40%; width: 14px; height: 10px; background: var(--dc); clip-path: polygon(0 0, 100% 30%, 40% 100%); opacity: 0; animation: shd 0.6s ease-out 0.3s forwards; transform: rotate(var(--r)); }
  @keyframes shd { 0% { opacity: 1; translate: 0 0; } 100% { opacity: 0; translate: calc(cos(var(--r)) * 90px) calc(sin(var(--r)) * 60px); } }
  @media (prefers-reduced-motion: reduce) { .dome, .dome .rip, .dome .shd { animation-duration: 0.01s; } }
  .bflip { display: block; } .bflip.flip { transform: scaleX(-1); }
  .bflip.soft-idle { animation: bsoft-idle 1.6s ease-in-out infinite; } @keyframes bsoft-idle { 50% { translate: 0 -2px; } } /* 📜 #98-b 3칸 시트 대기 = 위아래 2px 숨쉬기 */
  .bflip.soft-hit { animation: bsoft-hit 0.38s ease-out; } @keyframes bsoft-hit { 0% { translate: 0 0; filter: brightness(3) saturate(0); } 30% { translate: 7px 0; filter: brightness(2.2) saturate(0.3); } 100% { translate: 0 0; filter: none; } } /* 맞음 = 뒤(오른쪽)로 움찔 + 흰 번쩍 */
  @media (prefers-reduced-motion: reduce) { .bflip.soft-idle { animation: none; } } /* 몬스터는 늘 왼쪽(용사 쪽)을 봄 · 시트마다 · 자세마다 다름 = tune.ts BOSSES.flip */
  .boss { position: absolute; top: 74%; transform: translate(-50%, -100%); z-index: 11; transition: left 0.45s ease; }
  .hero { position: absolute; transition: left 0.45s ease, top 0.45s ease; }
  .hero .spr { position: absolute; left: 0; top: 0; z-index: var(--zi); } /* 앞 용사 몸 = 뒤 용사 몸 위 · 이름표 · 배지 = 모든 몸 위 (요청 #15) */
  .hero .tag, .hero .wbadge, .hero .sos, .hero .aimx { z-index: 20; }
  .hero.down .spr { filter: grayscale(1) brightness(0.6); }
  .tele.sig { background: linear-gradient(#3a5ac8, #1d2f8e); border-color: #9fd0ff; box-shadow: 0 0 10px #5aa9ff88; }
  .bflip.armor { filter: drop-shadow(0 0 4px #9fe6ff) drop-shadow(0 0 10px #5ac8ff) saturate(0.7) brightness(1.15); } /* 4 얼음 갑옷 */
  .bflip.shine { filter: drop-shadow(0 0 8px #fff) drop-shadow(0 0 16px #c9a8ff); animation: blink 0.8s ease-in-out infinite; } /* 8 거울빛 */
  .bflip.breath { filter: drop-shadow(0 0 10px #7dffb0); } /* 6 숨 고르기 */
  .gaze { position: absolute; left: -10px; top: -96px; font-size: 22px; font-style: normal; animation: blink 0.8s ease-in-out infinite; }
  .pop.heal { color: #7dffb0; font-size: 20px; }
  .tgt { position: absolute; left: -26px; top: -10px; width: 52px; height: 18px; border-radius: 50%; border: 3px solid #ff3a2a; box-shadow: 0 0 10px #ff3a2a; animation: blink 0.8s ease-in-out infinite; }
  .cov { position: absolute; left: 14px; top: -54px; }
  .ordn { position: absolute; left: 0; transform: translateX(-50%); font: 800 11px var(--font); color: #ffe9b0; background: #3a2040e0; border: 1px solid #ffcf6a; border-radius: 8px; padding: 1px 6px; white-space: nowrap; z-index: 30; pointer-events: none; }
  .mark { position: absolute; left: -20px; top: -46px; font: 800 13px var(--font); color: #ffcf6a; text-shadow: 0 0 4px #000; z-index: 30; pointer-events: none; animation: mark-spin 1.6s linear infinite; }
  @keyframes mark-spin { to { transform: rotate(360deg); } }
  .tag { position: absolute; left: -42px; top: 2px; width: 84px; display: flex; flex-direction: column; gap: 1px; padding: 1px 2px 2px; border-radius: 6px; border: none; background: linear-gradient(#0000, #0006 30%, #0006); text-shadow: 0 1px 0 #000, 0 0 3px #000; } /* 📜 요청 #14 참고 그림 = 상자 없이 글 + 막대 */
  .tag > b { font: 700 9.5px var(--font-plain); text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .hero.mine .tag > b { color: #ffe08a; }
  .hz { font-size: 9px; font-style: normal; line-height: 1; }
  .pop { position: absolute; z-index: 25; transform: translate(-50%, 0); font: 900 22px var(--font); color: #fff; text-shadow: 0 2px 0 #000, 0 0 6px #000; pointer-events: none; animation: up 1.1s ease-out forwards; white-space: nowrap; }
  .pop.crit { color: #ffe066; font-size: 34px; } .pop.sk { color: #8fd0ff; font-size: 34px; } .pop.ult { color: #ffd34d; font-size: 46px; } .pop.hurt { color: #ff6a6a; font-size: 20px; } .pop.hurt.big { font-size: 26px; } .pop.miss { color: #ccc; font-size: 20px; }
  .pop.crit, .pop.sk, .pop.ult { animation: upbig 1.1s ease-out forwards; } @keyframes upbig { 0% { opacity: 1; transform: translate(-50%, 0) scale(1.8); } 15% { transform: translate(-50%, -6px) scale(1); } 100% { opacity: 0; transform: translate(-50%, -56px) scale(1); } } .pop.shield { color: #9fe6ff; font-size: 22px; } .pop.role { color: #9dff9a; font-size: 16px; }
  @keyframes up { from { opacity: 1; transform: translate(-50%, 0); } to { opacity: 0; transform: translate(-50%, -48px); } }
  .card { position: absolute; z-index: 26; left: 26.5%; top: 2.5%; bottom: 2.5%; width: 47%; animation: slide 0.35s ease-out; transform-origin: 10% 10%; } /* Y7 약 47% */
  .card.suck { transition: transform 0.42s ease-in, opacity 0.42s ease-in; transform: translate(-80%, -20%) scale(0.05) rotate(-20deg); opacity: 0; }
  @keyframes slide { from { transform: translateX(30px); opacity: 0; } }
  /* ⚔ 오른쪽 아래 큰 공격 단추 + 둘레 스킬 고리 (요청 #9) · 📜 문제 풀기 = 왼쪽 아래 · 문제를 열면 = 카드 왼쪽 */
  .sk2 .co { display: flex; gap: 0; font-size: calc(9px * var(--u)); } .sk2 .co i { font-style: normal; filter: grayscale(1) brightness(0.6); } .sk2 .co i.on { filter: drop-shadow(0 0 3px #ffd34d); }
  .sk2:disabled, .sk2.dis { filter: grayscale(0.85) brightness(0.6); }
  .sk2.role { border-color: #5fe0c0; background: radial-gradient(circle at 50% 35%, #2a9a84, #0f4a40); } .sk2.tier4 { border-color: #ffb84a; background: radial-gradient(circle at 50% 35%, #c8762a, #5a2a0a); } .sk2.aura { border-color: #fff3a0; background: radial-gradient(circle at 50% 35%, #c8b84a, #5a4a0a); } .sk2.awk { border-color: #ffd34d; background: radial-gradient(circle at 50% 35%, #e8a82a, #6a3a0a); }
  @keyframes situ { 50% { box-shadow: 0 0 18px #fff, 0 3px 0 #0a1430; } }
  .sk2.lit { animation: lit 0.7s ease-out; } @keyframes lit { 0% { filter: brightness(2.6); box-shadow: 0 0 26px #fff; scale: 1.25; } 100% { scale: 1; } }
  .sk2 .hw { position: absolute; bottom: -14px; white-space: nowrap; font: 700 10px var(--font-plain); color: #ffd98a; text-shadow: 0 1px 1px #000; }
  .ai { font-size: calc(30px * var(--u)); line-height: 1; } .hrt { font-size: 18px; } .chg.flash { animation: gflash 0.45s; }
  .b { min-height: 48px; border-radius: 12px; border: 3px solid #8a6a3a; background: linear-gradient(#5a3f2a, #3a2618); color: #fff2d6; font: 800 clamp(13px, calc(var(--lvh, 1vh) * 4.6), 22px) var(--font); display: flex; align-items: center; justify-content: center; gap: 6px; box-shadow: inset 0 0 0 2px #2a1a10, 0 4px 0 #1a100a; padding: 0 4px; text-shadow: 0 2px 0 #0008; }
  .b:disabled { filter: grayscale(0.4) brightness(0.75); }
  .b.atk.hot { border-color: #ffd34d; background: linear-gradient(#f6c25a, #c8862a); color: #2a1600; box-shadow: 0 0 14px #ffd34d, inset 0 0 0 2px #fff3c0, 0 4px 0 #6a4210; text-shadow: none; animation: glow 1s ease-in-out infinite; }
  @keyframes glow { 50% { box-shadow: 0 0 22px #ffe27a, inset 0 0 0 2px #fff3c0, 0 4px 0 #6a4210; } }
  @keyframes gflash { 30% { filter: brightness(2.2); box-shadow: 0 0 22px #ffe27a; } }
  .b.atk.stopb { border-color: #fff; background: linear-gradient(#ff6a4a, #c8261e); color: #fff; text-shadow: 0 2px 0 #0008; animation: none; font-size: clamp(16px, calc(var(--lvh, 1vh) * 6), 26px); }
  /* 🧭 역할 스킬 = 따로 보이게 (📜 선생님 「스킬 하나밖에 없다」) · 꺼져 있어도 색은 그대로 */
  .floor { position: absolute; z-index: 9; left: 0; width: 50%; top: 42%; height: 34%; pointer-events: none; opacity: 0; border-radius: 50%; background: radial-gradient(ellipse at 50% 62%, #ff2a1a, #ff2a1a99 40%, #ff2a1a33 62%, #0000 72%); mix-blend-mode: screen; transition: opacity 0.2s, width 0.45s; }
  .floor.q { width: 34%; } .floor.on { opacity: 1; animation: blink 0.8s ease-in-out infinite; }
  .boom { position: absolute; inset: 0; z-index: 20; /* 📜 #76 카드(26) 아래 = 문제 카드 위로 번쩍 없음 */ pointer-events: none; background: radial-gradient(ellipse at 25% 60%, #ffffffcc, #ff3a1a99 30%, #7a000066 70%); animation: boom 0.6s ease-out forwards; }
  @keyframes boom { from { opacity: 1; } to { opacity: 0; } }
  .tele.aoe { font-size: 17px; padding: 4px 16px; background: linear-gradient(#ff3a1a, #a80e0e); box-shadow: 0 0 18px #ff2a1a; }
  .hero.hurt .spr { filter: brightness(1.6) sepia(1) saturate(6) hue-rotate(-30deg); animation: hshake 0.3s; }
  @keyframes hshake { 25% { margin-left: -5px; } 75% { margin-left: 5px; } }
  .hitpic { position: absolute; inset: 0; pointer-events: none; }
  /* 👹 맞는 순간 = 붉은 할퀸 자국 (「맞는 그림」 10종이 오면 이 자리에 그림) */
  .hero.hurt .hitpic { background: linear-gradient(135deg, #0000 38%, #ff3a2acc 40%, #fff 42%, #ff3a2acc 44%, #0000 46%, #0000 52%, #ff3a2acc 54%, #fff 56%, #ff3a2acc 58%, #0000 60%); animation: claw 0.4s ease-out forwards; }
  @keyframes claw { from { opacity: 0; transform: scale(0.6) translate(20%, -20%); } 30% { opacity: 1; } to { opacity: 0; transform: scale(1.1); } }
  /* ⊕ 노림 (📜 요청 #7 ③) */
  .rhp { width: 100%; } /* 👹 「맞는 그림」 10종 겹칠 자리 (아직 빈 칸 · hero-v2 monster-hit-map.json) */
  .stage :global(.atb-orb) { position: absolute; z-index: 38; width: 44px; height: 44px; margin: -11px 0 0 -11px; pointer-events: none; background: var(--fx-orb) no-repeat 0 0 / 600% 100%; mix-blend-mode: screen; image-rendering: pixelated; animation: afx-orb 0.36s steps(6, jump-none) infinite; } @keyframes -global-afx-orb { from { background-position-x: 0%; } to { background-position-x: 100%; } } /* 🎨 charge-orb */
  .stage :global(.atb-orb.half) { width: 30px; height: 30px; opacity: 0.6; } /* ½ 칸 = 작은 반투명 구슬 (요청 #49) */
  .co i.half { filter: none !important; opacity: 0.55; clip-path: inset(0 50% 0 0); }
  .bigmsg.slow { background: #3a3a44e6; border-color: #8a8a96; color: #d8d8e0; font-size: clamp(14px, calc(var(--lvh, 1vh) * 4.6), 20px); } /* 💤 0 칸 */
  .orbs i { position: relative; } .orbs i.half::after { content: ''; position: absolute; inset: 0; background: var(--ui-orb1) center / contain no-repeat; clip-path: inset(0 50% 0 0); } /* ½ 칸 = 구슬 반쪽 */
  .stage :global(.atb-orb.g) { width: 54px; height: 54px; filter: hue-rotate(-150deg) saturate(1.6) brightness(1.1); } /* 금 구슬 = 같은 그림 금빛 */
  .cut.short { background: #0007; animation-duration: 0.9s; } .cut.short .band { top: 20%; height: 28%; }
  .watch { position: absolute; z-index: 24; left: 50%; bottom: 3%; transform: translateX(-50%); margin: 0; padding: 6px 14px; border-radius: 10px; background: #000a; font: 700 14px var(--font-plain); }
  .pick { position: absolute; z-index: 30; left: 50%; top: 50%; transform: translate(-50%, -50%); display: flex; flex-direction: column; gap: 6px; padding: 12px; border-radius: 12px; border: 3px solid #c9953e; background: #2a1a10f0; min-width: 200px; }
  .pick button { min-height: 44px; border-radius: 10px; border: 2px solid #8a6a3a; background: #4a3020; color: #fff; font: 700 15px var(--font-plain); }
  .pick .x { background: #0006; }
  .cut { position: absolute; inset: 0; z-index: 40; pointer-events: none; background: #000c; animation: cutin 1.7s ease-out forwards; }
  .band { position: absolute; left: -10%; right: -10%; top: 12%; height: 40%; transform: rotate(-12deg); background: linear-gradient(90deg, #ff9a1a, #ffe27a 40%, #ff7a1a); display: flex; align-items: center; justify-content: center; overflow: hidden; box-shadow: 0 0 40px #ffcf4a; }
  .band :global(.hs) { transform: rotate(12deg) scaleX(1); }
  .cn span { white-space: nowrap; } /* 📜 #80 한 줄 · 길면 글자만 줄임 */
  .cn { position: absolute; left: 5%; bottom: 10%; margin: 0; font: 900 clamp(26px, calc(var(--lvh, 1vh) * 10), 54px) var(--font); color: #fff; text-shadow: 0 3px 0 #a8460a, 0 0 18px #ffb84a; } .cn small { display: block; font-size: 0.42em; color: #ffe27a; }
  @keyframes cutin { 0% { opacity: 0; } 10% { opacity: 1; } 85% { opacity: 1; } 100% { opacity: 0; } }
  .endb { position: absolute; z-index: 45; left: 50%; top: 38%; transform: translate(-50%, -50%); padding: 10px 30px; border-radius: 14px; border: 3px solid #c9953e; background: #2a1020e6; font: 900 34px var(--font); } .endb.win { color: #ffe27a; }
  @media (prefers-reduced-motion: reduce) { .weakb, .tele, .b.atk.hot, .tgt, .barrier, .bigmsg { animation: none; } }
  /* 🛡 실드 칸 = 보스 체력바 아래 크게 한 줄 (요청 #12 ② · 그림 atb-shield-slots 오기 전 = 큰 이모지 + 굵은 계열 색 테두리) */
  .cells { display: flex; justify-content: center; gap: 8px; margin-top: 2px; }
  .cell2 { position: relative; width: 46px; height: 50px; display: grid; place-items: center; filter: drop-shadow(0 0 5px var(--fc)); } /* 📜 요청 #28 방패 모양 칸 */
  .cell2.hold { animation: none; }
  .cell2.crack { animation: cshake 0.38s; }
  @keyframes cshake { 20% { translate: -3px 0; } 40% { translate: 3px 0; } 60% { translate: -2px 0; } 80% { translate: 2px 0; } }
  .cell2.shatter { animation: cgone 0.45s ease-in forwards; }
  @keyframes cgone { to { opacity: 0; scale: 1.3; } }
  .cell2.gone { filter: none; }
  .cell2.mine:not(.gone) { filter: drop-shadow(0 0 4px #ffd34d) drop-shadow(0 0 10px #ffb020); animation: cmine 1.2s ease-in-out infinite; } @keyframes cmine { 50% { filter: drop-shadow(0 0 7px #ffe27a) drop-shadow(0 0 14px #ffb020); } } /* 📜 #95 내가 깰 수 있는 칸 빛 */
  .cell2.orphan:not(.gone)::after { content: '📜'; position: absolute; right: -4px; bottom: -2px; font-size: 13px; filter: drop-shadow(0 0 2px #000); } /* 팀에 없는 속성 = 도움표 칸 */
  .cell2 .lk { position: absolute; right: -8px; bottom: -8px; font-size: 15px; font-style: normal; }
  /* 🛡 방패막 (그림 atb-shield 오기 전 = 빛 테두리) · 펼침 · 물결 · 산산조각 */
  .barrier { position: absolute; top: 75%; z-index: 11; transform: translate(-50%, -100%); pointer-events: none; background-repeat: no-repeat; background-size: 400% 300%; background-position: 0% 0%; mix-blend-mode: screen; mix-blend-mode: plus-lighter; transition: left 0.45s ease; }
  .barrier.up { animation: bup 0.5s ease-out, bloop 1.2s steps(4) 0.5s infinite; } @keyframes bup { from { scale: 0.3; opacity: 0; } to { scale: 1; opacity: 1; } }
  @keyframes bloop { from { background-position-x: 0%; } to { background-position-x: 133.33%; } }
  .barrier.ripple { background-position-y: 50%; animation: bhit 0.5s steps(4) forwards; } @keyframes bhit { from { background-position-x: 0%; } to { background-position-x: 133.33%; } }
  .barrier.shatter { background-position-y: 100%; animation: bhit 0.7s steps(4) forwards; }
  .boss.roar { animation: roar 0.8s ease-out; } @keyframes roar { 40% { filter: brightness(1.5) drop-shadow(0 0 12px #9fe6ff); } }
  /* 💬 큰 문구 (실드! · 실드 파괴 · 약점 시간) */
  .bigmsg { position: absolute; z-index: 44; left: 50%; top: 42%; transform: translate(-50%, -50%); padding: 8px 28px; border-radius: 16px; border: 3px solid #9fe6ff; background: linear-gradient(#1d5ac8ee, #0d2f6aee); color: #fff; font: 900 clamp(26px, calc(var(--lvh, 1vh) * 10), 44px) var(--font); text-shadow: 0 3px 0 #000; white-space: nowrap; pointer-events: none; animation: bigin 0.35s ease-out; }
  .bigmsg.note { top: 30%; padding: 4px 18px; border-color: #8fd0ff; font-size: clamp(16px, calc(var(--lvh, 1vh) * 5.5), 24px); }
  .btns.full3 .sk2:not(.dis) { box-shadow: 0 0 16px #8fe0ff, 0 3px 0 #0a1430; }
  .bigmsg.weak { border-color: #ffe27a; background: linear-gradient(#e8a82aee, #8a4a0aee); font-size: clamp(20px, calc(var(--lvh, 1vh) * 7), 34px); }
  @keyframes bigin { from { opacity: 0; scale: 1.6; } }
  /* ⚔ 약점 상성 (요청 #12 ④) = 머리 위 「약점!」 + 발밑 계열 색 빛 · 내가 약점이면 초상 · 공격 · 보호막 단추 테두리도 */
  .wbadge { position: absolute; left: 0; transform: translateX(-50%); z-index: 3; padding: 1px 8px; border-radius: 8px; border: 2px solid var(--fc); background: #1d1220e6; color: #fff; font: 900 11px var(--font); font-style: normal; white-space: nowrap; box-shadow: 0 0 8px var(--fc); }
  .wglow { position: absolute; left: -34px; top: -12px; width: 68px; height: 24px; border-radius: 50%; background: radial-gradient(ellipse, var(--fc), #0000 70%); opacity: 0.85; z-index: -1; animation: blink 0.9s ease-in-out infinite; }
  .btns.wk .b.atk, .btns.wk .sk2.shield { border-color: var(--fc); box-shadow: 0 0 14px var(--fc), 0 4px 0 #1a100a; }
  .stage.q .tag { transform: scale(0.82); transform-origin: top center; }
  .tag.full { box-shadow: 0 0 10px #ffd34d88; } .tag.full > b { color: #fff3a0; }
  /* 🆘 위험 체력 (요청 #18) */
  .sos { position: absolute; left: 0; transform: translateX(-50%); z-index: 4; padding: 0 6px; border-radius: 10px; background: #fff; font-size: 16px; font-style: normal; box-shadow: 0 0 8px #ff2a2a; animation: blink 1s steps(2) infinite; }
  .sk2.need { animation: need 0.8s ease-in-out infinite; } @keyframes need { 50% { box-shadow: 0 0 22px #7dffb0, 0 3px 0 #0a1430; filter: brightness(1.3); } }
  .bigmsg.sosmsg { top: 30%; padding: 4px 18px; border-color: #ff6a5a; background: linear-gradient(#c81e1eee, #6a0a0aee); font-size: clamp(16px, calc(var(--lvh, 1vh) * 5.5), 24px); }
  @media (prefers-reduced-motion: reduce) { .hpb.low .thin.hp, .hpb.low .hn, .sos, .sk2.need { animation: none; } }
  /* 📜 요청 #22 = 내 정보는 발밑 이름표 하나 · 노림 · 약점 · 위험 = 내 이름표 테두리 */
  .hero.mine .tag { box-shadow: 0 0 0 2px #e2b04a; } .tag.wk { box-shadow: 0 0 0 2px var(--fc), 0 0 10px var(--fc); } .tag.aimed { box-shadow: 0 0 0 2px #ff3a2a, 0 0 14px #ff3a2a; } .tag.low { box-shadow: 0 0 0 2px #ff2a2a, 0 0 12px #ff2a2a; }
  /* 📜 요청 #19 아래 가로 한 줄 단추 */
  .btns { position: absolute; z-index: 24; left: 1.5%; right: 1.5%; bottom: 2%; height: calc(64px * var(--u)); display: flex; align-items: stretch; gap: 1.2%; }
  .b.quiz { flex: 0 0 22%; height: 100%; min-height: 0; }
  .qsp { flex: 0 0 22%; }
  .ring { position: relative; flex: 1; display: flex; gap: 1.2%; justify-content: center; }
  .sk2 { position: relative; flex: 0 1 calc(118px * var(--u)); height: 100%; border-radius: 14px; padding: 0 6px; display: grid; grid-template-columns: auto 1fr; grid-template-rows: 1fr auto; column-gap: 4px; align-items: center; border: 3px solid #8fd0ff; background: linear-gradient(#3a6ac8, #16285a); color: #fff; font: 800 calc(12px * var(--u)) var(--font-plain); box-shadow: 0 3px 0 #0a1430; line-height: 1.05; text-align: left; }
  .sk2 .ic { grid-row: 1 / span 2; position: relative; font-size: calc(24px * var(--u)); line-height: 1; display: inline-flex; }
  .sk2 .nm { display: flex; flex-direction: column; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 1px 0 #000; } .sk2 .nm small { font-size: calc(9.5px * var(--u)); color: #cfe6ff; font-weight: 700; overflow: hidden; text-overflow: ellipsis; }
  .sk2 .shb { position: absolute; right: -8px; bottom: -6px; font-style: normal; font-size: calc(14px * var(--u)); filter: drop-shadow(0 0 3px #9fe6ff); }
  .sk2.situ { animation: situ 0.9s ease-in-out infinite; }
  .b.atk { flex: 0 0 calc(130px * var(--u)); height: 100%; min-height: 0; border-radius: 16px; flex-direction: column; gap: 0; font-size: calc(18px * var(--u)); padding: 0; }
  .chpop { position: absolute; right: calc(40px * var(--u)); bottom: calc(70px * var(--u)); font: 900 22px var(--font); color: #ffe46a; text-shadow: 0 0 6px #e6b81e, 0 2px 0 #000; animation: up 1.4s ease-out forwards; pointer-events: none; }
  /* 🌟 오라 층 (요청 #20): 몸 그림은 숨기고 오라만 · 몸(.spr z 10+)보다 아래 · 공격하러 달려가는 동안은 숨김 */
  .aul { position: absolute; left: 0; top: 0; transform: translate(-50%, -100%); pointer-events: none; }
  .aul :global(.hs > i) { visibility: hidden; } .aul.off { opacity: 0; transition: opacity 0.1s; }
  /* 문제 카드 = 아래 스킬 줄까지 덮음 (📜 ❓#8 선생님 「덮기」 · 열린 동안 스킬 못 누름 · 공격 단추 · 자동 공격 그대로 · 닫으면 스킬) */
  .sk2 .pv { display: block; font: 800 calc(9.5px * var(--u)) var(--font-plain); font-style: normal; color: #ffe9b0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .sk2 .pv.gold { color: #ffd34d; text-shadow: 0 0 4px #b8860b, 0 1px 0 #000; }
  .sk2 { -webkit-touch-callout: none; user-select: none; }
  .peekc { position: absolute; z-index: 40; bottom: calc(100% + 10px); left: 50%; transform: translateX(-50%); width: max-content; max-width: 260px; display: flex; flex-direction: column; gap: 3px; padding: 8px 12px; border-radius: 12px; border: 2px solid #e2b04a; background: #1d1220f2; color: #fff; font: 700 13px var(--font-plain); text-align: left; white-space: normal; box-shadow: 0 6px 18px #000a; pointer-events: none; filter: none; }
  .peekc b { font: 900 15px var(--font); color: #ffd98a; } .peekc .pl { color: #ffe9b0; font-weight: 800; } .peekc small { font: 700 12px var(--font-plain); color: #cfe6ff; } .peekc .why { color: #ff9a8a; }
  /* ── 📜 요청 #24 UI v2 ── */
  .gear { width: 40px; height: 40px; border-radius: 12px; border: 2px solid #c9953e; background: #1d1220e6; font-size: 22px; line-height: 1; padding: 0; color: #ffe9b0; }
  .tr { flex-direction: column; align-items: flex-end; }
  .gmenu { display: flex; flex-direction: column; gap: 4px; padding: 8px; border-radius: 12px; border: 2px solid #c9953e; background: #1d1220f2; }
  .gmenu button { min-height: 40px; padding: 0 12px; border-radius: 10px; border: 2px solid #8a6a3a; background: #3a2618; color: #fff2d6; font: 800 14px var(--font-plain); text-align: left; } .gmenu button.off { filter: grayscale(0.6); }
  .gmenu .gr { font: 700 12px var(--font-plain); color: #ffd0e0; padding: 0 4px; }
  .hpb { position: absolute; left: -26px; width: 52px; z-index: 20; display: flex; flex-direction: column; align-items: center; gap: 1px; pointer-events: none; }
  .hpb .hn { font: 800 9px var(--font-plain); color: #eaffe4; text-shadow: 0 1px 0 #000, 0 0 3px #000; }
  .hpb.low .thin.hp b { background: #ff2a2a; } .hpb.low .hn { color: #ff6a5a; } .hpb.low .thin.hp, .hpb.low .hn { animation: lowpulse var(--lb, 1.2s) ease-in-out infinite; }
  /* 🩸 📜 요청 #75 체력 30% 아래 = 막대 · 이름표 빨강 맥박(밝아졌다 돌아옴) · 헐떡임(시트 pant 줄 · 느리게) + 살짝 앞으로 숙임 + 땀방울 */
  @keyframes lowpulse { 0%, 100% { filter: none; } 50% { filter: brightness(1.7) drop-shadow(0 0 5px #ff2a2a); } }
  .tag.low { animation: lowtag var(--lb, 1.2s) ease-in-out infinite; } @keyframes lowtag { 0%, 100% { box-shadow: 0 0 0 2px #ff2a2a, 0 0 6px #ff2a2a; } 50% { box-shadow: 0 0 0 2px #ff6a5a, 0 0 16px #ff2a2a; background-color: #6a0a0acc; } }
  .hero.lowp .spr { rotate: 4deg; transform-origin: 50% 100%; }
  .hero.lowp .spr :global(i.anim[data-pose='pant']) { animation-duration: var(--lb, 1.2s); }
  .sweat { position: absolute; left: 10px; z-index: 21; font-style: normal; font-size: 12px; pointer-events: none; animation: sweat var(--lb, 1.2s) ease-in infinite; }
  @keyframes sweat { 0% { opacity: 0; translate: 0 -4px; } 30% { opacity: 1; } 100% { opacity: 0; translate: 3px 10px; } }
  @media (prefers-reduced-motion: reduce) { .tag.low, .sweat { animation: none; } .sweat { opacity: 0.8; } }
  .tag { left: -46px; width: 92px; padding: 0; background: none; box-shadow: none !important; gap: 2px; }
  .tag > b { display: flex; align-items: center; justify-content: center; gap: 2px; font: 800 10px var(--font-plain); text-shadow: 0 1px 0 #000, 0 0 3px #000, 0 0 3px #000; }
  .tag .ar { position: relative; display: block; width: 70%; margin: 0 auto; }
  .tag .az { position: absolute; right: -12px; top: -6px; font-size: 10px; font-style: normal; filter: drop-shadow(0 0 3px #ffd34d); }
  .tag.aimed > b { color: #ff8a7a !important; } .tag.low > b { color: #ff6a5a; } .tag.wk > b { text-shadow: 0 0 6px var(--fc), 0 1px 0 #000; }
  .stage.q .tag { transform: none; }
  .card { left: 26.5%; top: 2%; bottom: 0; width: 47%; animation: rise 0.32s cubic-bezier(.2,.9,.3,1.1); transform-origin: 50% 100%; transition: translate 0.2s ease-out; }
  .card.drag { transition: none; }
  .card.fold { visibility: hidden; transition: translate 0.22s ease-in, visibility 0s 0.22s; } /* 📜 #90 접힘 = 아래로 내려가 숨음(지워지지 않음) */
  .foldbar { position: absolute; z-index: 27; left: 50%; bottom: calc(2% + max(48px, calc(54px * var(--u, 1))) + 6px); translate: -50% 0; display: flex; gap: 8px; align-items: center; padding: 5px 16px; border-radius: 12px 12px 4px 4px; border: 3px solid #b88a4a; background: #f6ecd6; color: #4a3010; font-weight: 800; font-size: calc(var(--u, 1) * 13px); box-shadow: 0 3px 10px #0008; animation: foldbar 1.6s ease-in-out infinite; white-space: nowrap; }
  .foldbar b { font-weight: 700; color: #7a5a2a; } @keyframes foldbar { 50% { box-shadow: 0 3px 10px #0008, 0 0 0 3px #f0c04099, 0 0 16px #f0c040aa; } }
  @keyframes rise { from { transform: translateY(100%); } }
  .btns.v2 { justify-content: space-between; gap: 0; z-index: 27; } /* 카드 위 = 아래 단추 줄(가운데 = ✅ 제출이 카드 아래 끝에 얹힘) */
  .orbs.flash { animation: gflash 0.45s; }
  .btns.v2 .b.atk { flex: 0 0 22%; }
  .btns.v2 .b.quiz { position: absolute; left: 50%; transform: translateX(-50%); width: calc(47% * 0.94 / 0.97); max-width: 41%; height: 100%; z-index: 30; }
  .btns.v2 .b.quiz.go { border-color: #2f8a3a; background: linear-gradient(#7ddc6a, #2faa3a); color: #0a2a0a; text-shadow: none; } .btns.v2 .b.quiz.go:disabled { background: linear-gradient(#b8c8a8, #8a9a7a); border-color: #6a7a5a; color: #3a4a3a; }
  .b.atk.tg { background: linear-gradient(#3a3a4a, #22222e); border-color: #8a8aa0; font-size: calc(14px * var(--u)); } .b.atk.tg.on { border-color: #ffd34d; background: linear-gradient(#6a5a2a, #3a2e10); color: #ffe9b0; } .b.atk.tg small { font: 800 calc(11px * var(--u)) var(--font-plain); }
  .skw { position: relative; flex: 0 0 22%; height: 100%; }
  .b.skb { width: 100%; height: 100%; min-height: 0; flex-direction: column; gap: 2px; border-color: #8fd0ff; background: linear-gradient(#3a6ac8, #16285a); font-size: calc(17px * var(--u)); }
  .b.skb.hot { box-shadow: 0 0 16px #8fe0ff, 0 3px 0 #0a1430; animation: glow 1.1s ease-in-out infinite; } .b.skb.on { filter: brightness(1.2); }
  .orbs { display: flex; gap: 1px; padding: 0 6px; border-radius: 8px; background: #0006; } .orbs i { font-style: normal; font-size: calc(14px * var(--u)); filter: grayscale(1) brightness(0.55); } .orbs i.on { filter: drop-shadow(0 0 4px #ffd34d); }
  .ring.skm { position: absolute; right: 0; bottom: calc(100% + 8px); width: max-content; max-width: none; flex-direction: row; gap: 6px; padding: 8px; border-radius: 14px; border: 2px solid #8fd0ff; background: #0d1830f0; visibility: hidden; opacity: 0; transform: translateY(8px); transition: opacity 0.15s, transform 0.15s; z-index: 32; }
  .ring.skm.open { visibility: visible; opacity: 1; transform: none; }
  .ring.skm .sk2 { flex: 0 0 calc(124px * var(--u)); height: calc(64px * var(--u)); }
  /* 시안 = 아래 세 단추 같은 폭 알약 · 낮게 */
  .btns.v2 { height: max(48px, calc(54px * var(--u))); }
  .btns.v2 .b { border-radius: 999px; flex-direction: row; gap: 8px; font-size: calc(18px * var(--u)); }
  .btns.v2 .b.atk { flex: 0 0 27%; } .btns.v2 .skw { flex: 0 0 27%; } .btns.v2 .b.quiz { width: 27%; max-width: none; }
  .btns.v2 .b .ai { font-size: calc(22px * var(--u)); }
  .btns.v2 .b.atk.stopb { font-size: calc(20px * var(--u)); }
  .b.skb { background: linear-gradient(#2a2a36, #14141c); border-color: #8a8aa0; color: #fff; }
  .sw { position: relative; display: inline-block; width: 40px; height: 22px; border-radius: 11px; background: #555; border: 2px solid #ddd; font-style: normal; } .sw b { position: absolute; left: 2px; top: 2px; width: 14px; height: 14px; border-radius: 50%; background: #fff; transition: left 0.15s; } .sw.on { background: #2faa3a; } .sw.on b { left: 20px; }
  /* ⚡ 충전 기믹 (요청 #31) */
  .stage :global(.atb-burst) { position: absolute; z-index: 39; width: 72px; height: 72px; margin: -36px 0 0 -36px; pointer-events: none; background: var(--fx-burst) no-repeat 0 0 / 600% 100%; mix-blend-mode: screen; image-rendering: pixelated; animation: afx-orb 0.42s steps(6, jump-none) 1 forwards; } /* 🎨 charge-burst */
  .stage :global(.atb-burst.g) { filter: hue-rotate(-150deg) saturate(1.6) brightness(1.1); }
  @keyframes burst { from { transform: scale(0.3); opacity: 1; } to { transform: scale(2.2); opacity: 0; } }
  .b.skb { position: relative; overflow: visible; }
  /* 🐞 #74 ② 가득 고리 = 충전 구슬 줄에 붙어 제자리 (전: 넓은 스킬 단추에 정사각 칸을 늘려 고리 조각 · 반짝이가 단추 위를 떠다님) · 칸 정사각 그대로 · 고리(칸 너비 75%) = 구슬 줄 너비 */
  .orbs { position: relative; }
  .ringfx { position: absolute; left: 50%; top: 50%; width: 136%; aspect-ratio: 1; transform: translate(-50%, -50%); pointer-events: none; background: var(--fx-ring) no-repeat 0 0 / 600% 100%; mix-blend-mode: screen; image-rendering: pixelated; animation: afx-orb 0.9s steps(6, jump-none) infinite; }
  @property --a { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
  @keyframes ringspin { to { --a: 360deg; } }
  .fullmsg { position: absolute; right: 1.5%; bottom: calc(100% + 8px); z-index: 33; padding: 4px 14px; border-radius: 12px; border: 2px solid #8fe0ff; background: #0d1830f0; color: #dff6ff; font: 900 15px var(--font); white-space: nowrap; animation: bigin 0.25s ease-out; pointer-events: none; }
  .need1 { margin-left: 4px; font: 800 calc(9px * var(--u)) var(--font-plain); color: #ffd98a; white-space: nowrap; }
  .card.suck { transition: transform 0.45s cubic-bezier(.6,0,.9,.4), opacity 0.45s ease-in; transform: scale(0.04) rotate(540deg); transform-origin: 50% 45%; opacity: 0; }
  @media (prefers-reduced-motion: reduce) { .ringfx { animation: none; } }
  /* 🛡 실드 속성 강조 (요청 #32) */
  .shfly { position: absolute; z-index: 43; pointer-events: none; transform: translate(-50%, -50%); animation: shfly 0.42s cubic-bezier(.5,0,.8,.4) forwards; filter: drop-shadow(0 0 14px #fff8); }
  @keyframes shfly { 0% { transform: translate(-50%, -50%) scale(0.2); opacity: 0; } 22% { transform: translate(-50%, -50%) scale(1.08); opacity: 1; } 45% { transform: translate(-50%, -50%) scale(1); } 100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(0.33); opacity: 1; } }
  .cell2.fl { animation: cflash 0.26s ease-out; } @keyframes cflash { 0% { filter: drop-shadow(0 0 2px var(--fc)) brightness(2.2); scale: 1.3; } 100% { scale: 1; } }
  @media (prefers-reduced-motion: reduce) { .shfly { animation-duration: 0.01s; } }
  /* 🛡 반응 막기 (요청 #35) */
  .reactb { position: absolute; z-index: 34; left: 50%; top: 2%; transform: translateX(-50%); padding: 6px 18px; border-radius: 14px; border: 3px solid #fff; background: var(--rc, #3a6ac8); color: #fff; font: 900 clamp(14px, calc(var(--lvh, 1vh) * 4.6), 20px) var(--font); text-shadow: 0 2px 0 #0008; box-shadow: 0 0 18px var(--rc, #8fd0ff); white-space: nowrap; animation: blink 0.8s ease-in-out infinite; pointer-events: none; }
  .reactb.heal { --rc: #2faa5a; }
  .tgline { position: absolute; z-index: 21; left: 50%; top: 2%; transform: translateX(-50%); padding: 3px 12px; border-radius: 10px; background: #2a0a0ae6; border: 2px solid #ff5a4a; color: #ffe0d8; font: 800 13px var(--font-plain); white-space: nowrap; pointer-events: none; }
  .tgline.special { border-color: #b07aff; background: #1d0a2ae6; color: #eadcff; }
  .chbar { position: relative; width: 70%; height: 14px; border-radius: 7px; background: #1d0a2acc; border: 2px solid #b07aff; overflow: hidden; }
  .chbar i { position: absolute; left: 0; top: 0; bottom: 0; background: linear-gradient(90deg, #7a3aff, #d08aff); transition: width 0.1s linear; } .chbar span { position: relative; display: block; text-align: center; font: 800 10px var(--font-plain); line-height: 10px; color: #fff; text-shadow: 0 1px 0 #000; }
  /* 🎨 atb-ui-parts: 공격 · 문제 풀이 아이콘 · 기력 홈 / 구슬 · 스킬 단추 3상태(보통 · 쓸 수 있음 · 열림) */
  .uic { width: 1.35em; height: 1.35em; object-fit: contain; image-rendering: pixelated; vertical-align: middle; filter: drop-shadow(0 1px 1px #0008); }
  .orbs { background: none; gap: 2px; } .orbs i { width: calc(17px * var(--u)); height: calc(17px * var(--u)); color: transparent; font-size: 0; background: var(--ui-orb0) center / contain no-repeat; filter: none; image-rendering: pixelated; } .orbs i.on { background-image: var(--ui-orb1); filter: drop-shadow(0 0 4px #8fe0ff); }
  .b.skb { border: 12px solid transparent; border-image: var(--ui-sk) 40 fill / 12px stretch; background: none; } .b.skb.hot { border-image-source: var(--ui-sk-rd); } .b.skb.on { border-image-source: var(--ui-sk-on); filter: none; }
  .b.skb.react { animation: rflash 0.8s ease-in-out infinite; border-color: var(--rc); box-shadow: 0 0 20px var(--rc); } @keyframes rflash { 50% { background: var(--rc); } }
  .tbarrier { position: absolute; z-index: 12; left: 0; width: 48%; top: 26%; height: 58%; pointer-events: none; animation: bup 0.4s ease-out; } /* 🎨 rage-barrier 돔 그림 */
  @media (prefers-reduced-motion: reduce) { .reactb, .b.skb.react { animation: none; } }
  /* 🌈 계열 덧효과 (요청 #36) */
  .pop.fam { font-size: 15px; color: #fff3c0; animation-duration: 0.8s; }
  .boss.burning :global(.sprite), .boss.burning .bflip { filter: drop-shadow(0 0 6px #ff7a2a) drop-shadow(0 -4px 8px #ffb84a); }
  .boss.burning::after { display: none; content: '🔥'; position: absolute; left: 50%; top: 10%; font-size: 22px; transform: translateX(-50%); animation: blink 0.8s ease-in-out infinite; pointer-events: none; }
  .boss.frost :global(.sprite), .boss.frost .bflip { filter: drop-shadow(0 0 8px #8fe0ff) saturate(0.6) brightness(1.15) hue-rotate(160deg); }
  /* 👹 분노 (요청 #37) */
  /* 😵 요청 #40 상태 = 머리 위에서 도는 이모지 2개 (그림 자리 atb-status-hero) */
  .stx { position: absolute; left: 0; z-index: 20; width: 52px; height: 16px; margin-left: -22px; pointer-events: none; font-style: normal; }
  .stx span { position: absolute; left: 50%; top: 50%; font-size: 21px; line-height: 1; translate: -50% -50%; animation: storb 1.6s linear infinite; filter: drop-shadow(0 1px 1px #000a); }
  .stx span + span { animation-delay: -0.8s; }
  @keyframes storb { 0% { transform: translateX(-20px) scale(0.8); } 25% { transform: translateX(0) scale(1.1); } 50% { transform: translateX(20px) scale(0.8); } 75% { transform: translateX(0) scale(0.6); opacity: 0.6; } 100% { transform: translateX(-20px) scale(0.8); } }
  @media (prefers-reduced-motion: reduce) { .stx span { animation: none; } .stx span + span { display: none; } }
  .hn2 { margin-left: 3px; font: 600 10px var(--font-plain); opacity: 0.75; } /* 👥 파티원 실명 옆 용사 이름 (요청 #48 덧) */
  /* 🎯 📜 요청 #50 카운터 단추 · 임무 · 속성 브레이크 · 눈빛 컷인 · 슬로 모션 · 약점 크게 */
  .reactb.mini { padding: 3px 12px; font-size: clamp(11px, calc(var(--lvh, 1vh) * 3.4), 15px); border-width: 2px; animation: none; }
  .ctrno { position: absolute; z-index: 60; left: 50%; top: 12%; translate: -50% 0; padding: 4px 14px; border-radius: 12px; background: #2a2a34e6; border: 2px solid #8a8a96; color: #e0e0ea; font: 800 13px var(--font); pointer-events: none; }
  .mis { position: absolute; z-index: 30; left: 1%; top: 1.5%; padding: 2px 10px; border-radius: 10px; background: #1a1424cc; border: 1px solid #ffffff44; font: 800 12px var(--font); pointer-events: none; }
  .mis.done { background: linear-gradient(#4ad07a, #1e8a44); border-color: #c8ffd8; animation: ctrpop 0.3s ease-out; }
  .b.skb.brkglow { box-shadow: 0 0 18px 4px var(--fc2), inset 0 0 0 2px var(--fc2); }
  .hero .tag.famflash { animation: famfl 0.35s steps(2) 3; } @keyframes famfl { 50% { filter: drop-shadow(0 0 10px var(--fc)) brightness(1.6); } }
  .eye { position: absolute; z-index: 70; left: 0; right: 0; top: 30%; height: 26%; pointer-events: none; overflow: hidden; background: linear-gradient(90deg, #000c, #000e 50%, #000c); border-block: 3px solid var(--ec); animation: eyein 0.7s ease-out forwards; }
  .eye .face { position: absolute; left: 36%; top: 50%; width: 30%; aspect-ratio: 1; translate: -50% -50%; image-rendering: pixelated; filter: contrast(1.2); } /* 얼굴 = 눈 줄이 띠 가운데 */
  .eye .glint { position: absolute; top: 46%; width: 10%; aspect-ratio: 3; translate: -50% -50%; border-radius: 50%; background: radial-gradient(closest-side, #fff, var(--ec) 45%, #0000); mix-blend-mode: screen; animation: glint 0.7s ease-out; } .eye .glint.l { left: 32%; } .eye .glint.r { left: 40%; }
  .eye .eyet { white-space: nowrap; max-width: 60%; } /* 📜 #80 */
  .eye .eyet { position: absolute; right: 3%; top: 50%; translate: 0 -50%; font: 900 clamp(26px, calc(var(--lvh, 1vh) * 9), 48px) var(--font); color: var(--ec); -webkit-text-stroke: 3px #000; paint-order: stroke; text-shadow: 0 0 14px var(--ec); letter-spacing: 1px; animation: eyet 0.7s ease-out; }
  .eye small { position: absolute; right: 5%; bottom: 8%; font: 800 14px var(--font); color: #fff; }
  @keyframes eyein { 0% { clip-path: inset(50% 0); } 15% { clip-path: inset(0 0); } 85% { opacity: 1; } 100% { opacity: 0; } }
  @keyframes glint { 0%, 30% { opacity: 0; scale: 0.4; } 45% { opacity: 1; scale: 1.6; } 100% { opacity: 0; } }
  @keyframes eyet { from { translate: 30% -50%; opacity: 0; } 25% { translate: 0 -50%; opacity: 1; } }
  .stage.slowmo { filter: saturate(1.4) contrast(1.15); } .stage.slowmo .hero, .stage.slowmo .boss { transition-duration: 1.2s; }
  .pop.weakbig { font-size: 40px; color: #ff4a3a; -webkit-text-stroke: 2px #fff; paint-order: stroke; text-shadow: 0 0 12px #ff2a1a; }
  .wkfx { position: absolute; z-index: 22; top: 34%; translate: -50% -50%; pointer-events: none; animation: wkfx 0.6s ease-out forwards; } @keyframes wkfx { from { scale: 0.4; opacity: 1; filter: brightness(2); } to { scale: 1.6; opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .ctr, .brk.front, .hero .tag.famflash, .eye .glint, .eye .eyet { animation: none; } }
  /* 💚 요청 #46 힐 = 초록 반짝 · 숫자 */
  .hero.healed .spr { filter: drop-shadow(0 0 8px #5aff8a) brightness(1.15); }
  .pop.heal { color: #7dff9a; text-shadow: 0 0 6px #0a5a1a, 0 2px 0 #000; }
  .pop.heal.big { font-size: 22px; }
  .pop.heal.sm { font-size: 11px; opacity: 0.85; }
  /* 🛡 요청 #39 가장자리 = 남은 체력 단계(70 · 50 · 30%) · 맞음 번쩍(피해 비율) · 30% 아래 쿵쿵 */
  .hedge { position: absolute; inset: 0; z-index: 16; pointer-events: none; transition: box-shadow 0.6s, opacity 0.6s; }
  .hedge.lv1 { box-shadow: inset 0 0 40px 4px #ff1a1a40; }
  .hedge.lv2 { box-shadow: inset 0 0 54px 8px #ff1a1a70; }
  .hedge.lv3 { box-shadow: inset 0 0 46px 6px #ff1a1a70; animation: edgepulse var(--lb, 1.2s) ease-in-out infinite; } /* 📜 #75 30% 아래 = 옅은 테 맥박 · 15% 아래 = 조금 진하게 */
  .hedge.lv4 { box-shadow: inset 0 0 64px 12px #ff1a1aa8; animation: edgepulse var(--lb, 1.2s) ease-in-out infinite; }
  @keyframes edgepulse { 50% { opacity: 0.55; } }
  .hedge .bt { position: absolute; inset: 0; box-shadow: inset 0 0 90px 24px #ff0000; opacity: 0; }
  .hedge.beat .bt { animation: hbeat 0.6s ease-out; }
  @keyframes hbeat { 0% { opacity: 0; } 12% { opacity: 0.85; } 30% { opacity: 0.15; } 45% { opacity: 0.6; } 100% { opacity: 0; } }
  .hflash { position: absolute; inset: 0; z-index: 17; pointer-events: none; border: 6px solid #ff2a1a; box-shadow: inset 0 0 80px 20px #ff1a0a; opacity: 0; animation: hfl 0.35s ease-out; }
  @keyframes hfl { 0% { opacity: var(--a, 0.6); } 100% { opacity: 0; } }
  /* 🎯 조준 원 = 4초 동안 바깥 → 안 (--k 1 → 0) · 마지막 3초 숫자 · 광역 = 주황 · 특수 = 보라 */
  .aimring { position: absolute; left: 0; z-index: 22; width: 64px; height: 64px; margin: -32px 0 0 -32px; border-radius: 50%; border: 3px solid #ff3a2a; box-shadow: 0 0 12px #ff3a2a, inset 0 0 8px #ff3a2a88; transform: scale(calc(0.7 + var(--k) * 1.8)); pointer-events: none; transition: transform 0.12s linear; }
  .aimring.aoe { border-color: #ff8a2a; box-shadow: 0 0 12px #ff8a2a; }
  .aimring.special { border-color: #b07aff; box-shadow: 0 0 12px #b07aff; }
  .bsay { position: absolute; top: 18%; z-index: 40; transform: translateX(-50%); max-width: 46%; margin: 0; padding: 5px 12px; border-radius: 12px; background: #fff8e6; color: #3a2614; border: 2px solid #b88a4a; font: 800 14px var(--font-plain); text-align: center; box-shadow: 0 4px 10px #0007; pointer-events: none; animation: bsay 0.3s ease-out; }
  .bsay.rage { background: #ffe2dc; border-color: #c0392b; color: #6a0f08; } .bsay.down { background: #f0f6ff; border-color: #6a8ad0; }
  @keyframes bsay { from { transform: translate(-50%, 8px) scale(0.85); opacity: 0; } }
  /* 🗺 조우 = 보스가 위에서 쿵 (흔들 · 먼지 · 요청 #69) */
  .boss.drop { animation: bdrop 0.55s cubic-bezier(.5,0,.8,.4) both, bthud 0.35s ease-out 0.55s; z-index: 61; }
  .boss.drop::after { content: ''; position: absolute; left: 10%; right: 10%; bottom: -4%; height: 18%; border-radius: 50%; background: radial-gradient(#d8c8a0cc, #0000 70%); animation: dust 0.7s ease-out 0.5s both; pointer-events: none; }
  @keyframes bdrop { from { transform: translate(-50%, -240%); } to { transform: translate(-50%, -100%); } }
  @keyframes bthud { 30% { transform: translate(calc(-50% - 4px), calc(-100% + 3px)); } 60% { transform: translate(calc(-50% + 4px), calc(-100% - 2px)); } }
  @keyframes dust { from { transform: scale(0.3); opacity: 1; } to { transform: scale(1.8); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .boss.drop, .boss.drop::after { animation: none; } }
  .aimring b { position: absolute; left: 50%; top: 0; font: 900 30px/1 var(--font); color: #fff; text-shadow: 0 0 6px #ff1a1a, 0 0 2px #000, 0 2px 0 #000; transform: translate(-50%, -50%) scale(calc(1 / (0.7 + var(--k) * 1.8))); }
  .ringx { position: absolute; left: 0; z-index: 19; pointer-events: none; }
  .ringx i { position: absolute; left: -14px; top: -3px; width: 28px; height: 6px; border-radius: 3px; background: #ffd0c8; box-shadow: 0 0 8px #ff3a2a; rotate: var(--r); animation: rx 0.5s ease-out forwards; }
  @keyframes rx { 0% { translate: 0 0; opacity: 1; } 100% { translate: calc(cos(var(--r)) * 48px) calc(sin(var(--r)) * 48px); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .hedge.lv3, .hedge.lv4 { animation: none; } .hedge .bt, .hflash, .ringx i { animation: none; } .aimring { transition: none; } }
  .ragedge { position: absolute; inset: 0; z-index: 15; pointer-events: none; box-shadow: inset 0 0 36px 4px #ff1a1a55; } /* 📜 #76 분노 중 = 가장자리만 옅게 (맥박 없음) · 들어갈 때 = .rageburst 한 번 */
  .rageburst { position: absolute; inset: 0; z-index: 20; pointer-events: none; background: radial-gradient(ellipse at 70% 50%, #ff1a1a00 30%, #ff1a1aaa 100%); box-shadow: inset 0 0 120px 30px #ff1a1a; animation: rburst 0.9s ease-out forwards; } @keyframes rburst { from { opacity: 1; } to { opacity: 0; } }
  @keyframes rpulse { 50% { box-shadow: inset 0 0 90px 22px #ff1a1acc; } }
  .boss.raging :global(.sprite), .boss.raging .bflip { filter: drop-shadow(0 0 8px #ff2a1a) drop-shadow(0 0 16px #ff2a1a88) saturate(1.3); }
  .boss.raging::before { display: none; content: '💨'; position: absolute; left: 30%; top: 4%; font-size: 20px; opacity: 0.85; animation: steam 1.2s ease-out infinite; pointer-events: none; } @keyframes steam { from { transform: translate(0, 0); opacity: 0.9; } to { transform: translate(-8px, -26px); opacity: 0; } }
  .rhp.rage :global(.b .cur) { background: linear-gradient(90deg, #7a0a0a, #c8100a); box-shadow: 0 0 8px #ff1a1a; }
  .calmb { padding: 1px 10px; border-radius: 8px; background: #3a0606e6; border: 1px solid #ff5a4a; font: 800 11px var(--font-plain); color: #ffd8d0; } .calmb.on { background: #06283ae6; border-color: #8fe0ff; color: #dff6ff; }
  .bigmsg.rage { border-color: #ff5a4a; background: linear-gradient(#a8100aee, #4a0606ee); font-size: clamp(30px, calc(var(--lvh, 1vh) * 12), 56px); }
  @media (prefers-reduced-motion: reduce) { .ragedge, .boss.raging::before { animation: none; } }
  .boss.cursed :global(.sprite), .boss.cursed .bflip { filter: drop-shadow(0 0 8px #6a2aa8) brightness(0.8) saturate(0.7); } /* 🌑 저주 · 그림 자리 atb-status-fx */
  /* 👹 몬스터 피격 손맛 (📜 요청 #38) · 숫자 크기 (요청 #42 = 내 것 2배 · 친구 0.7배 옅게) */
  .pop.dmg { font: 900 22px var(--font); -webkit-text-stroke: 1px #000; paint-order: stroke fill; }
  .pop.dmg.me { font-size: 40px; -webkit-text-stroke: 3px #000; text-shadow: 0 3px 0 #000, 0 0 10px #0009; animation: dmgup 0.9s cubic-bezier(.2,1.4,.4,1) forwards; z-index: 27; }
  .pop.dmg.fr { font-size: 15px; opacity: 0.7; animation-duration: 0.6s; }
  .pop.dmg.norm { color: #fff; } .pop.dmg.crit { color: #ffe066; } .pop.dmg.crit.me { font-size: 56px; } .pop.dmg.weak { color: #ff4a3a; }
  .pop.dmg.sk { color: #fff; } .pop.dmg.sk.me { font-size: 50px; } .pop.dmg.sk.fr { font-size: 19px; }
  .pop.dmg.ult { color: #ffd34d; text-shadow: 0 0 12px #ffb84a, 0 3px 0 #6a3a00; } .pop.dmg.ult.me { font-size: 64px; } .pop.dmg.ult.fr { font-size: 22px; }
  .pop.dmg.miss { color: #ccc; }
  .pop.dmg.sum { font-size: 30px; } .pop.dmg.sum.me { font-size: 58px; } .pop.dmg.sum.fr { font-size: 20px; }
  @keyframes dmgup { 0% { opacity: 1; transform: translate(-50%, 10px) scale(0.6); } 18% { transform: translate(-50%, -26px) scale(1.25); } 35% { transform: translate(-50%, -20px) scale(1); } 100% { opacity: 0; transform: translate(-50%, -60px) scale(1); } }
  /* 🎨 #74 ③ 스킬 메뉴 = 문제 카드 · 정찰 카드와 같은 양피지 칸 (새 꼴 없음 · 같은 테두리 #b88a4a · 바탕 · 갈색 글자 · 칸 = 보기 칸 꼴) · 스킬 종류 = 왼쪽 색 띠 */
  .ring.skm { border: 3px solid #b88a4a; background: radial-gradient(ellipse at 50% 40%, #fbf0d6 0%, #f1dfb6 70%, #e2c995 100%); box-shadow: 0 0 0 2px #5a3a1a, 0 10px 24px #0008; }
  .ring.skm .sk2 { --acc: #3a6ac8; border: 2px solid #c9a36a; border-left: 6px solid var(--acc); border-radius: 10px; background: #fff3d6; color: #3a2614; box-shadow: 0 3px 0 #b08a52; }
  .ring.skm .sk2.role { --acc: #2a9a84; } .ring.skm .sk2.heal { --acc: #d0402a; } .ring.skm .sk2.aura { --acc: #c8a82a; } .ring.skm .sk2.awk { --acc: #e09a1e; } .ring.skm .sk2.revive { --acc: #d0508a; } .ring.skm .sk2.tier4 { --acc: #c8762a; }
  .ring.skm .sk2 .nm { text-shadow: none; } .ring.skm .sk2 .nm small { color: #6a4a20; } .ring.skm .sk2 .pv { color: #7a4e10; } .ring.skm .sk2 .pv.gold { color: #9a6a00; text-shadow: none; }
  .ring.skm .sk2.dis, .ring.skm .sk2:disabled { filter: grayscale(0.9); opacity: 0.55; }
  .ring.skm .sk2 .need1 { color: #8a4a0a; }
  /* ── 📜 #91 겹침 정리 (bughunt-1121) ── */
  .tag > b .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 62px; }
  .hpb .hn .lv { margin-left: 3px; font: 700 8px var(--font-plain); color: #cfe; opacity: 0.85; }
  .hero.mine .tag > b { padding: 0 4px; border-radius: 6px; box-shadow: 0 0 0 1.5px #e2b04a; background: #0008; }
  .stonek { display: none; }
  .aimring { z-index: 15; transform: scale(calc(0.7 + var(--k) * 0.8)) !important; } /* ④ 조준 원 = 몸 크기 안 · 이름표(20) 아래 */
  .stage .bigmsg, .stage .bigmsg.note, .stage .bigmsg.sosmsg, .stage .bigmsg.rage, .stage .bigmsg.weak, .stage .bigmsg.slow { top: 1%; transform: translate(-50%, 0); max-width: 62%; padding: 2px 18px; border-radius: 12px; border-width: 2px; font-size: clamp(15px, calc(var(--lvh, 1vh) * 5.4), 22px); line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } /* ⑨ ⑫ 큰 알림 = 위 가운데 띠 한 줄 (보스 이름 · 체력 · 이름표 안 가림) */
  .bsay { top: 53%; max-width: 26%; transform: translateX(calc(-100% - 6px)); } /* ⑨ 보스 대사 = 보스 왼쪽 빈자리 (이름 · 체력 · 분노 줄 · 실드 칸 안 가림 · 파티 오른쪽 끝 앞까지) */
  .stage.meet .bossui { z-index: 62; } /* 덤 · 조우 때 떨어지는 보스(61)가 이름 · 체력 막대 뒤로 */
  .stage:has(.bigmsg) :is(.tgline, .reactb.mini, .weakb) { visibility: hidden; } /* 한 번에 하나 = 큰 알림이 떠 있는 1 ~ 2초는 위 띠를 잠깐 숨김 */
  /* 🌀 📜 #92 10분 상한 */
  @keyframes sagein { from { opacity: 0; translate: -10px 0; } }
  .capt { position: absolute; z-index: 30; left: 50%; top: 9%; translate: -50% 0; padding: 1px 12px; border-radius: 10px; background: #2a1a50e6; border: 2px solid #b89aff; color: #fff; font: 900 15px var(--font); letter-spacing: 1px; pointer-events: none; }
  .stage.capon::before { content: ''; position: absolute; inset: 0; z-index: 8; pointer-events: none; box-shadow: inset 0 0 60px 18px #2a0a4acc; animation: capedge 2.4s ease-in-out infinite; } @keyframes capedge { 50% { box-shadow: inset 0 0 80px 26px #3a0a5add; } }
  @media (prefers-reduced-motion: reduce) { .stage.capon::before { animation: none; } }
  /* ── 📜 #102 ① ④ 단추 줄 = 공격 · 스킬 · 문제 풀이(금색 · 구슬 위) · 상황 = 스킬 단추 변신 ── */
  .btns.v3 { left: 8px; right: 8px; bottom: 4px; height: 56px; display: flex; gap: 6px; align-items: flex-end; justify-content: flex-start; }
  .btns.v3 .b { height: 56px; min-height: 56px; border-radius: 12px; border: 2px solid #0b0d12; border-image: none; background: linear-gradient(#3a3f4d, #262a34); color: #f2f3f5; box-shadow: 0 3px 0 #000; font: 900 16px var(--font-plain); display: flex; align-items: center; justify-content: center; gap: 6px; padding: 0 10px; text-shadow: none; flex-direction: row; animation: none; }
  .btns.v3 .b .uic { width: 26px; height: 26px; }
  .btns.v3 .b.atk { flex: 0 0 26%; position: static; transform: none; width: auto; }
  .btns.v3 .b.atk.hot { background: linear-gradient(#4a5060, #2e3340); outline: 3px solid #f5b84a; outline-offset: 1px; }
  .btns.v3 .b.atk.stopb { background: linear-gradient(#ff6a4a, #c8261e); color: #fff; }
  .btns.v3 .skw { flex: 0 0 26%; height: 56px; position: relative; }
  .btns.v3 .b.skb { width: 100%; }
  .btns.v3 .b.skb.on { outline: 3px solid #f5b84a; outline-offset: 1px; }
  .btns.v3 .b.skb .badge { position: absolute; top: -10px; left: 8px; height: 24px; min-width: 24px; padding: 0 4px; border-radius: 12px; background: #f5b84a; border: 2px solid #0b0d12; display: flex; align-items: center; justify-content: center; font-size: 14px; animation: v3pz 1s infinite; }
  @keyframes v3pz { 50% { transform: scale(1.12); } }
  .btns.v3 .b.quiz.main { flex: 1; position: relative; left: auto; transform: none; width: auto; max-width: none; background: linear-gradient(#ffd47a, #f0a93a); color: #2a1a04; border-color: #5a3a08; }
  .btns.v3 .b.quiz.main:disabled { filter: grayscale(0.6); opacity: 0.7; }
  .btns.v3 .b.quiz.main .orbs { position: absolute; left: 50%; top: -15px; transform: translateX(-50%); display: flex; gap: 2px; padding: 1px 6px; border-radius: 999px; background: rgba(10, 12, 18, 0.85); border: 1px solid rgba(255, 255, 255, 0.18); }
  .btns.v3 .orbline { display: flex; align-items: center; height: 30px; margin-bottom: 13px; padding: 2px 8px; border-radius: 999px; background: rgba(10, 12, 18, 0.85); border: 1px solid rgba(255, 255, 255, 0.18); }
  .btns.v3 .orbline .orbs { position: static; display: flex; gap: 2px; }
  .btns.v3 .b.atk.tg { opacity: 0.75; } .btns.v3 .b.atk.tg .two { display: grid; line-height: 1.05; text-align: left; } .btns.v3 .b.atk.tg small { font-size: 12px; font-weight: 700; opacity: 0.85; }
  .btns.v3 .b.skb.morph { flex-direction: column; gap: 0; line-height: 1.1; background: linear-gradient(#ffcf6a, #e8902a); color: #2a1206; border-color: #fff1c2; animation: v3mg 0.7s infinite; }
  .btns.v3 .b.skb.morph .mt { font-size: 16px; } .btns.v3 .b.skb.morph small { font-size: 12px; font-weight: 800; }
  @keyframes v3mg { 0%, 100% { box-shadow: 0 3px 0 #000, 0 0 0 0 rgba(255, 200, 90, 0.9); } 50% { box-shadow: 0 3px 0 #000, 0 0 18px 6px rgba(255, 200, 90, 0.9); transform: translateY(-2px); } }
  .btns.v3 .skmore { position: absolute; right: -6px; top: -12px; width: 28px; height: 28px; border-radius: 50%; border: 2px solid #0b0d12; background: #262a34; color: #fff; font: 900 14px var(--font-plain); display: grid; place-items: center; z-index: 2; padding: 0; }
  .btns.v3.q { right: auto; width: calc(55% - 16px); }
  @media (prefers-reduced-motion: reduce) { .btns.v3 .b.skb.morph, .btns.v3 .b.skb .badge { animation: none; } }
  /* ── 📜 #102 ② 문제 카드 = 오른쪽 45%(최소 360px) · 아래에서 0.3초 · 전투는 왼쪽 55% ── */
  .stage .card { left: auto; right: 0; top: 0; bottom: 0; width: max(360px, 45%); animation: rise102 0.3s ease-out; transform-origin: 50% 100%; }
  @keyframes rise102 { from { transform: translateY(100%); } to { transform: none; } }
  .stage .bossui { transform: translateX(-50%); }
  .stage .boss { transition: left 0.3s ease, top 0.3s ease; }
  .stage.q .foldbar { left: 27.5%; }
  /* ── 📜 #102 ⑥ ⑦ 실드 칸 그림 · 홀리 방패 ── */
  .cell2 .slot { display: block; width: 40px; height: 40px; background-repeat: no-repeat; background-size: 500% 300%; image-rendering: pixelated; filter: drop-shadow(0 2px 0 #000); }
  /* ── 📜 #102 ⑩ 글자 최소 14px (읽는 글 · 숫자 막대 안의 작은 수치 = 12px 예외) ── */
  .stage .tag > b, .stage .tag > b .nm { font-size: 14px; } .stage .tag > b .nm { max-width: 72px; }
  .stage .tag { left: -50px; width: 100px; }
  .stage .hpb .hn { font-size: 12px; } .stage .hpb .hn .lv { font-size: 11px; }
  .stage :is(.tgline, .reactb, .mis, .ctrno, .calmb, .wbadge, .ordn, .gmenu .gr, .sage, .sage b, .peekc, .peekc span, .peekc small) { font-size: 14px; }
  .stage .pop.heal.sm { font-size: 14px; }
  .stage .sk2 .nm, .stage .sk2 .nm small, .stage .sk2 .pv, .stage .sk2 .need1 { font-size: 14px; }
  .btns.v3 .b.atk.tg small, .btns.v3 .b.skb.morph small { font-size: 13px; }
  .stage.q :is(.bigmsg, .tgline, .reactb, .weakb, .capt) { left: 27.5%; max-width: 52%; } /* 카드 열림 = 위 띠도 왼쪽 칸 가운데 */
  /* ── 🛡 #103 수호자 이름표 배지 ── */
  .gdb { font-style: normal; font-size: 12px; margin-left: 2px; filter: drop-shadow(0 1px 0 #000); }
  /* ── 📜 #102 스킬 메뉴 = 단추 줄 왼쪽 끝에 맞춤(가운데 스킬 단추 기준이면 왼쪽 밖으로 나감) · 카드 열림 = 왼쪽 칸 폭 안에서 줄 바꿈 ── */
  .btns.v3 .ring.skm { left: 0; right: auto; max-width: calc(100% - 4px); flex-wrap: wrap; justify-content: flex-start; }
  /* ── 📜 #102 접힌 카드 띠 = 문제 풀이 단추 오른쪽 위 (가운데면 내 이름표를 가림) ── */
  .stage:not(.q) .foldbar { left: auto; right: 1.5%; translate: 0 0; }
  /* ── 📜 UI-FINAL 1절 스킬 메뉴 = 스킬 위로 · 폭 206 · 화면 가로 50% 지점부터(이름표 안 덮음) · 줄 = 아이콘 · 이름 · 작은 설명 · 비용 ── */
  .btns.v3 .ring.skm { left: 50%; right: auto; width: 206px; max-width: none; flex-direction: column; flex-wrap: nowrap; gap: 4px; padding: 6px; }
  .btns.v3 .ring.skm { box-sizing: border-box; }
  .btns.v3 .ring.skm .sk2 { box-sizing: border-box; flex: 0 0 auto; width: 100%; height: auto; min-height: 48px; padding: 2px 8px; font-size: 14px; grid-template-columns: 26px 1fr auto; grid-template-rows: auto; line-height: 1.15; }
  .btns.v3 .ring.skm .sk2 .ic { grid-row: 1; font-size: 22px; }
  .btns.v3 .ring.skm .sk2 .nm small { display: none; }
  .btns.v3 .ring.skm .sk2 .co { grid-column: 3; grid-row: 1; }
  .btns.v3 .ring.skm .sk2 .nm, .btns.v3 .ring.skm .sk2 .nm small, .btns.v3 .ring.skm .sk2 .pv { font-size: 14px; }
  .btns.v3 .ring.skm .sk2 .co { font-size: 14px; }
  /* 3절 변신 단추 = 두 줄 14px 이상 · 퍼지는 고리 */
  .btns.v3 .b.skb.morph small, .btns.v3 .b.atk.tg small { font-size: 14px; }
  .btns.v3 .b.skb.morph { position: relative; overflow: visible; }
  .btns.v3 .b.skb.morph::after { content: ''; position: absolute; inset: -2px; border-radius: inherit; border: 3px solid #ffd77a; animation: mring 0.7s ease-out infinite; pointer-events: none; }
  @keyframes mring { from { opacity: 0.9; transform: scale(1); } to { opacity: 0; transform: scale(1.12, 1.35); } }
  @media (prefers-reduced-motion: reduce) { .btns.v3 .b.skb.morph::after { animation: none; opacity: 0; } }
  /* ── 💨 #108 몬스터 도망 = 오른쪽으로 밀리며 사라짐 0.8초 + 연기 ── */
  .boss.flee { animation: flee108 0.8s ease-in forwards !important; }
  .boss.flee::after { content: '💨'; position: absolute; left: -10%; bottom: 10%; font-size: 48px; animation: puff108 0.8s ease-out forwards; }
  @keyframes flee108 { 0% { transform: translateX(0); opacity: 1; } 20% { transform: translateX(-4%); } 100% { transform: translateX(120%); opacity: 0; } }
  @keyframes puff108 { from { opacity: 0.9; transform: scale(0.6); } to { opacity: 0; transform: translateX(-30px) scale(1.6); } }
  /* ── 🎨 그림 아이콘 (ui-ic4 · atb-counter-ui) ── */
  .mic { width: 30px; height: 30px; margin-right: 4px; vertical-align: middle; image-rendering: auto; filter: drop-shadow(0 1px 0 #0008); }
  .btns.v3 .b.skb.morph .mt { display: inline-flex; align-items: center; }
  .ic4 { width: 1.15em; height: 1.15em; vertical-align: middle; image-rendering: pixelated; }
  .bigmsg.burst { background: var(--burst) center / 100% 100% no-repeat !important; border: 0 !important; box-shadow: none !important; padding-left: 48px !important; padding-right: 48px !important; color: #3a1600 !important; text-shadow: 0 1px 0 #fff8 !important; }
  /* ── 🚪 #113 ‹ 나가기 · 확인 창 ── */
  .leaveb { position: absolute; z-index: 46; left: 1%; top: 1.5%; width: 48px; height: 48px; border-radius: 12px; border: 2px solid #6a5a3a; background: #1a1424dd; color: #ffe9b0; font: 900 28px/1 var(--font-plain); box-shadow: 0 2px 0 #000; }
  .stage:has(.leaveb) .mis { left: calc(1% + 56px); }
  .leavebg { position: absolute; inset: 0; z-index: 90; display: grid; place-items: center; background: #000a; }
  .leavebox { width: min(360px, 86%); padding: 16px; border-radius: 14px; background: #f6ecd6; border: 3px solid #b88a4a; box-shadow: 0 0 0 2px #5a3a1a, 0 10px 30px #000a; color: #2a1a04; text-align: center; font: 700 14px var(--font-plain); }
  .leavebox b { display: block; font: 900 18px var(--font-plain); margin-bottom: 6px; } .leavebox p { margin: 0 0 12px; line-height: 1.4; }
  .lbtn { display: flex; gap: 8px; } .lbtn button { flex: 1; height: 48px; border-radius: 12px; font: 900 16px var(--font-plain); box-shadow: 0 3px 0 #000; }
  .lbtn .go { border: 2px solid #5a1a10; background: #d9603a; color: #fff; } .lbtn .stay { border: 2px solid #5a3a08; background: linear-gradient(#ffd47a, #f0a93a); color: #2a1a04; }
  /* ── 📜 #114 ① 충전 0 = 「문제 풀이」 단추 금빛 맥박 (자동으로 안 열림) ── */
  .btns .b.quiz.pulse0 { animation: q0pulse 0.9s ease-in-out infinite; }
  @keyframes q0pulse { 0%, 100% { box-shadow: 0 3px 0 #000, 0 0 0 0 rgba(255, 210, 100, 0.9); } 50% { box-shadow: 0 3px 0 #000, 0 0 16px 6px rgba(255, 210, 100, 0.95); filter: brightness(1.12); } }
  @media (prefers-reduced-motion: reduce) { .btns .b.quiz.pulse0 { animation: none; outline: 3px solid #ffd77a; } }
  /* ── 🏆 #116 보스 처치 연출 ── */
  .stage.kstop::after { content: ''; position: absolute; inset: 0; z-index: 80; background: #fff; opacity: 0.85; pointer-events: none; animation: kflash 0.15s linear forwards; }
  @keyframes kflash { to { opacity: 0.25; } }
  .stage.kstop :global(*) { animation-play-state: paused !important; }
  .stage.kslow { filter: saturate(1.35) contrast(1.15); }
  .stage.kslow .boss { animation: kshake 0.4s ease-in-out 3; }
  @keyframes kshake { 0%, 100% { translate: 0 0; } 25% { translate: -4px 1px; } 75% { translate: 4px -1px; } }
  .stage.kslow :global(.fx), .stage.kslow :global(.hitfx), .stage.kslow :global(.pop) { animation-duration: 1.2s !important; }
  .stage { transition: transform 0.45s ease, filter 0.3s; transform-origin: var(--kx) var(--ky); }
  .stage.kclose { transform: scale(1.6); }
  .stage.kclose .btns, .stage.kcheer .btns, .stage.kclose .bossui, .stage.kclose .rhp { opacity: 0; transition: opacity 0.2s; }
  .stage.kcheer::before { content: ''; position: absolute; inset: 0; z-index: 40; pointer-events: none; background: radial-gradient(circle at 25% 70%, #ffe9a060 0 2px, transparent 3px) 0 0 / 46px 38px, radial-gradient(circle at 70% 30%, #fff6c890 0 2px, transparent 3px) 0 0 / 60px 52px; animation: ksparkle 1.5s linear forwards; }
  @keyframes ksparkle { from { opacity: 0; background-position: 0 0, 0 0; } 20% { opacity: 1; } to { opacity: 0.7; background-position: 0 -60px, 0 -90px; } }
  .stage.kcheer .hero:not(.down) .spr { animation: khop 0.5s ease-in-out 2; }
  @keyframes khop { 0%, 100% { translate: 0 0; } 50% { translate: 0 -14px; } }
  /* 🏆 #116 마지막 일격 띠 = 확대 밖(되돌림 배율 1 / 1.6) · 스킬 2 컷인 꼴(−7° 금빛 띠 · 얼굴 · 큰 기울임 글자) */
  .kband { position: absolute; inset: 0; z-index: 85; pointer-events: none; transform: scale(0.625); transform-origin: var(--kx) var(--ky); display: grid; place-items: center; }
  .kband .kb { display: flex; align-items: center; gap: 12px; padding: 10px 40px 10px 14px; transform: rotate(-7deg); background: linear-gradient(90deg, transparent, #2a1a04 8%, #3a2608 50%, #2a1a04 92%, transparent); border-top: 3px solid #ffd77a; border-bottom: 3px solid #ffd77a; box-shadow: 0 0 40px #ffd77a88; animation: kbin 0.35s cubic-bezier(.2, 1.4, .4, 1); }
  .kband .kface { width: 84px; height: 84px; border-radius: 50%; border: 3px solid var(--kc, #ffd77a); background-repeat: no-repeat; image-rendering: pixelated; box-shadow: 0 0 0 3px #000; }
  .kband b { font: italic 900 34px var(--font); color: #ffe27a; text-shadow: 0 3px 0 #7a4a00, 0 0 12px #ffb84a; } .kband span { font: 900 22px var(--font-plain); color: #fff; text-shadow: 0 2px 0 #000; }
  @keyframes kbin { from { transform: rotate(-7deg) translateX(-60%) scaleX(1.3); opacity: 0; } to { transform: rotate(-7deg); opacity: 1; } }
  .stage.kclose .bigmsg, .stage.kcheer .bigmsg, .stage.kclose .bsay, .stage.kcheer .bsay, .stage.kclose .endb { display: none; }
  /* ── 📜 #119 알림 한 줄 · 보스 이어지는 상태 = 이름 옆 아이콘 + 남은 초 ── */
  .tgline { font: 800 14px var(--font-plain); padding: 3px 14px; }
  .reactb { font-size: 16px; padding: 4px 16px; white-space: nowrap; }
  .rhp { position: relative; }
  .bst { position: absolute; z-index: 3; right: 6%; top: -2px; display: inline-flex; align-items: center; gap: 2px; padding: 0 4px 0 1px; border-radius: 8px; background: #1a1d26e6; border: 1px solid #9fb7d8; }
  .bst img { width: 20px; height: 20px; image-rendering: pixelated; } .bst b { font: 900 14px var(--font-plain); color: #dfe9ff; }
  .stage.q .tgline, .stage.q .reactb { left: 30%; }
  /* ── 📜 #124 스킬 줄 = 왼쪽 큰 픽셀 아이콘 · 왼쪽 띠 색(공격 = 내 속성 · 역할 = 역할 색) · #125 비용 = 번개 구슬 ── */
  .btns.v3 .ring.skm .sk2 { border-left-color: var(--acc) !important; }
  .btns.v3 .ring.skm .sk2 .ic { width: 30px; display: grid; place-items: center; }
  .ic4.big { width: 28px; height: 28px; }
  .sk2 .co { display: inline-flex; align-items: center; gap: 1px; } .sk2 .co .need1 { display: inline-flex; align-items: center; gap: 2px; }
  .orbs { display: inline-flex; gap: 2px; align-items: center; }

  /* 💥 📜 #129 실드 산산조각 · 무방비 */
  .stage.hstop :global(*) { animation-play-state: paused !important; } /* 히트 스톱 0.12초 */
  .sflash { position: absolute; inset: 0; z-index: 40; pointer-events: none; background: #fff; animation: sflash 0.26s ease-out forwards; } @keyframes sflash { from { opacity: 0.85; } to { opacity: 0; } }
  .barrier .bcrk { position: absolute; inset: 8% 10% 4%; width: 80%; height: 88%; overflow: visible; } .barrier .bcrk path { fill: none; stroke: #f4fbff; stroke-width: 1.6; stroke-linejoin: miter; vector-effect: non-scaling-stroke; filter: drop-shadow(0 0 2px #7fd0ff); stroke-dasharray: 120; animation: crk 0.25s ease-out both; } @keyframes crk { from { stroke-dashoffset: 120; } to { stroke-dashoffset: 0; } }
  .barrier.cracked { background-position-y: 50%; filter: brightness(1.6); } .barrier.cracked .bcrk path { stroke-width: 2.4; }
  .glass { position: absolute; z-index: 30; transform: translate(-50%, -100%); pointer-events: none; }
  .glass .gs { position: absolute; background: var(--c); image-rendering: pixelated; box-shadow: 0 0 0 1px #ffffff99, 0 0 6px #bfe8ff; opacity: 0; animation: gfly 0.82s cubic-bezier(.2,.6,.4,1) forwards; }
  .glass .gs.k0 { clip-path: polygon(0 0, 100% 30%, 40% 100%); } .glass .gs.k1 { clip-path: polygon(20% 0, 100% 60%, 0 100%); } .glass .gs.k2 { clip-path: polygon(0 20%, 100% 0, 70% 100%, 10% 80%); }
  @keyframes gfly { 0% { opacity: 1; transform: translate(0, 0) rotate(0); } 55% { opacity: 1; transform: translate(var(--dx), var(--dy)) rotate(calc(var(--r) * 0.7)); } 80% { opacity: 1; transform: translate(calc(var(--dx) * 1.15), calc(var(--dy) + 70px)) rotate(var(--r)); filter: brightness(1.8); } 90% { opacity: 0.4; filter: brightness(3); } 100% { opacity: 0; transform: translate(calc(var(--dx) * 1.2), calc(var(--dy) + 78px)) rotate(var(--r)); } }
  .bigmsg.shatter { font-size: 1.35em; letter-spacing: 1px; color: #fff3c4; text-shadow: 0 0 10px #ff9a2a, 0 2px 0 #7a2a00; }
  .dfloor { position: absolute; z-index: 9; aspect-ratio: 3.2; transform: translate(-50%, -55%); pointer-events: none; border-radius: 50%; background: radial-gradient(closest-side, #1a0c0499 30%, #ffd84a55 62%, #ffb84a22 80%, #0000 100%); animation: dfin 0.3s ease-out; }
  .dfloor::before { content: ''; position: absolute; inset: 0; border-radius: 50%; background: repeating-conic-gradient(from 8deg, #ffe08acc 0 1.5deg, #0000 1.5deg 17deg, #120800ee 17deg 19deg, #0000 19deg 37deg); mask: radial-gradient(closest-side, #000 25%, #0000 98%); }
  @keyframes dfin { from { scale: 0.4; opacity: 0; } }
  .boss.stag .bflip { animation: stag 0.42s ease-out; } @keyframes stag { 0% { translate: 0 0; rotate: 0deg; } 35% { translate: 9% 2%; rotate: 7deg; } 100% { translate: 4% 2%; rotate: 3deg; } }
  .boss.dazed .bflip { translate: 4% 2%; rotate: 3deg; animation: dbreath 3.2s ease-in-out infinite; } @keyframes dbreath { 50% { translate: 4% calc(2% + 3px); } } /* 숨쉬기 2배 느리게 · 기운 채로 */
  .boss.dazed .bflip :global(.sprite), .boss.dazed .bflip :global(img) { animation: dpulse 0.8s ease-in-out infinite; } @keyframes dpulse { 50% { filter: drop-shadow(0 0 6px #ff3a2a) sepia(0.5) saturate(3) hue-rotate(-30deg) brightness(1.05); } }
  .boss.rise .bflip { animation: drise 0.3s ease-out; } @keyframes drise { from { translate: 4% 2%; rotate: 3deg; } to { translate: 0 0; rotate: 0deg; } }
  .stars { position: absolute; left: 46%; top: 16%; width: 46%; height: 16%; transform: translateX(-50%); pointer-events: none; z-index: 4; }
  .stars i { position: absolute; left: 50%; top: 50%; width: 22px; height: 22px; margin: -11px; background: #ffe24a; clip-path: polygon(50% 0, 62% 38%, 100% 38%, 69% 60%, 80% 100%, 50% 76%, 20% 100%, 31% 60%, 0 38%, 38% 38%); image-rendering: pixelated; filter: drop-shadow(0 0 2px #fff); animation: orbit 1.2s linear infinite; }
  .stars i:nth-child(2) { animation-delay: -0.4s; } .stars i:nth-child(3) { animation-delay: -0.8s; }
  @keyframes orbit { 0% { transform: translate(-110%, 0) scale(0.8); z-index: 0; } 25% { transform: translate(0, 30%) scale(1.1); } 50% { transform: translate(110%, 0) scale(0.8); } 75% { transform: translate(0, -40%) scale(0.6); opacity: 0.7; } 100% { transform: translate(-110%, 0) scale(0.8); } }
  .pop.dmg.x2 { font-size: 1.3em; } .pop.dmg.x2::after { content: ' ×2'; color: #ffd84a; -webkit-text-stroke: 1px #6a3a00; }
  .bsts { position: absolute; z-index: 3; right: 6%; top: -2px; display: inline-flex; gap: 4px; } .bsts .bst { position: static; }
  .bst.daze { border-color: #ffcf4a; background: linear-gradient(#5a1a0ae6, #2a0c06e6); padding: 0 6px 0 3px; animation: dazechip 0.8s ease-in-out infinite; } .bst.daze i { font-style: normal; font-size: 15px; } .bst.daze b { color: #ffe08a; }
  @keyframes dazechip { 50% { box-shadow: 0 0 8px #ff6a2a; } }
  @media (prefers-reduced-motion: reduce) { .glass .gs, .stars i, .boss.dazed .bflip, .boss.dazed .bflip :global(*), .bst.daze, .sflash { animation: none; } }

  /* ⚡ 📜 #131 ① 구슬 4칸 가득 = 그림 칸 대신 CSS: 구슬 줄 둥근 테두리에 딱 맞는 청록 빛 · 숨쉬기 1.2초 · 반짝 점 3개가 테두리를 돎 */
  .ringfx { left: -3px; top: -3px; right: -3px; bottom: -3px; width: auto; aspect-ratio: auto; transform: none; border-radius: 999px; background: none; mix-blend-mode: normal; border: 2px solid #7ff4ff; box-shadow: 0 0 6px #5fe8ff, 0 0 14px #2fd0ffaa, inset 0 0 6px #5fe8ff88; animation: ringb 1.2s ease-in-out infinite; }
  @keyframes ringb { 50% { box-shadow: 0 0 10px #8ff6ff, 0 0 22px #2fd0ffcc, inset 0 0 8px #8ff6ffaa; border-color: #d8fdff; } }
  .ringfx i { position: absolute; width: 4px; height: 4px; margin: -2px; background: #fff; box-shadow: 0 0 4px 1px #8ff6ff; offset-path: inset(0 round 999px); offset-rotate: 0deg; animation: ringdot 2.4s linear infinite; }
  .ringfx i:nth-child(2) { animation-delay: -0.8s; } .ringfx i:nth-child(3) { animation-delay: -1.6s; }
  @keyframes ringdot { from { offset-distance: 0%; } to { offset-distance: 100%; } }
  @media (prefers-reduced-motion: reduce) { .ringfx, .ringfx i { animation: none; } }

  /* 📜 #131 ④ 보스 막대 아래 상황 줄 = 겹쳐 뜨는 층 (이름 · 체력 · 예고 막대 · 실드 칸을 밀지 않음) */
  .bsub { position: absolute; top: 100%; left: 50%; transform: translateX(-50%); margin-top: 4px; display: flex; flex-direction: column; align-items: center; gap: 4px; width: max-content; max-width: 120%; pointer-events: none; }
  .bsub > * { pointer-events: auto; }
  /* 🎯 📜 #131 ⑤ 예고 칸 = 보스 막대 오른쪽 늘 같은 자리 · 큰 아이콘 + 남은 초 테(줄어듦) · 상태이상 작은 아이콘 · 짧은 이름 */
  .tgslot { position: absolute; left: calc(100% + 10px); top: 0; width: 56px; height: 56px; display: grid; place-items: center; border-radius: 50%; background: radial-gradient(circle, #2a0e0ef0 55%, #1a0808f0); box-shadow: 0 0 10px #ff3a2a88; animation: tgin 0.25s ease-out; }
  .tgslot svg { position: absolute; inset: 0; width: 100%; height: 100%; transform: rotate(-90deg); }
  .tgslot .tr { fill: none; stroke: #ffffff2a; stroke-width: 4; } .tgslot .tp { fill: none; stroke: #ffcf4a; stroke-width: 4; stroke-linecap: round; transition: stroke-dashoffset 0.12s linear; }
  .tgslot.hot .tp { stroke: #ff4a3a; } .tgslot.hot { animation: tghot 0.5s ease-in-out infinite; }
  .tgslot .ti { font-size: 28px; line-height: 1; font-style: normal; z-index: 1; }
  .tgslot .tst { position: absolute; right: -6px; bottom: -4px; z-index: 2; font-style: normal; font-size: 18px; line-height: 1; filter: drop-shadow(0 0 2px #000); }
  .tgslot .tsec { position: absolute; left: -6px; top: -6px; z-index: 2; min-width: 22px; height: 22px; border-radius: 11px; display: grid; place-items: center; background: #1a0808; border: 2px solid #ffcf4a; color: #fff; font: 900 14px var(--font-plain); }
  .tgslot .tnm { position: absolute; top: calc(100% + 4px); left: 50%; transform: translateX(-50%); white-space: nowrap; padding: 1px 8px; border-radius: 8px; background: #000c; color: #ffe08a; font: 800 14px var(--font-plain); animation: tgin 0.15s ease-out; }
  .tgslot.k-single { box-shadow: 0 0 10px #ff8a3a99; } .tgslot.k-aoe { box-shadow: 0 0 14px #ff3a2acc; } .tgslot.k-special { box-shadow: 0 0 12px #b07affcc; } .tgslot.k-rage { box-shadow: 0 0 16px #ff1a1aee; background: radial-gradient(circle, #4a0606f0 55%, #2a0404f0); }
  .stage.q .tgslot { left: auto; right: -2px; top: calc(100% + 6px); } /* 카드 열림 = 막대 아래 오른쪽 (카드에 안 걸리게) */
  @keyframes tgin { from { scale: 0.4; opacity: 0; } } @keyframes tghot { 50% { scale: 1.08; } }
  .b.morph .tgb { position: absolute; left: 6px; top: 50%; transform: translateY(-50%); font-style: normal; font-size: 22px; line-height: 1; filter: drop-shadow(0 0 3px #000); } /* 막을 공격 아이콘 = 예고 칸과 짝 */
  .b.morph { position: relative; }
  /* 🛡 📜 #131 ② 홀리 방패 = 파티 4명을 덮는 금빛 반구 하나 (바닥 막 없음) · 큰 방패 문양 → 반구로 펼쳐짐 · 막으면 튕기는 불꽃 */
  .dome.aura { --dc: #ffd84a; border: 4px solid #fff2b8; background: radial-gradient(ellipse at 50% 92%, #ffd84a3a 20%, #ffd84a66 68%, #fff3b8aa 100%); animation: domeidle2 2.4s ease-in-out infinite; box-shadow: 0 0 22px #ffd84aaa, inset 0 0 30px #ffd84a77; }
  @keyframes domeidle2 { 50% { box-shadow: 0 0 34px #ffd84add, inset 0 0 40px #ffd84aaa; } } /* 📜 #146 홀리 = 흐려지지 않고 빛만 숨쉼 · 막은 뒤 다시 펼쳐지는 깜박임 없음 */
  .dome.born { animation: domeborn 0.55s cubic-bezier(.2,.9,.3,1.2) both, domeidle 2.4s ease-in-out 0.55s infinite; transform-origin: 50% 100%; } @keyframes domeborn { 0% { transform: scale(0.15); opacity: 0; } 35% { opacity: 1; } 100% { transform: scale(1); } }
  .dome .hemb { position: absolute; left: 50%; top: 46%; width: 20%; aspect-ratio: 0.85; transform: translate(-50%, -50%); background: linear-gradient(#fffbe6 0 0) 50% 42% / 14% 62% no-repeat, linear-gradient(#fffbe6 0 0) 50% 34% / 54% 12% no-repeat, radial-gradient(circle at 35% 25%, #fffbe6 0 8%, #0000 30%), linear-gradient(#ffe98a, #f0b020 50%, #a8700e); clip-path: polygon(50% 0, 100% 14%, 92% 62%, 50% 100%, 8% 62%, 0 14%); filter: drop-shadow(0 0 10px #fff); animation: hemb 0.7s ease-out forwards; }
  @keyframes hemb { 0% { scale: 0.2; opacity: 0; } 30% { scale: 1.2; opacity: 0.95; } 60% { scale: 1; opacity: 0.9; } 100% { scale: 3.2; opacity: 0; } }
  .dome .hchip { position: absolute; left: 50%; top: -14px; transform: translateX(-50%); white-space: nowrap; padding: 1px 10px; border-radius: 10px; background: linear-gradient(#ffe98a, #e0a020); color: #3a2000; font: 900 14px var(--font-plain); box-shadow: 0 0 8px #ffd84a; }
  .dome.aura.hit .shd { width: 18px; height: 12px; background: #fff3b8; box-shadow: 0 0 6px #ffd84a; }
  @media (prefers-reduced-motion: reduce) { .tgslot, .tgslot.hot, .dome.born, .dome .hemb { animation: none; } }

  /* 🎨 📜 #147 홀리 반구 = 그림 한 장(atb-holy-dome · 3줄 × 4칸 · 검은 바탕 = 밝기 → 투명 v2) · 파티 상자 아래 = 그림 바닥 고리 · 폭 = 파티 + 여유 */
  .dome.aura { border: none; background: none; box-shadow: none; animation: none; overflow: visible; }
  .dome .hsp { position: absolute; left: 50%; bottom: -14%; width: 116%; height: 205%; transform: translateX(-50%); background: var(--hd) no-repeat 0 33.333% / 400% 300%; pointer-events: none; image-rendering: pixelated; animation: hsp-idle 0.9s steps(4, jump-none) infinite; }
  .dome .hsp.born { background-position-y: 0%; animation: hsp-born 0.5s steps(4, jump-none) forwards, hsp-idle 0.9s steps(4, jump-none) 0.5s infinite; }
  .dome .hsp.hit { background-position-y: 100%; animation: hsp-hit 0.6s steps(4, jump-none) forwards, hsp-idle 0.9s steps(4, jump-none) 0.6s infinite; }
  @keyframes hsp-born { from { background-position: 0% 0%; } to { background-position: 100% 0%; } }
  @keyframes hsp-idle { from { background-position: 0% 50%; } to { background-position: 100% 50%; } }
  @keyframes hsp-hit { from { background-position: 0% 100%; } to { background-position: 100% 100%; } }
  .dome.aura .hchip { top: auto; bottom: calc(100% + 4px); }
  /* 🎨 📜 #148 예고 그림 (atb-tele · 3줄 × 4칸 · screen) */
  .tfloor { position: absolute; z-index: 9; aspect-ratio: 2.4; transform: translateY(-66%); pointer-events: none; background: var(--tl) no-repeat 0 50% / 400% 300%; image-rendering: pixelated; animation: tfl 1s steps(4, jump-none) infinite; } /* 칸 가운데 = 넓은 타원 · 파티 발밑 */
  @keyframes tfl { from { background-position: 0% 50%; } to { background-position: 100% 50%; } }
  .taim { position: absolute; left: 0; z-index: 23; width: 56px; height: 56px; margin-left: -28px; transform: translateY(-50%); pointer-events: none; background: var(--tl) no-repeat calc(var(--f) * 33.3333%) 0% / 400% 300%; image-rendering: pixelated; }
  .tvort { position: absolute; z-index: 10; translate: -50% -78%; pointer-events: none; background: var(--tl) no-repeat calc(var(--f) * 33.3333%) 100% / 400% 300%; image-rendering: pixelated; animation: tvspin 2.4s linear infinite; } /* translate 먼저 · 그 뒤 rotate (돌아도 자리 그대로) */
  @keyframes tvspin { to { rotate: 360deg; } }
  @media (prefers-reduced-motion: reduce) { .dome .hsp, .tfloor, .tvort { animation: none; } }
</style>
