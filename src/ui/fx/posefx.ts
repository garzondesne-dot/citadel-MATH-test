// 🧙 동작 공통 이펙트 (📜 2026-12-15 선생님 「용사 에셋과 따로 넣어 게임 안에서 겹치게」 · tools/hero-rework/posefx.py)
//   용사 그림과 같은 칸(256 × 144 · 발 y=135)의 겹치기 띠 · back = 용사 뒤 · front = 용사 앞 · 33명 공통 · 규칙 · 수치 안 바꿈
//   맞음 💢 · 충격 별 · 땀 / 쓰러짐 먼지 → 빙글 별 / 응원(힐) 초록 십자 ✚ / 기쁨 반짝이 · 하트 / 필살기 모으기 발밑 고리 (charge 동작이 생기면)
import type { HPose } from '../manifest';

export type PoseFx = { key: string; n: number; dur?: number; back: boolean; fall?: boolean; ver?: number };
/** 동작 → 이펙트 (dur 없음 = 그 동작 한 바퀴 시간) */
export const POSE_FX: Partial<Record<HPose | 'charge', PoseFx>> = {
  hit: { key: 'hit', n: 4, back: false },
  fall: { key: 'fall', n: 8, back: true, fall: true },
  heal: { key: 'cheer', n: 6, dur: 0.9, back: true, ver: 2 }, // 📜 2026-12-15 응원 = 힐 → 초록 십자 ✚ · 발밑 초록 고리 (옛 ♪ · 하트)
  win: { key: 'win', n: 6, dur: 0.9, back: false },
  charge: { key: 'charge', n: 8, dur: 0.8, back: true },
};
export const poseFxUrl = (key: string, side: 'back' | 'front', ver = 1) => `${import.meta.env.BASE_URL}art/fx/pose/fx-${key}-${side}-v${ver}.webp`;
