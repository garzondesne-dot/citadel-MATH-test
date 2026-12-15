#!/usr/bin/env python3
"""🧙 용사 재정비 뒤처리 (📜 요청 #2 · 2026-12-11) — Nano Banana 3 / PixelLab 이 뽑은 초록 바탕 그림 → 게임 칸

  동작 줄(가로 띠 N칸)  →  칸 256 × 144 · 키 118 · 발끝 y=135 · 가운데 · 알파 0/255
  표정 세트(4 × 4 격자) →  13칸 정사각 초상 (얼굴 가운데 · 크기 같음)

  python3 -I tools/hero-rework/post.py strip 00_walk_v1.png --cells 6 --out out/
  python3 -I tools/hero-rework/post.py face  19_face_v1.png --out out/

  순서: ① 초록 #00FF00 빼기(초록 쪽으로 치우친 가장자리 번짐도 빼고 남은 초록기 제거)
        ② 칸 나누기 ③ 칸마다 가장 큰 덩어리 + 거기 붙은 것만 남김(워터마크 ✦ · 먼지 = 떨어진 작은 조각 지움)
        ④ 띠 전체를 같은 배율로(서기 칸 키 → 118) · 같은 아래 기준(가장 낮은 발끝 → 135) — 점프 칸은 위로 뜬 그대로
        ⑤ 가운데 = 다리(아래 30%) 가운데를 x=128 에 ⑥ (선택) 색 수 줄이기 --colors 64
  원본은 바꾸지 않음 · 결과 = <이름>-cells.png + <이름>-report.json + <이름>-check.png(발끝 · 키 선 그린 확인용)
"""
import argparse, json, os, sys
from collections import deque
import numpy as np
from PIL import Image

CELL_W, CELL_H, FOOT_Y, HEIGHT = 256, 144, 135, 118


def _grow(mask: np.ndarray, n: int) -> np.ndarray:
    """4-이웃으로 n 칸 넓히기"""
    m = mask.copy()
    for _ in range(n):
        g = m.copy(); g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]; m = g
    return m


def _flood(seed: np.ndarray, allow: np.ndarray) -> np.ndarray:
    """seed 에서 allow 안으로만 번지는 4-이웃 채우기"""
    m = seed & allow
    while True:
        g = m.copy(); g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]; g &= allow
        if (g == m).all(): return m
        m = g


def key_green(rgb: np.ndarray) -> np.ndarray:
    """초록 바탕 → 알파 (📜 2026-12-15 고침: 용사 몸의 초록 = 리라 모자 · 리아넬 망토 · 루멘 리본은 지키기)
    ① 바탕 = 거의 순수한 #00FF00 (초록이 빨강 · 파랑보다 100 넘게 큼) 중 그림 테두리에서 이어진 것
    ② 가장자리 번짐 = ① 에서 2px 안쪽의 「초록 쪽으로 치우친」 칸만 바탕으로 · 몸 안 초록은 손대지 않음
    ③ 초록기 빼기(despill) = 바탕과 맞닿은 2px 테두리에만"""
    r, g, b = (rgb[..., i].astype(np.int16) for i in range(3))
    m = np.maximum(r, b)
    strict = (g - m > 100) & (g > 160)
    edge = np.zeros_like(strict); edge[0, :] = edge[-1, :] = True; edge[:, 0] = edge[:, -1] = True
    bg = _flood(edge | strict, strict)  # 테두리에 이어진 순수 초록 = 바탕 (몸 안에 갇힌 순수 초록 틈도 바탕과 이어지면 같이)
    # 몸 안에 갇힌 순수 #00FF00 구멍(팔 사이 등)도 바탕: 아주 순수한 것만
    bg |= (g - m > 150) & (g > 200)
    loose = (g - m > 45) | ((g > 150) & (g - m > 30))
    bg |= loose & _grow(bg, 2)
    out = rgb.copy()
    ring = _grow(bg, 2) & ~bg
    spill = ring & (g > m)
    out[..., 1] = np.where(spill, m, g).astype(np.uint8)
    a = np.where(bg, 0, 255).astype(np.uint8)
    return np.dstack([out, a])


def components(mask: np.ndarray):
    """4-이웃 덩어리 (scipy 없이) → [(크기, [(y, x)…])] 큰 것부터"""
    h, w = mask.shape
    seen = np.zeros_like(mask, bool)
    comps = []
    ys, xs = np.nonzero(mask)
    for y0, x0 in zip(ys, xs):
        if seen[y0, x0]:
            continue
        q = deque([(y0, x0)]); seen[y0, x0] = True; pts = []
        while q:
            y, x = q.popleft(); pts.append((y, x))
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = y + dy, x + dx
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True; q.append((ny, nx))
        comps.append((len(pts), pts))
    comps.sort(key=lambda c: -c[0])
    return comps


def clean(cell: np.ndarray, gap: int = 6, min_keep: float = 0.004) -> np.ndarray:
    """가장 큰 덩어리 + 그 상자에서 gap 안에 있는 덩어리만 남김 · 떨어진 작은 조각(워터마크 ✦ · 먼지)은 지움"""
    a = cell[..., 3] > 0
    comps = components(a)
    if not comps:
        return cell
    total = a.sum()
    keep = np.zeros_like(a)
    pts = np.array(comps[0][1]); y0, x0 = pts.min(0) - gap; y1, x1 = pts.max(0) + gap
    for n, p in comps:
        p = np.array(p)
        py0, px0 = p.min(0); py1, px1 = p.max(0)
        near = not (py1 < y0 or py0 > y1 or px1 < x0 or px0 > x1)
        if n == comps[0][0] or (near and n >= max(4, total * min_keep * 0.1)) or n >= total * 0.15:
            keep[p[:, 0], p[:, 1]] = True
    out = cell.copy(); out[..., 3] = np.where(keep, 255, 0)
    return out


def bbox(a: np.ndarray):
    ys, xs = np.nonzero(a > 0)
    return (xs.min(), ys.min(), xs.max(), ys.max()) if len(xs) else None


def leg_cx(a: np.ndarray):
    b = bbox(a)
    if not b: return None
    x0, y0, x1, y1 = b; top = y1 - int((y1 - y0) * 0.3)
    xs = np.nonzero(a[top:y1 + 1] > 0)[1]
    return float(xs.mean()) if len(xs) else (x0 + x1) / 2


def scale_rgba(img: Image.Image, k: float) -> Image.Image:
    """줄이기: 색은 premultiplied 로 LANCZOS · 알파는 128 문턱(반투명 없음)"""
    w, h = max(1, round(img.width * k)), max(1, round(img.height * k))
    arr = np.asarray(img).astype(np.float32)
    pm = arr.copy(); pm[..., :3] *= arr[..., 3:4] / 255
    sm = np.asarray(Image.fromarray(pm.clip(0, 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(np.float32)
    al = sm[..., 3:4]
    rgb = np.where(al > 0, sm[..., :3] * 255 / np.maximum(al, 1), 0)
    out = np.dstack([rgb, np.where(al[..., 0] >= 128, 255, 0)]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out)


# 📜 요청 #5: Flow 가 8:1 캔버스로만 뽑으니 칸이 모자란 동작은 더 뽑고 골라 씀 (주문 칸 수 · 받은 칸 수 → 쓸 칸)
ORDER = {'idle': 8, 'walk': 6, 'attack': 4, 'hit': 2, 'win': 2, 'fall': 2, 'cheer': 4, 'portal': 4, 'sit': 2, 'rise': 3, 'think': 2, 'pant': 8, 'charge': 3, 'emote': 8}  # 📜 12/14 = 로안 v12 칸 수 그대로  # 📜 12/12 선생님 채택 hit_v6 = 2칸 (젖힘 · 버팀) · 요청 #6 의 4칸은 되돌림
GROUND = {'fall', 'sit'}
PICK = {('rise', 4): [0, 1, 2]}  # rise 4번째 = 3번째 자세 그대로 · hit 4칸은 모두 씀


def motion_of(path):
    b = os.path.basename(path).split('_')
    return b[1] if len(b) > 2 else ''


def distinct_pick(raw, want):
    """규칙이 없을 때: 바로 옆 칸과 가장 닮은 칸부터 빼서 want 칸 남김 (같은 자세를 두 번 그린 칸 = 버림)"""
    keep = list(range(len(raw)))
    def diff(i, j):
        a, b = raw[i][..., 3] > 0, raw[j][..., 3] > 0
        return (a ^ b).sum() / max(1, (a | b).sum())
    while len(keep) > want:
        d = [diff(keep[k], keep[k - 1]) for k in range(1, len(keep))]
        keep.pop(1 + int(np.argmin(d)))  # 뒤 칸을 뺌 (앞 칸 = 먼저 그린 자세 유지)
    return keep


def figure_cuts(alpha, n):
    """그림 덩어리 위치로 칸 경계 찾기 (📜 2026-12-15 Flow 가 칸 간격에 안 맞춰 그림 → 똑같이 나누면 한 장면이 잘림)
    세로로 비어 있는 틈(12px 이상)으로 덩어리를 나누고 · 작은 덩어리(워터마크 ✦ · 먼지)는 버림 · 덩어리 수 = n 이면 덩어리 사이 가운데를 경계로 · 아니면 None"""
    col = (alpha > 0).sum(0); on = col > 2; runs = []; i = 0; W = len(on)
    while i < W:
        if on[i]:
            j = i
            while j < W and (on[j] or (j + 12 < W and on[j:j + 12].any())): j += 1
            runs.append([i, j, int(col[i:j].sum())]); i = j
        else: i += 1
    if not runs: return None
    big = max(r[2] for r in runs); runs = [r for r in runs if r[2] >= big * 0.15]
    if len(runs) != n: return None
    return [0] + [(runs[k][1] + runs[k + 1][0]) // 2 for k in range(n - 1)] + [W]


def _foot_prof(im: Image.Image) -> np.ndarray:
    """발 쪽(몸 아래 35%) 세로 합 = 칸 안 좌우 자리 맞추기용"""
    a = np.asarray(im)[..., 3] > 0; bb = bbox(a)
    if not bb: return np.zeros(im.width)
    y0 = bb[3] - int((bb[3] - bb[1]) * 0.35)
    return a[y0:bb[3] + 1].sum(0).astype(float)


def steady_dx(ims, cxs, k, mo):
    """칸마다 좌우 자리 (📜 2026-12-15 「이리저리 움직이는 경우」 고침)
    첫 칸 = 다리 가운데를 x=128 · 나머지 칸 = 발 쪽 모양을 첫 칸에 가장 잘 겹치는 자리(±40px) · 쓰러짐 · 앉기는 칸마다 다리 가운데"""
    dx0 = [round(CELL_W / 2 - c * k) for c in cxs]
    if mo in GROUND or len(ims) < 2: return dx0
    P = 64; W = CELL_W + 2 * P
    def place(pr, dx):
        v = np.zeros(W); x = dx + P; lo, hi = max(0, x), min(W, x + len(pr))
        if hi > lo: v[lo:hi] = pr[lo - x:hi - x]
        return v
    ref = place(_foot_prof(ims[0]), dx0[0]); out = [dx0[0]]
    for im, d in zip(ims[1:], dx0[1:]):
        pr = _foot_prof(im); best, bs = d, -1.0
        for sft in range(-40, 41):
            sc = float((place(pr, d + sft) * ref).sum())
            if sc > bs: bs, best = sc, d + sft
        out.append(best)
    return out


def strip(path, cells, out_dir, ref=0, colors=0, name=None, scale=0.0, pick=None, reverse=False):
    src = Image.open(path).convert('RGB')
    rgba = key_green(np.asarray(src))
    W, H = src.size; cw = W / cells
    fc = figure_cuts(rgba[..., 3], cells); cuts = fc or [round(i * cw) for i in range(cells + 1)]
    raw = [clean(rgba[:, cuts[i]:cuts[i + 1]]) for i in range(cells)]
    got, mo = cells, motion_of(path)
    if pick is None and ORDER.get(mo, cells) < cells:
        pick = PICK.get((mo, cells)) or distinct_pick(raw, ORDER[mo])
    if pick:
        raw = [raw[i] for i in pick]; cells = len(raw)
    if reverse:
        raw = raw[::-1]
    boxes = [bbox(c[..., 3]) for c in raw]
    if any(b is None for b in boxes):
        sys.exit(f'빈 칸이 있음: {[i for i, b in enumerate(boxes) if b is None]}')
    ref_h = boxes[ref][3] - boxes[ref][1] + 1
    k = scale or HEIGHT / ref_h  # --scale = 같은 캔버스로 뽑은 다른 띠(서 있는 칸이 없는 줄)와 같은 배율
    foot = max(b[3] for b in boxes)  # 띠에서 가장 낮은 발끝 = 바닥 (점프 칸은 위로 뜬 그대로)
    cxs = [leg_cx(c[..., 3]) for c in raw]; cx = float(np.median(cxs))  # 덩어리로 자른 띠 = 칸마다 자기 다리 가운데
    sheet = Image.new('RGBA', (CELL_W * cells, CELL_H), (0, 0, 0, 0))
    rep = {'src': os.path.basename(path), 'got': got, 'pick': pick, 'reverse': reverse, 'cells': cells, 'ref': ref, 'scale': round(k, 4), 'frames': []}
    ims = [scale_rgba(Image.fromarray(c), k) for c in raw]
    # 줄인 뒤 실제 가장 낮은 발끝이 정확히 135 에 오게 (반올림 ±1 보정)
    low = max(bbox(np.asarray(im)[..., 3])[3] - round((foot + 1) * k) for im in ims)
    dxs = steady_dx(ims, cxs, k, mo)
    for i, (c, im) in enumerate(zip(raw, ims)):
        dx = dxs[i]; dy = FOOT_Y - round((foot + 1) * k) - low
        if mo in GROUND:  # 쓰러짐 · 앉기 = 칸마다 몸 아래 끝을 바닥(135)에 (뛰는 칸 없음 · 무릎 · 누운 몸이 뜨지 않게)
            dy = FOOT_Y - bbox(np.asarray(im)[..., 3])[3]
        cell = Image.new('RGBA', (CELL_W, CELL_H), (0, 0, 0, 0)); cell.alpha_composite(im, (dx, dy)) if dx >= 0 and dy >= 0 else cell.paste(im, (dx, dy), im)
        a = np.asarray(cell)[..., 3]; b = bbox(a)
        clip = bool(b and (b[0] == 0 or b[1] == 0 or b[2] == CELL_W - 1 or b[3] == CELL_H - 1))
        rep['frames'].append({'i': i, 'h': int(b[3] - b[1] + 1), 'foot': int(b[3]), 'cx': round(leg_cx(a), 1), 'clip': clip})
        sheet.paste(cell, (i * CELL_W, 0))
    if colors:
        q = sheet.convert('RGBA').quantize(colors=colors, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).convert('RGBA')
        qa = np.asarray(q).copy(); qa[..., 3] = np.asarray(sheet)[..., 3]; sheet = Image.fromarray(qa); rep['colors'] = colors
    os.makedirs(out_dir, exist_ok=True)
    base = name or os.path.splitext(os.path.basename(path))[0]
    sheet.save(os.path.join(out_dir, f'{base}-cells.png'), optimize=True)
    chk = Image.new('RGBA', sheet.size, (40, 44, 52, 255)); chk.alpha_composite(sheet)
    px = chk.load()
    for x in range(sheet.width):
        px[x, FOOT_Y] = (255, 80, 80, 255); px[x, FOOT_Y - HEIGHT + 1] = (80, 200, 255, 255)
    chk.resize((chk.width * 2, chk.height * 2), Image.NEAREST).save(os.path.join(out_dir, f'{base}-check.png'))
    json.dump(rep, open(os.path.join(out_dir, f'{base}-report.json'), 'w'), ensure_ascii=False, indent=1)
    return rep


def face(path, out_dir, grid=4, n=13, size=256, name=None):
    src = Image.open(path).convert('RGB'); rgba = key_green(np.asarray(src))
    W, H = src.size; cw, ch = W / grid, H / grid
    cells = []
    for i in range(n):
        r, c = divmod(i, grid)
        cells.append(clean(rgba[round(r * ch):round((r + 1) * ch), round(c * cw):round((c + 1) * cw)]))
    boxes = [bbox(c[..., 3]) for c in cells]
    hmax = max(b[3] - b[1] + 1 for b in boxes if b); wmax = max(b[2] - b[0] + 1 for b in boxes if b); k = min(size * 0.92 / hmax, size * 0.96 / wmax)
    sheet = Image.new('RGBA', (size * n, size), (0, 0, 0, 0)); rep = {'src': os.path.basename(path), 'n': n, 'scale': round(k, 4), 'faces': []}
    for i, (c, b) in enumerate(zip(cells, boxes)):
        if not b: rep['faces'].append({'i': i, 'empty': True}); continue
        im = scale_rgba(Image.fromarray(c[b[1]:b[3] + 1, b[0]:b[2] + 1]), k)
        cell = Image.new('RGBA', (size, size), (0, 0, 0, 0)); cell.alpha_composite(im, ((size - im.width) // 2, size - im.height))  # 어깨 = 칸 아래 · 가운데
        sheet.paste(cell, (i * size, 0)); rep['faces'].append({'i': i, 'w': im.width, 'h': im.height})
    os.makedirs(out_dir, exist_ok=True); base = name or os.path.splitext(os.path.basename(path))[0]
    sheet.save(os.path.join(out_dir, f'{base}-faces.png'), optimize=True)
    json.dump(rep, open(os.path.join(out_dir, f'{base}-report.json'), 'w'), ensure_ascii=False, indent=1)
    return rep


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest='cmd', required=True)
    s = sp.add_parser('strip'); s.add_argument('png'); s.add_argument('--cells', type=int, required=True); s.add_argument('--ref', type=int, default=0, help='키 기준 칸(서 있는 칸)'); s.add_argument('--colors', type=int, default=0); s.add_argument('--scale', type=float, default=0.0, help='배율 직접 (서기 칸 없는 줄 · 같은 캔버스 띠의 배율)'); s.add_argument('--out', default='out'); s.add_argument('--name'); s.add_argument('--pick', help='쓸 칸 번호 (예: 0,2) · 없으면 PICK 규칙 → 닮은 칸 빼기'); s.add_argument('--reverse', action='store_true', help='칸 순서 거꾸로 (뒤로 걷는 걷기)')
    f = sp.add_parser('face'); f.add_argument('png'); f.add_argument('--grid', type=int, default=4); f.add_argument('--n', type=int, default=13); f.add_argument('--size', type=int, default=256); f.add_argument('--out', default='out'); f.add_argument('--name')
    a = ap.parse_args()
    r = strip(a.png, a.cells, a.out, a.ref, a.colors, a.name, a.scale, [int(x) for x in a.pick.split(',')] if a.pick else None, a.reverse) if a.cmd == 'strip' else face(a.png, a.out, a.grid, a.n, a.size, a.name)
    print(json.dumps(r, ensure_ascii=False))
