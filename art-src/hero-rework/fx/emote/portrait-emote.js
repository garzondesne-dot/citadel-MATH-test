// 🙂 표정 초상 + 이모지 겹치기 — 원본 초상 그림은 건드리지 않고, 화면에서만 기호 그림을 머리 오른쪽에 얹고 움직인다
//
//   <div data-portrait="../../expression/01/textbook-A/hero-01-누아-A-05-골똘.png"></div>
//   <script type="module">import { mountAll } from './portrait-emote.js'; mountAll({ base: './' });</script>
//
//   · 파일 이름의 「-A-05-」에서 표정 번호를 읽어 emote-map.json 의 기호 · 자리 · 움직임을 고름 (00 기본값 · 13 필살기 = 기호 없음)
//   · data-emote="off" = 그 초상만 기호 끔 · data-emote="07" = 번호를 직접 지정 · data-still = 움직임 끔(인쇄용 캡처)
//   · 움직임 줄이기 설정(prefers-reduced-motion)이면 멈춘 채로 보여 줌

const css = `
.pe-wrap{position:relative;display:inline-block;line-height:0}
.pe-wrap>img.pe-por{display:block;width:100%;height:auto}
.pe-wrap>img.pe-emo{position:absolute;image-rendering:pixelated;pointer-events:none;transform-origin:50% 60%;
  filter:drop-shadow(0 2px 0 #0004) drop-shadow(0 0 2px #fff8);animation:var(--pe-a) var(--pe-d,1.2s) ease-in-out infinite}
.pe-wrap.still>img.pe-emo{animation:none}
@media (prefers-reduced-motion:reduce){.pe-wrap>img.pe-emo{animation:none}}
@keyframes pe-sway{0%,100%{transform:translateX(-4%) rotate(-3deg)}50%{transform:translateX(4%) rotate(3deg)}}
@keyframes pe-twinkle{0%,100%{transform:scale(.85) rotate(0)}30%{transform:scale(1.15) rotate(12deg)}60%{transform:scale(.95) rotate(-6deg)}}
@keyframes pe-pop{0%{transform:scale(.3)}18%{transform:scale(1.3) rotate(-8deg)}28%{transform:scale(1) rotate(6deg)}36%{transform:rotate(-5deg)}44%,100%{transform:rotate(0)}}
@keyframes pe-tilt{0%,100%{transform:rotate(-14deg)}50%{transform:rotate(14deg) translateY(-4%)}}
@keyframes pe-float{0%,100%{transform:translateY(4%)}50%{transform:translateY(-6%)}}
@keyframes pe-flash{0%,100%{transform:scale(1);filter:brightness(1) drop-shadow(0 0 0 #ff0)}20%{transform:scale(1.25);filter:brightness(1.4) drop-shadow(0 0 10px #ffe36a)}40%{transform:scale(1)}}
@keyframes pe-drip{0%{transform:translateY(-10%);opacity:0}15%{opacity:1}70%{transform:translateY(22%);opacity:1}100%{transform:translateY(32%);opacity:0}}
@keyframes pe-droop{0%,100%{transform:translateY(0)}50%{transform:translateY(8%) scaleX(1.05)}}
@keyframes pe-spin{0%{transform:scale(.8) rotate(0)}50%{transform:scale(1.2) rotate(180deg)}100%{transform:scale(.8) rotate(360deg)}}
@keyframes pe-slide{0%{transform:translateY(-12%);opacity:0}25%,75%{transform:translateY(0);opacity:1}100%{transform:translateY(6%);opacity:0}}
@keyframes pe-flicker{0%,100%{transform:scale(1,1)}25%{transform:scale(.92,1.12)}50%{transform:scale(1.06,.94)}75%{transform:scale(.96,1.08)}}
@keyframes pe-beat{0%,100%{transform:scale(1)}15%{transform:scale(1.25)}30%{transform:scale(.95)}45%{transform:scale(1.15)}60%{transform:scale(1)}}
`;
const SPEED = { sway: 2.4, twinkle: 1.1, pop: 1.6, tilt: 1.6, float: 2.2, flash: 1.4, drip: 1.5, droop: 2.4, spin: 1.8, slide: 1.6, flicker: 0.5, beat: 1.0 };

let mapP = null;
/** emote-map.json 읽기 (한 번만) */
export function loadMap(base = './') {
  mapP ??= fetch(new URL('emote-map.json', new URL(base, location.href))).then((r) => r.json());
  return mapP;
}

/** 파일 이름 → 표정 번호 2자리 (없으면 null) */
export const exprOf = (src) => (decodeURIComponent(src).match(/-[AB]-(\d\d)-/) || [])[1] ?? null;

/** 한 칸 그리기 — el 안에 초상 + (있으면) 기호 */
export async function mount(el, { base = './' } = {}) {
  if (!document.getElementById('pe-css')) { const s = document.createElement('style'); s.id = 'pe-css'; s.textContent = css; document.head.append(s); }
  const map = await loadMap(base), src = el.dataset.portrait, want = el.dataset.emote;
  const wrap = document.createElement('div'); wrap.className = 'pe-wrap' + ('still' in el.dataset ? ' still' : ''); wrap.style.width = el.dataset.width || '100%';
  const por = new Image(); por.className = 'pe-por'; por.src = src; por.alt = el.dataset.alt || ''; wrap.append(por);
  const n = want === 'off' ? null : want || exprOf(src);
  const e = n && map.emote[n];
  if (e) {
    const emo = new Image(); emo.className = 'pe-emo'; emo.src = new URL(e.file, new URL(base, location.href)).href; emo.alt = '';
    Object.assign(emo.style, { left: e.left ?? map.place.left, top: e.top ?? map.place.top, width: e.width ?? map.place.width });
    if (e.anim) { emo.style.setProperty('--pe-a', `pe-${e.anim}`); emo.style.setProperty('--pe-d', `${SPEED[e.anim] ?? 1.2}s`); }
    wrap.append(emo);
  }
  el.replaceChildren(wrap);
}

/** 쪽 안의 [data-portrait] 모두 */
export const mountAll = (opt) => Promise.all([...document.querySelectorAll('[data-portrait]')].map((el) => mount(el, opt)));
