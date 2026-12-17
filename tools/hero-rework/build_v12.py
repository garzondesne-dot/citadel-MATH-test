#!/usr/bin/env python3
"""🧙 v12 시트 짓기 (8열 × 13줄 · 칸 256 × 144) — 점검실 채택 결과 → public/art/heroes/hero-<key>-v12.webp

  python3 -I tools/hero-rework/build_v12.py <key> <번호> <채택.json>
  채택.json = {"idle": "v7" | "<후보 id>", ...}  · v7 = 옛 시트(4열 × 12줄) 그 줄 그대로 · idle v7 = 숨쉬기 8칸 띠
  후보 id (예: hit_v1) → art-src/hero-rework/<번호>/out/<번호>_<후보 id>-cells.png
"""
import json, os, sys
from PIL import Image

CW, CH = 256, 144
ROWS = ['idle', 'walk', 'attack', 'hit', 'win', 'fall', 'cheer', 'portal', 'sit', 'rise', 'think', 'pant', 'charge']
V7_ROW = {'idle': 0, 'walk': 1, 'attack': 2, 'hit': 3, 'win': 4, 'fall': 5, 'cheer': 6, 'portal': 7, 'sit': 8, 'think': 10, 'pant': 11}
V7_N = {'idle': 4, 'walk': 4, 'attack': 4, 'hit': 1, 'win': 2, 'fall': 2, 'cheer': 2, 'portal': 4, 'sit': 2, 'think': 2, 'pant': 2}

key, no, pick = sys.argv[1], sys.argv[2], json.load(open(sys.argv[3]))
H = 'public/art/heroes'
# 📜 2026-12-17 점검: 11명은 지금 게임 시트가 v7 이 아님(v11 · v8) → 지금 게임 시트 · 숨쉬기 띠를 그대로 씀 (4열 × 12줄 같은 배치)
_D = json.load(open('src/model/hero-data.json')); _M = json.load(open('src/ui/idle8-hd-map.json'))
_S = next((h['sprite'] for h in _D['heroes'] if str(h['id']).zfill(2) == no), f'hero-{key}-v7.webp')
if _S.endswith('-v12.webp'): _S = f'hero-{key}-v7.webp'
v7 = Image.open(f'{H}/{_S}').convert('RGBA'); IDLE8 = _M.get(_S, f'hero-{key}-idle8-v7.webp')
sheet = Image.new('RGBA', (CW * 8, CH * 13), (0, 0, 0, 0)); rep = {}
for r, m in enumerate(ROWS):
    src = pick.get(m)
    if src is None: rep[m] = '비어 있음'; continue
    if src == 'v7':
        if m == 'idle':
            strip = Image.open(f'{H}/{IDLE8}').convert('RGBA'); n = strip.width // CW
            sheet.paste(strip, (0, r * CH)); rep[m] = f'v7 숨쉬기 띠 {n}칸'; continue
        n = V7_N[m]
        for i in range(n): sheet.paste(v7.crop((i * CW, V7_ROW[m] * CH, (i + 1) * CW, (V7_ROW[m] + 1) * CH)), (i * CW, r * CH))
        rep[m] = f'v7 {n}칸'
    else:
        strip = Image.open(f'art-src/hero-rework/{no}/out/{no}_{src}-cells.png').convert('RGBA'); n = strip.width // CW
        sheet.paste(strip.crop((0, 0, min(n, 8) * CW, CH)), (0, r * CH)); rep[m] = f'{src} {n}칸'
out = f'{H}/hero-{key}-v12.webp'
sheet.save(out, 'WEBP', lossless=True, quality=100, method=6)
sheet.save(f'art-src/hero-rework/{no}/out/hero-{key}-v12.png', optimize=True)
json.dump(rep, open(f'art-src/hero-rework/{no}/out/hero-{key}-v12.json', 'w'), ensure_ascii=False, indent=1)
print(out, sheet.size, json.dumps(rep, ensure_ascii=False))
