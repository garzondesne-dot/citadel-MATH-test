// 🥏 알까기 팀전 판 그리기 (폰 · TV 같은 함수 · 📜 11/27 TEAM-FINAL-v1 「바둑판 같은 사각 판 · 줄눈 · 두 편이 위아래로 마주 봄」)
//   판 = 나무색 사각 + 줄눈(알 지름 간격) · 가운데 선 · 진영 = 아래 붉은 · 위 푸른 옅은 빛 · 차례인 편 진영 테두리가 빛남
//   알 = 편 색(🔴 · 🔵) + 이름표 · 내 알 = 금빛 테두리 · 정타로 맞은 알 = 붉은 고리 · 가림막 = 상대 진영 어둡게
//   flip = 판을 180° 돌려 그림(푸른 편 폰 = 우리 편이 늘 아래)
import { drawPull } from './pull';
import { AKT, type Side, type TShot, type TStone } from '../../rest/akTeam';

export const TEAM_COL = ['#e5484d', '#3e8ef7'] as const;
export const TEAM_NAME = ['붉은 편', '푸른 편'] as const;
export const TEAM_IC = ['🔴', '🔵'] as const;

export interface TCam { k: number; ox: number; oy: number; flip: boolean }
/** 판(반 너비 h) + 알 반지름 한 칸이 캔버스에 꽉 (선에서 멈춘 알이 잘리지 않게 · 여백 m px) */
export const camT = (W: number, H: number, h: number, flip = false, m = 8, ar: number = AKT.r): TCam => { const k = (Math.min(W, H) - 2 * m) / (2 * (h + ar * 1.15)); return { k, ox: W / 2, oy: H / 2, flip }; };
/** 판 → 화면 · 화면 → 판 */
export const toScr = (c: TCam, x: number, y: number): [number, number] => (c.flip ? [c.ox - x * c.k, c.oy - y * c.k] : [c.ox + x * c.k, c.oy + y * c.k]);
export const toBoard = (c: TCam, sx: number, sy: number): [number, number] => (c.flip ? [(c.ox - sx) / c.k, (c.oy - sy) / c.k] : [(sx - c.ox) / c.k, (sy - c.oy) / c.k]);

export interface TDraw {
  me?: string; team: Record<string, Side>; label?: (u: string) => string; dpr?: number; ar?: number;
  /** 가림막: 'both' = 두 진영 모두(TV 자리 잡기) · 0/1 = 그 편 진영 가림(폰 = 상대 진영) */ curtain?: 'both' | Side;
  /** 차례인 편 진영 빛 */ turn?: Side;
  /** 조준선 공개 (reveal) · 내 저장 조준(aim) */ aims?: Record<string, TShot>;
  /** 궤적 미리 보기 */ path?: { pts: [number, number][]; out: boolean; hit?: { x: number; y: number; ex?: number; ey?: number; out?: boolean }; myEnd?: [number, number] } | null;
  /** 이 알은 안 보임 (가림막 뒤) */ hide?: (u: string) => boolean;
  /** 👆 당김 고리 (화면 좌표 · 시작점 = 고리 · 손가락까지 줄 · p = 힘 0 ~ 2 · -1 = 너무 짧음) */ pull?: { x: number; y: number; cx: number; cy: number; p: number };
  /** 떨어진 자리 먼지 */ dust?: { x: number; y: number; t0: number }[]; now?: number;
}

export function drawAkT(g: CanvasRenderingContext2D, W: number, H: number, h: number, st: Record<string, TStone>, cam: TCam, o: TDraw) {
  const dpr = o.dpr ?? 1, ar = o.ar ?? AKT.r, k = cam.k;
  g.clearRect(0, 0, W, H);
  const [x0, y0] = toScr(cam, cam.flip ? h : -h, cam.flip ? h : -h), S = 2 * h * k;
  // 판 (나무색 · 줄눈)
  const grd = g.createLinearGradient(x0, y0, x0 + S, y0 + S); grd.addColorStop(0, '#c99a5b'); grd.addColorStop(1, '#a8743d');
  g.fillStyle = grd; g.fillRect(x0, y0, S, S);
  // 진영 빛 (화면 아래 = 붉은 · flip 이면 아래 = 푸른)
  const half = (t: Side) => { const down = (t === 0) !== cam.flip; return down ? [x0, y0 + S / 2, S, S / 2] : [x0, y0, S, S / 2]; };
  for (const t of [0, 1] as Side[]) { const [a, b, c, d] = half(t); g.fillStyle = t === 0 ? 'rgba(229,72,77,0.12)' : 'rgba(62,142,247,0.12)'; g.fillRect(a!, b!, c!, d!); }
  g.strokeStyle = 'rgba(60,35,15,0.35)'; g.lineWidth = Math.max(1, dpr);
  const cell = 2 * ar * k, n = Math.round(S / cell);
  g.beginPath(); for (let i = 1; i < n; i++) { const p = (i * S) / n; g.moveTo(x0 + p, y0); g.lineTo(x0 + p, y0 + S); g.moveTo(x0, y0 + p); g.lineTo(x0 + S, y0 + p); } g.stroke();
  g.strokeStyle = 'rgba(60,35,15,0.7)'; g.lineWidth = 3 * dpr; g.beginPath(); g.moveTo(x0, y0 + S / 2); g.lineTo(x0 + S, y0 + S / 2); g.stroke(); // 가운데 선
  g.strokeStyle = '#5a3416'; g.lineWidth = 4 * dpr; g.strokeRect(x0, y0, S, S);
  if (o.turn != null) { const [a, b, c, d] = half(o.turn); g.save(); g.strokeStyle = TEAM_COL[o.turn]; g.lineWidth = 5 * dpr; g.shadowColor = TEAM_COL[o.turn]; g.shadowBlur = 14 * dpr; g.strokeRect(a! + 2 * dpr, b! + 2 * dpr, c! - 4 * dpr, d! - 4 * dpr); g.restore(); }
  // 먼지
  const now = o.now ?? 0;
  for (const d of o.dust ?? []) { const a = (now - d.t0) / 700; if (a < 0 || a > 1) continue; const [sx, sy] = toScr(cam, d.x, d.y); for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2 + i, rr = (0.4 + a * 1.6) * ar * k; g.fillStyle = `rgba(214,190,150,${(1 - a) * 0.8})`; g.beginPath(); g.arc(sx + Math.cos(t) * rr, sy + Math.sin(t) * rr, Math.max(2 * dpr, ar * k * 0.22 * (1 - a * 0.5)), 0, Math.PI * 2); g.fill(); } }
  // 조준선 (공개 · 내 저장)
  for (const [u, sh] of Object.entries(o.aims ?? {})) {
    const s = st[u]; if (!s?.on || o.hide?.(u)) continue; const [sx, sy] = toScr(cam, s.x, s.y), L = (1.6 + sh.p * 1.4) * ar * k * 2, sg = cam.flip ? -1 : 1;
    g.save(); g.strokeStyle = TEAM_COL[o.team[u] ?? 0]; g.lineWidth = 3 * dpr; g.setLineDash([7 * dpr, 5 * dpr]); g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + sg * Math.cos(sh.a) * L, sy + sg * Math.sin(sh.a) * L); g.stroke(); g.restore();
  }
  // 궤적
  const p = o.path;
  if (p && p.pts.length > 1) {
    g.save(); g.setLineDash([6 * dpr, 6 * dpr]); g.lineWidth = 3 * dpr; g.strokeStyle = p.out ? '#ff4d4f' : '#ffffff';
    g.beginPath(); p.pts.forEach(([x, y], i) => { const [a, b] = toScr(cam, x, y); if (i) g.lineTo(a, b); else g.moveTo(a, b); }); g.stroke();
    if (p.hit) {
      const [hx, hy] = toScr(cam, p.hit.x, p.hit.y); g.setLineDash([]); g.strokeStyle = '#ffd34d'; g.beginPath(); g.arc(hx, hy, ar * k * 1.25, 0, Math.PI * 2); g.stroke();
      if (p.hit.ex != null && p.hit.ey != null) { const [ex, ey] = toScr(cam, p.hit.ex, p.hit.ey); g.setLineDash([5 * dpr, 5 * dpr]); g.strokeStyle = p.hit.out ? '#ff4d4f' : '#ffd34d'; g.beginPath(); g.moveTo(hx, hy); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(ex, ey, ar * k * 0.6, 0, Math.PI * 2); g.stroke(); }
      if (p.myEnd) { const [mx, my] = toScr(cam, p.myEnd[0], p.myEnd[1]); g.setLineDash([3 * dpr, 4 * dpr]); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(mx, my, ar * k, 0, Math.PI * 2); g.stroke(); }
    } else { const [ex, ey] = p.pts[p.pts.length - 1]!, [a, b] = toScr(cam, ex, ey); g.setLineDash([]); g.beginPath(); g.arc(a, b, ar * k, 0, Math.PI * 2); g.stroke(); }
    if (p.out || p.hit?.out) { const last = p.hit?.out && p.hit.ex != null ? [p.hit.ex, p.hit.ey!] : p.pts[p.pts.length - 1]!, [a, b] = toScr(cam, last[0]!, last[1]!); g.setLineDash([]); g.fillStyle = '#ff4d4f'; g.font = `800 ${14 * dpr}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText(p.out ? '내 알이 떨어짐!' : '밀어서 떨어뜨림!', Math.max(60 * dpr, Math.min(W - 60 * dpr, a)), Math.max(16 * dpr, Math.min(H - 8 * dpr, b - 16 * dpr))); }
    g.restore();
  }
  // 알
  const r = ar * k, fs = Math.max(11 * dpr, Math.min(15 * dpr, r * 0.75));
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const u of Object.keys(st).sort()) {
    const s = st[u]!; if (!s.on || o.hide?.(u)) continue;
    const [x, y] = toScr(cam, s.x, s.y), mine = u === o.me, t = o.team[u] ?? 0;
    g.beginPath(); g.arc(x, y + r * 0.15, r, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fill();
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = TEAM_COL[t]; g.fill();
    g.lineWidth = mine ? Math.max(3 * dpr, r * 0.22) : Math.max(1.5 * dpr, r * 0.08); g.strokeStyle = mine ? '#ffd34d' : 'rgba(255,255,255,0.85)'; g.stroke();
    if (s.ok) { g.beginPath(); g.arc(x, y, r * 1.3, 0, Math.PI * 2); g.lineWidth = 2.5 * dpr; g.strokeStyle = '#ffd34d'; g.stroke(); } // 정타로 맞음 = 떨어질 수 있음
    const lab = o.label?.(u);
    if (lab) { g.font = `800 ${fs}px system-ui, sans-serif`; const tw = g.measureText(lab).width + 8 * dpr; g.fillStyle = mine ? 'rgba(245,184,74,0.95)' : 'rgba(10,12,16,0.72)'; g.fillRect(x - tw / 2, y + r + 2 * dpr, tw, fs + 4 * dpr); g.fillStyle = mine ? '#1a1206' : '#fff'; g.fillText(lab, x, y + r + 2 * dpr + (fs + 4 * dpr) / 2 + 1); }
  }
  // 👆 당김 고리 (🐞 11/30 모서리 = 시작점을 안쪽으로 옮김 → 어디서 당기는지 보이게)
  const u = o.pull;
  if (u) drawPull(g, u, dpr);
  // 가림막
  if (o.curtain != null) {
    const sides: Side[] = o.curtain === 'both' ? [0, 1] : [o.curtain];
    for (const t of sides) { const [a, b, c, d] = half(t); g.fillStyle = 'rgba(14,12,20,0.92)'; g.fillRect(a!, b!, c!, d!); g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = `800 ${16 * dpr}px system-ui, sans-serif`; g.fillText(`🙈 ${TEAM_NAME[t]} 자리 잡는 중`, a! + c! / 2, b! + d! / 2); }
    g.fillStyle = '#2a2233'; g.fillRect(x0, y0 + S / 2 - 3 * dpr, S, 6 * dpr); // 가운데 가림막
  }
}
