#!/usr/bin/env python3
"""🙂 묶음 원본을 용사별로 잘라 키우기 (AI 없음 · 그림 내용은 안 바뀜)

  python3 -I tools/hero-rework/portrait_upscale.py <원본 폴더> <hero-data.json> <out 폴더>
  몽타주 627 → 1881 (3배) · 눈빛 724 × 362 → 1774 × 887 (낱장 18 ~ 33 과 같은 크기)
  원래 크기에서 번진 1 px 만 가까운 평평한 색으로 붙임(쿠와하라 2 × 2) → 네모 그대로 정수배 → 크기 맞춤
  (키운 뒤 크게 거르면 도트 모서리가 둥글어져서 안 씀)
"""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
BUST = {1: [0, 16, 23, 24], 2: [8, 5, 18, 31], 3: [17, 19, 20, 7], 4: [1, 12, 32, 14], 5: [13, 29, 27, 6],
        6: [21, 22, 28, 30], 7: [2, 3, 26, 15], 8: [4, 33, 25], 9: [10, 11, 9]}

def kuwahara(a, r):
    a = a.astype(np.float32); n = r + 1; best = None
    mean = np.stack([ndi.uniform_filter(a[..., c], n, mode='nearest') for c in range(3)], -1)
    var = sum(ndi.uniform_filter(a[..., c] ** 2, n, mode='nearest') - mean[..., c] ** 2 for c in range(3))
    H, W = var.shape; yy, xx = np.mgrid[0:H, 0:W]; o = (r + 1) // 2; out = np.empty_like(a); best = np.full((H, W), np.inf, np.float32)
    for dy in (-o, o):
        for dx in (-o, o):
            y, x = (yy + dy).clip(0, H - 1), (xx + dx).clip(0, W - 1); v = var[y, x]; m = v < best
            best[m] = v[m]; out[m] = mean[y, x][m]
    return out.clip(0, 255).astype(np.uint8)

def job(t):
    f, box, size, out = t
    a = kuwahara(np.asarray(Image.open(f).convert('RGB').crop(box)), 1); k = -(-size[0] // a.shape[1])   # 원래 크기에서 번진 1 px 정리
    im = Image.fromarray(a).resize((a.shape[1] * k, a.shape[0] * k), Image.NEAREST)                       # 네모 그대로 정수배
    if im.size != size: im = im.resize(size, Image.BOX)
    im.save(out); return os.path.basename(out)

if __name__ == '__main__':
    src, data, out = sys.argv[1:4]; nm = {h['id']: h['name'] for h in json.load(open(data))['heroes']}; nm[16] = '로안각성'
    os.makedirs(f'{out}/상반신', exist_ok=True); os.makedirs(f'{out}/눈빛', exist_ok=True); J = []
    for s, ids in BUST.items():
        for q, i in enumerate(ids):
            x, y = q % 2 * 627, q // 2 * 627; J.append((f'{src}/bust-{s}.png', (x, y, x + 627, y + 627), (1881, 1881), f'{out}/상반신/hero-{i:02d}-{nm[i]}-상반신.png'))
    for i in range(18):
        q = i % 6; x, y = q % 3 * 724, q // 3 * 362
        J.append((f'{src}/eyes-{i // 6 + 1}.png', (x, y, x + 724, y + 362), (1774, 887), f'{out}/눈빛/hero-{i:02d}-{nm[i]}-눈빛.png'))
    for i in range(18, 34): Image.open(f'{src}/eye-{i}.png').save(f'{out}/눈빛/hero-{i}-{nm[i]}-눈빛.png')
    with ProcessPoolExecutor() as ex: print(len(list(ex.map(job, J))), '장 키움')
