#!/usr/bin/env python3
"""🎨 축제 디펜스 그림 넣기 (주문 hero-v2 docs/handoff/assets/td2/ORDERS.md · 머리 9 · 2026-12-06)
받은 그림(마젠타 #FF00FF 바탕 · 8배 확대 · 칸 줄) → 투명 · 원래 크기(nearest) · 칸마다 발 기준선 맞춤 → 한 줄(또는 여러 줄) webp 시트
  칸 = 원본을 cols × rows 로 고르게 나눈 뒤 칸마다 보이는 부분만 찾아 · 모든 칸 같은 배율(가장 큰 칸이 cell 의 94%) · 아래 가운데 정렬
사용: python3 -I tools/art/td2cut.py <번호> <그림.png> [출력 폴더=public/art/td2]
  번호 = td2-1 · td2-2 · td2-3 · td2-4 · td2-5 · td2-6 (지도 배경 td2-m1~m5 = 16:9 · 원래 512×288 webp)
"""
import os
import sys
import numpy as np
from PIL import Image

# 번호 → (이름, 칸 크기, 열, 줄, 줄마다 칸 수)  · 칸 수가 줄마다 다르면 왼쪽부터
SPEC = {
    'td2-1': ('td2-mon-n', 48, 6, 1, [6]),
    'td2-2': ('td2-mon-f', 48, 6, 1, [6]),
    'td2-3': ('td2-mon-t', 64, 6, 1, [6]),
    'td2-4': ('td2-mon-b', 128, 4, 3, [4, 2, 4]),
    'td2-5': ('td2-castle', 128, 4, 1, [4]),
    'td2-6': ('td2-supply', 32, 3, 1, [3]),
}
MAPS = {'td2-m1': 'forest', 'td2-m2': 'volcano', 'td2-m3': 'ice', 'td2-m4': 'desert', 'td2-m5': 'crypt'}


def key(im):
    """마젠타 바탕 → 투명 (분홍 테도) · 나머지 그대로"""
    a = np.asarray(im.convert('RGBA')).copy()
    r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
    bg = (r > 170) & (b > 170) & (g < 110) & (np.abs(r - b) < 80)
    a[..., 3] = np.where(bg, 0, 255)
    return Image.fromarray(a, 'RGBA')


def bbox(cell):
    al = np.asarray(cell)[..., 3]
    ys, xs = np.nonzero(al > 0)
    if not len(xs): return None
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def cut(no, src, out):
    name, C, cols, rows, per = SPEC[no]
    im = key(Image.open(src))
    W, H = im.size
    cw, ch = W / cols, H / rows
    cells = []
    for r in range(rows):
        for c in range(per[r]):
            cell = im.crop((round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch)))
            cells.append((r, c, cell, bbox(cell)))
    big = max(max(b[2] - b[0], b[3] - b[1]) for *_, b in cells if b)
    k = C * 0.94 / big
    sheet = Image.new('RGBA', (C * cols, C * rows), (0, 0, 0, 0))
    for r, c, cell, b in cells:
        if not b: continue
        part = cell.crop(b)
        w, h = max(1, round(part.width * k)), max(1, round(part.height * k))
        part = part.resize((w, h), Image.NEAREST)
        sheet.alpha_composite(part, (c * C + (C - w) // 2, r * C + C - h - round(C * 0.03)))
    os.makedirs(out, exist_ok=True)
    dst = os.path.join(out, f'{name}-v1.webp')
    sheet.save(dst, 'WEBP', lossless=True)
    print(f'✅ {no} → {dst} · 칸 {C}px · {cols}×{rows} · 칸 {sum(per)}개 · 배율 {k:.3f}')


def cut_map(no, src, out):
    im = Image.open(src).convert('RGB')
    W, H = im.size
    tw = min(W, round(H * 16 / 9)); th = round(tw * 9 / 16)
    im = im.crop(((W - tw) // 2, (H - th) // 2, (W - tw) // 2 + tw, (H - th) // 2 + th)).resize((512, 288), Image.NEAREST)  # 주문 = 원래 512×288 × 4배 → 원래 크기로 (TV 가 nearest 로 키움 · 어중간한 배율로 도트가 깨지지 않게)
    os.makedirs(out, exist_ok=True)
    dst = os.path.join(out, f'td2-map-{MAPS[no]}-v1.webp')
    im.save(dst, 'WEBP', lossless=True)
    print(f'✅ {no} → {dst} · 512×288 (TV 에서 nearest 로 키움)')


if __name__ == '__main__':
    no, src = sys.argv[1], sys.argv[2]
    out = sys.argv[3] if len(sys.argv) > 3 else 'public/art/td2'
    if no in MAPS: cut_map(no, src, out)
    elif no in SPEC: cut(no, src, out)
    else: sys.exit(f'모르는 번호 {no} · {", ".join([*SPEC, *MAPS])}')
