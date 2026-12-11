#!/usr/bin/env python3
"""🧙 등신 자 (📜 2026-12-12 선생님 1-A) — 칸마다 「머리 크기 ÷ 서기 칸 머리 크기」를 숫자로

  서기 칸(시트 0줄 0칸)의 머리(위에서 neck 줄까지)를 본으로 떠서, 다른 칸마다 배율 0.80 ~ 1.20 · 자리를 바꿔 가며
  가장 잘 겹치는 곳을 찾음 → head = 그 배율. 몸 전체 키는 뒤처리에서 118 로 맞췄으므로 head ≠ 1.00 이면 등신이 바뀐 것.
  ±3% 안 = ✔ · 3 ~ 6% = △ · 6% 넘음 = ✖

  python3 -I tools/hero-rework/ruler.py <기준 시트.webp> <띠-cells.png> [--neck 0.54]
"""
import argparse, json
import numpy as np
from PIL import Image

CW, CH = 256, 144


def cells(path, row=None):
    im = np.asarray(Image.open(path).convert('RGBA'))
    if row is not None:
        im = im[row * CH:(row + 1) * CH]
    return [im[:, i * CW:(i + 1) * CW] for i in range(im.shape[1] // CW) if im[:, i * CW:(i + 1) * CW, 3].any()]


def head_template(cell, neck=0.54):
    a = cell[..., 3] > 0
    ys, xs = np.nonzero(a); top, bot = ys.min(), ys.max()
    ny = top + int((bot - top + 1) * neck)
    sub = cell[top:ny]
    cols = np.nonzero(sub[..., 3].any(0))[0]
    return sub[:, cols.min():cols.max() + 1]


def score(win, tpl):
    """겹침 점수: 알파 IoU 0.5 + 색 차이 0.5 (색은 둘 다 있는 칸만)"""
    a, b = win[..., 3] > 0, tpl[..., 3] > 0
    inter, uni = (a & b).sum(), (a | b).sum()
    if uni == 0: return 0
    both = a & b
    cd = np.abs(win[..., :3].astype(int) - tpl[..., :3].astype(int))[both].mean() / 255 if both.any() else 1
    return 0.5 * inter / uni + 0.5 * (1 - cd)


def head_scale(cell, tpl):
    a = cell[..., 3] > 0
    if not a.any(): return None, 0
    ys, xs = np.nonzero(a); top = ys.min()
    best = (0, 1.0)
    for s in np.arange(0.80, 1.201, 0.02):
        h, w = max(4, round(tpl.shape[0] * s)), max(4, round(tpl.shape[1] * s))
        t = np.asarray(Image.fromarray(tpl).resize((w, h), Image.NEAREST))
        for dy in range(-4, 30, 2):
            y0 = top + dy
            if y0 < 0 or y0 + h > CH: continue
            for x0 in range(max(0, xs.min() - 10), min(CW - w, xs.max() - w + 10) + 1, 2):
                sc = score(cell[y0:y0 + h, x0:x0 + w], t)
                if sc > best[0]: best = (sc, s)
    return round(float(best[1]), 2), round(float(best[0]), 3)


def mark(s):
    if s is None: return '—'
    d = round(abs(s - 1), 3)
    return '✔' if d <= 0.03 else '△' if d <= 0.06 else '✖'


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('base'); ap.add_argument('strips', nargs='+'); ap.add_argument('--neck', type=float, default=0.54); ap.add_argument('--row', type=int, action='append')
    a = ap.parse_args()
    stand = cells(a.base, 0)[0]; tpl = head_template(stand, a.neck)
    ref = head_scale(stand, tpl)[0] or 1.0  # 본을 자기 칸에 대 본 값(줄이기 반올림 치우침) = 1.00 으로 맞춤
    out = {}
    for p in a.strips:
        rows = a.row if p == a.base and a.row else [None]
        for r in rows:
            k = f'{p.split("/")[-1]}' + (f'#row{r}' if r is not None else '')
            res = [(lambda v: (round(v[0] / ref, 2) if v[0] else None, v[1]))(head_scale(c, tpl)) for c in cells(p, r)]
            out[k] = [{'head': s, 'fit': f, 'mark': mark(s)} for s, f in res]
            print(k, ' · '.join(f"{x['head']}{x['mark']}" for x in out[k]))
