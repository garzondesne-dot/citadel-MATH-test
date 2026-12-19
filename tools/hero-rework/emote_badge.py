#!/usr/bin/env python3
"""🙂 표정 이모지 — 표정 구분이 어려울 때 초상 위에 겹칠 만화 기호 그림을 만든다 (원본 초상은 그대로)

  python3 -I tools/hero-rework/emote_badge.py symbols                  → art-src/hero-rework/fx/emote/<번호>.png 기호 그림
  겹치기는 그림에 굽지 않음 → 화면 코드(fx/emote/portrait-emote.js)가 초상 위에 얹음 · 📜 선생님: 원본 건들지 말 것
  기호 = 24 × 24 칸 도트 · 8배 확대(192 px) · 진한 외곽선 · 00 기본값 · 13 필살기는 기호 없음
"""
import argparse, glob, os, re
from PIL import Image, ImageDraw

G, S = 24, 8
OUT = 'art-src/hero-rework/fx/emote'
OL = (30, 22, 44, 255)
C = {'yel': (255, 214, 64, 255), 'wht': (255, 255, 255, 255), 'red': (240, 70, 60, 255), 'blu': (90, 170, 255, 255),
     'gry': (200, 200, 215, 255), 'pur': (120, 90, 170, 255), 'ora': (255, 140, 40, 255), 'pnk': (255, 120, 170, 255), 'dbl': (70, 100, 190, 255)}

def canvas(): return Image.new('RGBA', (G, G), (0, 0, 0, 0))
def outline(im):
    """칸 단위 1칸 외곽선"""
    a = im.split()[-1].point(lambda v: 255 if v else 0); o = Image.new('RGBA', im.size, (0, 0, 0, 0)); px = a.load(); po = o.load()
    for y in range(G):
        for x in range(G):
            if not px[x, y] and any(0 <= x + dx < G and 0 <= y + dy < G and px[x + dx, y + dy] for dx in (-1, 0, 1) for dy in (-1, 0, 1)): po[x, y] = OL
    o.alpha_composite(im); return o
def sparkle(d, cx, cy, r, c):
    d.polygon([(cx, cy - r), (cx + 1, cy - 1), (cx + r, cy), (cx + 1, cy + 1), (cx, cy + r), (cx - 1, cy + 1), (cx - r, cy), (cx - 1, cy - 1)], fill=c)

def sym(n):
    im = canvas(); d = ImageDraw.Draw(im)
    if n == 1:                                                                                                    # 차분 = 잔잔한 물결 ~
        for x in range(3, 21): y = 11 + (1 if (x // 3) % 2 else -1); d.rectangle([x, y, x, y + 2], fill=(120, 210, 150, 255))
    elif n == 2: sparkle(d, 9, 9, 7, C['yel']); sparkle(d, 18, 17, 4, C['yel'])                                   # 활짝웃음 = 반짝
    elif n == 3: d.rectangle([10, 2, 13, 14], fill=C['red']); d.rectangle([10, 17, 13, 20], fill=C['red'])        # 놀람 = !
    elif n == 4:                                                                                                  # 갸웃 = ?
        d.rectangle([7, 3, 16, 5], fill=C['blu']); d.rectangle([15, 4, 17, 10], fill=C['blu']); d.rectangle([11, 9, 16, 11], fill=C['blu'])
        d.rectangle([11, 10, 13, 14], fill=C['blu']); d.rectangle([6, 4, 8, 7], fill=C['blu']); d.rectangle([11, 17, 13, 19], fill=C['blu'])
    elif n == 5:                                                                                                  # 골똘 = 생각 구름 …
        d.ellipse([3, 3, 21, 15], fill=C['wht']); d.ellipse([4, 16, 8, 19], fill=C['wht']); d.ellipse([1, 20, 3, 22], fill=C['wht'])
        for x in (7, 11, 15): d.rectangle([x, 9, x + 1, 10], fill=OL)
    elif n == 6:                                                                                                  # 깨달음 = 전구
        d.ellipse([7, 3, 17, 13], fill=C['yel']); d.rectangle([9, 13, 15, 15], fill=C['yel']); d.rectangle([9, 16, 15, 18], fill=C['gry'])
        for a, b in (((3, 6), (5, 7)), ((19, 7), (21, 6)), ((12, 0), (12, 1)), ((4, 12), (5, 12)), ((19, 12), (20, 12))): d.line([a, b], fill=C['yel'])
    elif n == 7: d.polygon([(12, 2), (17, 11), (17, 15), (14, 19), (10, 19), (7, 15), (7, 11)], fill=C['blu']); d.rectangle([9, 12, 10, 14], fill=C['wht'])  # 당황 = 땀방울
    elif n == 8:                                                                                                  # 시무룩 = 먹구름 · 비
        d.ellipse([2, 3, 12, 11], fill=C['pur']); d.ellipse([8, 1, 20, 11], fill=C['pur']); d.rectangle([4, 7, 19, 11], fill=C['pur'])
        for x in (6, 11, 16): d.line([(x, 14), (x - 1, 17)], fill=C['blu']); d.line([(x + 1, 19), (x, 21)], fill=C['blu'])
    elif n == 9: sparkle(d, 12, 11, 9, C['yel']); sparkle(d, 12, 11, 4, C['wht'])                                 # 의기양양 = 큰 별빛
    elif n == 10:                                                                                                 # 질색 = 세로 그늘줄
        for x in (6, 11, 16): d.rectangle([x, 3, x + 1, 19], fill=C['dbl'])
    elif n == 11:                                                                                                 # 결의 = 불꽃
        d.polygon([(12, 1), (17, 8), (19, 14), (17, 19), (12, 21), (7, 19), (5, 14), (8, 9), (10, 12)], fill=C['red'])
        d.polygon([(12, 9), (15, 14), (14, 18), (12, 19), (10, 18), (9, 15)], fill=C['ora']); d.polygon([(12, 14), (13, 17), (11, 17)], fill=C['yel'])
    elif n == 12:                                                                                                 # 붉힘 = 하트
        d.ellipse([3, 4, 12, 13], fill=C['pnk']); d.ellipse([11, 4, 20, 13], fill=C['pnk']); d.polygon([(4, 10), (19, 10), (12, 19)], fill=C['pnk'])
        d.rectangle([6, 6, 7, 7], fill=C['wht'])
    else: return None
    return outline(im).resize((G * S, G * S), Image.NEAREST)

ap = argparse.ArgumentParser(); ap.add_argument('cmd', choices=['symbols']); a = ap.parse_args()
os.makedirs(OUT, exist_ok=True)
for n in range(1, 13): sym(n).save(f'{OUT}/{n:02d}.png'); print('✔', f'{OUT}/{n:02d}.png')
