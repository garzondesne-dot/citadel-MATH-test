// 📜 모습 판 (🗂 옛 판 보존과 선택 = 바꾸지 말고 더한다 · CLAUDE.md 2026-12-16)
//   용사 그림이 새 판으로 바뀌어도 옛 파일 · 설정은 지우거나 덮지 않음 → 새 판 = 기본 · 옛 판 = 이 표의 한 줄 (새 파일 이름 · 새 id 로 더함)
//   판 = 겉모습만: 수치 · 판정 · 보상 · 각성 · +10 오라 규칙은 어떤 판이든 같음 (모습 id → baseOf = 원래 용사)
//   보는 길: 고른 판은 「모습 id」(off + 용사 번호)에 실려 캠프 · TV · 게시판 · 폰 전투 · 도감 어디로든 그대로 감 → heroOf(id).sprite 한 곳에서 그림만 바뀜
//   새 판 더하기 = 이 표에 한 줄 (id · 이름 · 만든 날 · 까닭 · off(겹치지 않는 100 단위) · sheets) — 실명 · 학교 정보 쓰지 않음
import type { HPose } from '../ui/manifest';

export interface LookVer {
  id: string; name: string; /** 만든 날 (그 그림이 처음 커밋된 날) */ made: string; /** 한 줄 까닭 */ why: string;
  /** 모습 id = off + 용사 번호 (0 = 지금 판) */ off: number;
  /** 용사 번호 → 시트 파일 (public/art/heroes · 없는 용사 = 이 판 없음) */ sheets: Record<number, string>;
  /** 화면 키 맞춤: 그림 키 ÷ 지금 용사 키 (옛 80 × 64 칸 · 1 = 그대로) */ k?: number;
  /** 시트에 없는 동작 → 대신할 동작 (「억지로라도」 · 없으면 그대로) */ sub?: Partial<Record<HPose, HPose>>;
  /** 각성 모습 시트 (용사 번호 → 파일 · 모습 id = off + 50 + 용사 번호 · 없는 용사 = 각성 중엔 지금 각성 그림) */ awk?: Record<number, string>;
}
/** 지금 판 (기본) */
export const NOW = 'now';
/** 🧍 세밀화 전 판 시트 (정식 hero-v2 assets/art · 80 × 64 칸 · 4열 × 12줄 = ANIM 줄 순서 그대로) — 베타에 같은 바이트로 이미 있던 파일
 *  로안 = hero-sword-v3c (갈색 · 옛 이름) · 칼시 = hero-bone-v3c (같은 옛 그림의 분홍 찌꺼기 · 칸 어긋남 고친 판 · tools/fix-bone-sprite.py) */
const PRE1: Record<number, string> = Object.fromEntries(([
  [0, 'sword-v3c'], [1, 'witch'], [2, 'elf'], [3, 'ninja'], [4, 'priest'], [5, 'lancer'], [6, 'dwarf'], [7, 'sage'], [8, 'paladin'], [9, 'monk'], [10, 'dancer'],
  [11, 'bard'], [12, 'alchemist'], [13, 'pirate'], [14, 'frost'], [15, 'tamer'], [17, 'math'], [18, 'dknight'], [19, 'mathboy'], [20, 'mathgirl'], [21, 'mechanic'],
  [22, 'hacker'], [23, 'dragoon'], [24, 'spellblade'], [25, 'bone-v3c'], [26, 'crossbow'], [27, 'abacus'], [28, 'geometry'], [29, 'merchant'], [30, 'drone'],
  [31, 'valkyrie'], [32, 'elemental'], [33, 'astro'],
] as [number, string][]).map(([id, k]) => [id, `hero-${k.includes('-v') ? k : `${k}-v2c`}.webp`]));
/** 판 목록 (첫 줄 = 기본) */
export const LOOK_VERS: LookVer[] = [
  { id: NOW, name: '지금(기본)', made: '', why: '', off: 0, sheets: {} },
  // 옛 시트 서기 키 50 · 지금 용사 서기 키 59 (화면 px) → 같은 키로 키움
  { id: 'pre1', name: '세밀화 전 판', made: '2026-11-03', why: '옛 엔진 도트 그림 · 이게 더 좋았다는 학생이 있어 다시 고를 수 있게', off: 200, sheets: PRE1, k: 50 / 59,
    // 📜 12/16 선생님: 각성한 로안 = 옛 금발 검사 (정식 hero-v2 assets/art/hero-blond-v2-2c.webp 그대로 · 새 이름으로 더함)
    awk: { 0: 'hero-blond-v2-2c.webp' } },
];
/** 「억지로라도」 기본 대신 표 (그 동작 줄이 없는 시트) — 공격 · 기쁨 · 걷기 말고는 서기 */
export const POSE_SUB: Record<HPose, HPose> = { idle: 'idle', walk: 'walk', attack: 'attack', win: 'win', portal: 'win', hit: 'idle', fall: 'idle', heal: 'idle', healed: 'idle', sit: 'idle', think: 'idle', pant: 'idle' };
export const verById = (v?: string | null): LookVer | null => LOOK_VERS.find((x) => x.id === v && x.off > 0) ?? null;
/** 그 용사에 이 판 그림이 있나 */
export const hasVer = (hero: number, v?: string | null) => !!verById(v)?.sheets[hero];
/** 모습 id (판이 없거나 그 용사 그림이 없으면 원래 번호) */
export const verLookId = (hero: number, v?: string | null) => { const V = verById(v); return V && V.sheets[hero] ? V.off + hero : hero; };
/** 모습 id → 그 판 · 원래 용사 (판 모습이 아니면 null) */
export function verOfLook(id: number): { ver: LookVer; hero: number } | null {
  for (const V of LOOK_VERS) if (V.off > 0 && id >= V.off && id < V.off + 100 && V.sheets[id - V.off]) return { ver: V, hero: id - V.off };
  return null;
}
/** 고른 판 지도 (용사 번호 → 판 id) 정리: 아는 판 · 그 용사 그림이 있는 것만 */
export function panClean(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (raw && typeof raw === 'object') for (const [h, v] of Object.entries(raw as Record<string, unknown>)) if (typeof v === 'string' && hasVer(Number(h), v)) out[h] = v;
  return out;
}
/** 고른 판 지도에서 그 용사 판 id (없으면 지금 판) */
export const panOf = (pan: Record<string, string> | null | undefined, hero: number) => { const v = pan?.[String(hero)]; return v && hasVer(hero, v) ? v : NOW; };
/** 판 목록에 쓸 용사 (그 판 그림이 있는 용사 · 번호 순) */
export const verHeroes = (v: string) => Object.keys(verById(v)?.sheets ?? {}).map(Number).sort((a, b) => a - b);
/** 📜 각성 모습 판: 그 판에 그 용사 각성 그림이 있으면 모습 id (off + 50 + 용사) · 없으면 null (= 지금 각성 그림) */
export const verAwkId = (hero: number, v?: string | null) => { const V = verById(v); return V && V.awk?.[hero] ? V.off + 50 + hero : null; };
/** 모습 id → 각성 모습 판 · 원래 용사 (아니면 null) */
export function verAwkOf(id: number): { ver: LookVer; hero: number; sheet: string } | null {
  for (const V of LOOK_VERS) { const h = id - V.off - 50; if (V.off > 0 && V.awk && h >= 0 && h < 50 && V.awk[h]) return { ver: V, hero: h, sheet: V.awk[h] as string }; }
  return null;
}
