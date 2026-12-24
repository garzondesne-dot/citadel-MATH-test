#!/usr/bin/env python3
"""🙂 몽타주 · 눈빛 시트 되살리기 — 자홍(#FF00FF) 배경 원본에서 다시 오려 구멍 없는 새 판을 만든다

  python3 -I tools/hero-rework/portrait_restore.py <원본 폴더> <옛 몽타주.webp> <옛 눈빛.webp> <hero-data.json> <out 폴더>
  원본 폴더 = bust-1.png ~ bust-9.png (2 × 2) · eyes-1 ~ 3.png (3 × 2 · 00 ~ 17) · eye-<18 ~ 33>.png (2:1)
  옛 시트의 칸 자리를 그대로 씀 · 자리 맞음은 옛 그림의 불투명한 곳 색 차이로 확인
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC, OLDB, OLDE, DATA, OUT = sys.argv[1:6]
BUST = {1: [0, 16, 23, 24], 2: [8, 5, 18, 31], 3: [17, 19, 20, 7], 4: [1, 12, 32, 14], 5: [13, 29, 27, 6],
        6: [21, 22, 28, 30], 7: [2, 3, 26, 15], 8: [4, 33, 25], 9: [10, 11, 9]}
EYES3 = {1: range(0, 6), 2: range(6, 12), 3: range(12, 18)}  # 3 × 2 묶음
EYES = range(18, 34)

def key(im):
    """자홍 → 투명. 배경과 이어진 곳 + 거의 순수한 자홍만 지움 (보라 옷 · 머리는 남김)"""
    a = np.asarray(im.convert('RGB')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(r, b) - g                                   # 자홍 정도 0 ~ 255
    pure = (m > 215) & (r > 225) & (b > 225)                   # 순수 배경
    loose = (m > 150) & (r > 200) & (b > 200)
    lab, _ = ndi.label(loose); keep = np.unique(lab[pure]); bg = np.isin(lab, keep[keep > 0]) & loose
    alpha = np.where(bg, np.clip((235 - m) / 85, 0, 1), 1.0); alpha[pure] = 0
    ring = ndi.binary_dilation(alpha == 0, iterations=3) & (alpha > 0)
    out = a.copy(); spill = np.clip(m - 40, 0, None) * ring     # 가장자리 3px 만 자홍 물 빼기
    strong = ring & (m > 90) & (r > 150) & (b > 150)
    out[..., 0] = np.where(strong, r - spill * .8, r); out[..., 2] = np.where(strong, b - spill * .8, b)
    return np.dstack([out.clip(0, 255), alpha * 255])

def glow(rgba, src, box):
    """흰 빛이 자홍 배경에 섞인 곳 → 흰색 + 투명도 로 되돌림 (box = 0 ~ 1 비율)"""
    h, w = rgba.shape[:2]; x0, y0, x1, y1 = [int(v * k) for v, k in zip(box, (w, h, w, h))]
    a = np.asarray(src.convert('RGB')).astype(float)[y0:y1, x0:x1]; m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    t = (a[..., 0] > 190) & (a[..., 2] > 190) & (m > 15); v = rgba[y0:y1, x0:x1]
    al = np.clip(1 - m / 250, 0, 1); al[al < .06] = 0
    v[t] = np.dstack([np.full_like(m, 255), np.full_like(m, 244), np.full_like(m, 255), al * 255])[t]
    return rgba
GLOW = {17: (.66, .05, 1, .5)}

def fit(rgba, w, h):
    """알파 곱한 채 줄이기 (가장자리 색 번짐 방지)"""
    p = rgba.copy(); al = p[..., 3:] / 255; p[..., :3] *= al
    ch = [np.asarray(Image.fromarray(p[..., i].astype(np.float32), 'F').resize((w, h), Image.BOX)) for i in range(4)]
    A = np.maximum(ch[3], 1e-3) / 255
    return Image.fromarray(np.dstack([np.clip(ch[i] / A, 0, 255) for i in range(3)] + [ch[3].clip(0, 255)]).astype(np.uint8), 'RGBA')

def diff(new, old):
    n, o = np.asarray(new).astype(float), np.asarray(old).astype(float); m = (n[..., 3] > 250) & (o[..., 3] > 250)
    hole = ((n[..., 3] > 250) & (o[..., 3] < 60)).mean() * 100; lost = ((n[..., 3] < 60) & (o[..., 3] > 250)).mean() * 100
    return round(np.abs(n[m][:, :3] - o[m][:, :3]).mean(), 1), round(hole, 1), round(lost, 1)

os.makedirs(OUT, exist_ok=True); P = json.load(open(DATA))['portraits']['list']
ob, oe = Image.open(OLDB).convert('RGBA'), Image.open(OLDE).convert('RGBA'); nb, ne = ob.copy(), oe.copy()
print('몽타주 번호: 색 차이 · 메운 구멍% · 사라진 곳%')
for s, ids in BUST.items():
    im = Image.open(f'{SRC}/bust-{s}.png'); W, H = im.width // 2, im.height // 2
    for q, i in enumerate(ids):
        x, y = q % 2 * W, q // 2 * H; q0 = im.crop((x, y, x + W, y + H)); k = key(q0); k = glow(k, q0, GLOW[i]) if i in GLOW else k; c = fit(k, 256, 256)
        cx, cy = P[str(i)][0] * 256, P[str(i)][1] * 256; print(f'{i:02d}', *diff(c, ob.crop((cx, cy, cx + 256, cy + 256))))
        nb.paste(c, (cx, cy)); c.save(f'{OUT}/bust-{i:02d}.png')
print('눈빛 번호: 같은 순서')
srcs = {i: Image.open(f'{SRC}/eye-{i:02d}.png') for i in EYES}
for s, ids in EYES3.items():
    im = Image.open(f'{SRC}/eyes-{s}.png'); X = [round(im.width * v / 3) for v in range(4)]; Y = [0, im.height // 2, im.height]
    for q, i in enumerate(ids): srcs[i] = im.crop((X[q % 3], Y[q // 3], X[q % 3 + 1], Y[q // 3 + 1]))
for i in sorted(srcs):
    c = fit(key(srcs[i]), 512, 256); cx, cy = i % 3 * 512, i // 3 * 256
    print(f'{i:02d}', *diff(c, oe.crop((cx, cy, cx + 512, cy + 256)))); ne.paste(c, (cx, cy)); c.save(f'{OUT}/eye-{i:02d}.png')
nb.save(f'{OUT}/hero-portraits-v3.webp', quality=92, alpha_quality=100, method=6); ne.save(f'{OUT}/hero-faces-v4.webp', quality=92, alpha_quality=100, method=6)
