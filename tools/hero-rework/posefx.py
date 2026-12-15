#!/usr/bin/env python3
"""🧙 동작 이펙트 v2 (용사 공통 · 만화 기호) — 칸 256 × 144 겹치기 띠 · 발 y=135 · 머리 위 y≈17 · 가운데 x=128
  기호 = 도트 그림(3배) + 자동 검은 테두리 · fx-<동작>-back.png (용사 뒤) · fx-<동작>-front.png (용사 앞)
  hit 4 💢 + 충격 별 + 땀 · fall 8 먼지 + 빙글 별 · charge 8 발밑 고리 + 오르는 빛 · cheer 6 ♪ · 하트 · win 6 반짝이 + 하트
  python3 -I tools/hero-rework/posefx.py art-src/hero-rework/fx
"""
import json, math, os, random, sys
from PIL import Image, ImageDraw
CW, CH, FX, FY = 256, 144, 128, 135
INK = (40, 28, 52)
ICON = {
 'heart': [".oo.oo.", "owoooo", "ooooooo", "ooooooo", ".ooooo.", "..ooo..", "...o..."],
 'note': ["...ooo", "...owo", "...o.o", "...o..", "...o..", ".ooo..", "owooo.", "ooooo.", ".ooo.."],
 'spark': ["...o...", "...o...", "..owo..", "oowwwoo", "..owo..", "...o...", "...o..."],
 'anger': ["..o...o..", ".oo...oo.", "oo.....oo", ".........", ".........", ".........", "oo.....oo", ".oo...oo.", "..o...o.."],
 'sweat': ["..o..", ".ooo.", ".ooo.", "ooooo", "owooo", "ooooo", ".ooo."],
 'cross': ["..ooo..", "..owo..", "ooowooo", "owwwwwo", "ooowooo", "..owo..", "..ooo.."],
 'star': ["..o..", ".ooo.", "ooooo", ".ooo.", "o...o"],
}
def blank(): return Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
def icon(im, name, x, y, s, col, a=255, hl=(255, 255, 255)):
    bm = [r.ljust(max(map(len, ICON[name])), '.') for r in ICON[name]]; h, w = len(bm), len(bm[0]); d = ImageDraw.Draw(im); a = int(max(0, min(255, a)))
    x0, y0 = round(x - w * s / 2), round(y - h * s / 2); on = lambda i, j: 0 <= i < h and 0 <= j < w and bm[i][j] != '.'
    for i in range(-1, h + 1):
        for j in range(-1, w + 1):
            if not on(i, j) and any(on(i + di, j + dj) for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                d.rectangle([x0 + j * s, y0 + i * s, x0 + j * s + s - 1, y0 + i * s + s - 1], fill=INK + (a,))
    for i in range(h):
        for j in range(w):
            if bm[i][j] != '.': d.rectangle([x0 + j * s, y0 + i * s, x0 + j * s + s - 1, y0 + i * s + s - 1], fill=(hl if bm[i][j] == 'w' else col) + (a,))
def sq(d, x, y, c, a=255, s=4): d.rectangle([round(x), round(y), round(x) + s - 1, round(y) + s - 1], fill=c + (int(max(0, min(255, a))),))
def ring(d, cx, cy, rx, ry, c, a, back, s=3):
    for i in range(160):
        t = i / 160 * 2 * math.pi
        if (math.sin(t) < 0) == back: sq(d, cx + rx * math.cos(t), cy + ry * math.sin(t), c, a, s)
GOLD, PALE, WHITE, PINK, SKY, RED, DROP, DUST = (255, 211, 77), (255, 247, 176), (255, 255, 255), (255, 120, 170), (110, 210, 255), (240, 60, 60), (130, 200, 255), (205, 195, 180)
def fr(n, fn):
    out = []
    for i in range(n): b, f = blank(), blank(); fn(i, n, b, f); out.append((b, f))
    return out
def hit(i, n, b, f):
    if i < 2: icon(f, 'spark', 170, 84, [5, 7][i], WHITE, [255, 200][i], hl=PALE)
    if i == 1:
        for k in range(8): t = k / 8 * 2 * math.pi; sq(ImageDraw.Draw(f), 170 + 30 * math.cos(t), 84 + 22 * math.sin(t), (255, 160, 60), 230, 5)
    icon(f, 'anger', 178, 22, [3, 4, 4, 4][i], RED, [255, 255, 255, 200][i])
    if i >= 1: icon(f, 'sweat', 88, 30 + (i - 1) * 6, 4, DROP, 255 - (i - 1) * 50)
def fall(i, n, b, f):
    if i < 5:
        for side in (-1, 1):
            for k in range(3):
                x = FX + side * (34 + i * 10 + k * 12); y = FY - 6 - k * 4; r = 6 + i * 1.6 - k; a = 230 * (1 - i / 5)
                for im, dy, c in ((b, 0, (165, 155, 145)), (f, 3, DUST)): ImageDraw.Draw(im).ellipse([x - r, y - r * .7 + dy, x + r, y + r * .7 + dy], fill=c + (int(a),))
    if i >= 2:
        for k in range(3):
            t = (i - 2) / 6 * 2 * math.pi + k * 2.1; x = 124 + 30 * math.cos(t); y = 74 + 7 * math.sin(t)
            icon(f if math.sin(t) > -0.2 else b, 'star', x, y, 4, [GOLD, PALE, (255, 190, 90)][k])
def charge(i, n, b, f):
    rnd = random.Random(3); t = i / n; r = 46 + 7 * math.sin(t * 2 * math.pi)
    for back, im in ((True, b), (False, f)):
        d = ImageDraw.Draw(im); ring(d, FX, FY - 2, r, r * .26, GOLD, 235, back, 4); ring(d, FX, FY - 2, r - 10, (r - 10) * .26, PALE, 150, back, 3)
    d = ImageDraw.Draw(f)
    for _ in range(14):
        x, ph, c = rnd.uniform(-46, 46), rnd.random(), rnd.choice([GOLD, PALE, WHITE]); p = (t + ph) % 1
        sq(d, FX + x * (1 - p * .5), FY - 6 - p * 112, c, 255 * (1 - p) ** .6, 6)
    if i % 4 < 2: icon(f, 'spark', 176, 22, 2, PALE, 230)
def cheer(i, n, b, f):
    """응원 = 힐 주는 동작 → 초록 십자(✚)가 손 위에서 피어올라 위로 퍼짐 + 반짝이 (📜 2026-12-15 선생님 「하트 말고 힐 준다 느낌」)"""
    HEAL, HEAL2 = (90, 230, 120), (180, 255, 190)
    for x, st, sz in ((178, 0, 4), (80, 2, 3), (200, 4, 3)):
        k = (i - st) % n
        if k < 4: icon(f, 'cross', x + (k % 2) * 2, 52 - k * 11, [sz - 1, sz, sz, sz - 1][k], HEAL, [190, 255, 240, 130][k], hl=HEAL2)
    for x, y, st in ((122, 30, 1), (170, 14, 3), (88, 22, 5)):
        k = (i - st) % n
        if k < 2: icon(f, 'spark', x, y, [1, 2][k], HEAL2, [220, 160][k], hl=(255, 255, 255))
    d = ImageDraw.Draw(b); r = 34 + 6 * math.sin(i / n * 2 * math.pi)
    ring(d, FX, FY - 2, r, r * .26, HEAL, 120, True, 3); ring(ImageDraw.Draw(f), FX, FY - 2, r, r * .26, HEAL, 150, False, 3)


def win(i, n, b, f):
    for x, y, st, s in ((70, 40, 0, 3), (190, 56, 2, 3), (100, 10, 4, 2), (170, 16, 1, 2)):
        k = (i - st) % n
        if k < 3: icon(f, 'spark', x, y, [s - 1, s + 1, s][k] if s > 1 else s, [WHITE, GOLD, PALE][k % 3], [200, 255, 180][k], hl=PALE)
    k = i % n
    if k < 5: icon(f, 'heart', 182, 30 - k * 5, 4, PINK, [180, 255, 255, 220, 120][k])
META = {'hit': [4, 0, 'cycle'], 'fall': [8, 0, 'cycle'], 'charge': [8, 0.8, 'loop'], 'cheer': [6, 0.9, 'loop'], 'win': [6, 0.9, 'loop']}
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'art-src/hero-rework/fx'; os.makedirs(out, exist_ok=True)
    for k, fn in (('hit', hit), ('fall', fall), ('charge', charge), ('cheer', cheer), ('win', win)):
        fs = fr(META[k][0], fn)
        for side, idx in (('back', 0), ('front', 1)):
            s = Image.new('RGBA', (CW * len(fs), CH), (0, 0, 0, 0))
            for j, p in enumerate(fs): s.paste(p[idx], (j * CW, 0))
            s.save(f'{out}/fx-{k}-{side}.png', optimize=True)
    json.dump(META, open(f'{out}/fx.json', 'w')); print('ok')
