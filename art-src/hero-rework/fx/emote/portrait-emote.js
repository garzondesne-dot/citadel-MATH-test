// 🙂 표정 초상 + 이모지 겹치기 — 원본 초상 그림은 건드리지 않고, 화면에서만 기호 그림을 위에 얹는다
//
//   <div data-portrait="emote/../../expression/01/textbook-A/hero-01-누아-A-05-골똘.png"></div>
//   <script type="module">import { mountAll } from './portrait-emote.js'; mountAll({ base: './' });</script>
//
//   · 파일 이름의 「-A-05-」에서 표정 번호를 읽어 emote-map.json 의 기호를 고름 (00 기본값 · 13 필살기 = 기호 없음)
//   · data-emote="off" 를 주면 그 초상만 기호를 끔 · data-emote="07" 처럼 번호를 직접 줄 수도 있음
//   · 기호 그림 = 도트 → image-rendering: pixelated 로 또렷하게

const css = `
.pe-wrap{position:relative;display:inline-block;line-height:0}
.pe-wrap>img.pe-por{display:block;width:100%;height:auto}
.pe-wrap>img.pe-emo{position:absolute;image-rendering:pixelated;pointer-events:none;filter:drop-shadow(0 1px 0 #0003)}
`;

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
  const wrap = document.createElement('div'); wrap.className = 'pe-wrap'; wrap.style.width = el.dataset.width || '100%';
  const por = new Image(); por.className = 'pe-por'; por.src = src; por.alt = el.dataset.alt || ''; wrap.append(por);
  const n = want && want !== 'off' ? want : want === 'off' ? null : exprOf(src);
  const e = n && map.emote[n];
  if (e) {
    const emo = new Image(); emo.className = 'pe-emo'; emo.src = new URL(e.file, new URL(base, location.href)).href; emo.alt = '';
    Object.assign(emo.style, { right: map.place.right, top: map.place.top, width: map.place.width });
    wrap.append(emo);
  }
  el.replaceChildren(wrap);
}

/** 쪽 안의 [data-portrait] 모두 */
export const mountAll = (opt) => Promise.all([...document.querySelectorAll('[data-portrait]')].map((el) => mount(el, opt)));
