// 👆 알까기 당겨 쏘기 공용 (팀전 · 개인전 폰 같은 손맛 · 🐞 11/30 선생님 「스마트폰에서 튕기는 거 모서리에 몰리면 잘 안 된다」)
//   원인 = 모서리 알을 누르고 바깥으로 당기면 손가락이 화면 끝에 막혀 당긴 길이(= 힘)가 모자람 · 알이 화면 끝(안드로이드 뒤로 가기 끌기 자리)에 붙음
//   → 시작점을 화면 끝에서 PULL px 안쪽으로 옮김(누른 곳 그대로 쓰되 끝에 가까우면 안으로) · 가장 센 힘까지 80px (힘 세 단계 · 규칙 그대로)
export const PULL = 104;
/** 당긴 길이(화면 CSS px) → 힘 0 ~ 2 · 너무 짧음 = -1 */
export const pullPower = (px: number) => (px < 14 ? -1 : px < 45 ? 0 : px < 80 ? 1 : 2);
/** 누른 곳(캔버스 px) → 당김 시작점 (화면 왼쪽 · 오른쪽 · 위 끝에서 PULL px 안쪽) */
export function pullAnchor(cv: HTMLCanvasElement, x: number, y: number): { x: number; y: number } {
  const r = cv.getBoundingClientRect(), k = cv.width / Math.max(1, r.width), vw = typeof innerWidth === 'number' ? innerWidth : r.width;
  const lo = (PULL - r.left) * k, hi = (vw - PULL - r.left) * k, top = (PULL - r.top) * k;
  return { x: lo < hi ? Math.max(lo, Math.min(hi, x)) : x, y: Math.max(top, y) };
}
/** 당김 고리 그리기 (시작점 고리 · 손가락까지 점선 · 힘 점 3개) */
export function drawPull(g: CanvasRenderingContext2D, u: { x: number; y: number; cx: number; cy: number; p: number }, dpr: number) {
  g.save(); const col = u.p >= 2 ? '#ff4d4f' : u.p === 1 ? '#ffd34d' : u.p === 0 ? '#ffffff' : 'rgba(255,255,255,0.5)';
  g.strokeStyle = col; g.lineWidth = 3 * dpr; g.beginPath(); g.arc(u.x, u.y, 14 * dpr, 0, Math.PI * 2); g.stroke();
  g.setLineDash([4 * dpr, 4 * dpr]); g.beginPath(); g.moveTo(u.x, u.y); g.lineTo(u.cx, u.cy); g.stroke(); g.setLineDash([]);
  g.fillStyle = col; for (let i = 0; i < 3; i++) { g.globalAlpha = i <= u.p ? 1 : 0.25; g.beginPath(); g.arc(u.x - 10 * dpr + i * 10 * dpr, u.y - 24 * dpr, 4 * dpr, 0, Math.PI * 2); g.fill(); }
  g.restore();
}
