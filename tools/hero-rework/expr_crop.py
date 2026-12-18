#!/usr/bin/env python3
"""🙂 표정 초상 다듬기 — Flow 결과의 오른쪽 아래 AI 표식(✦)이 빠지게 잘라 교과서용으로 맞춘다

  python3 -I tools/hero-rework/expr_crop.py <폴더 또는 png …> --out <폴더>
  0~12번 1024 × 1024 → 위 820 줄 · 가로 가운데 820 (표식 = x 834~884 · y 824~884 → 빠짐)
  13번 1344 × 756   → 2:1 · 1180 × 590 · 왼쪽부터 · 세로 140 ~ 730 (눈이 아래쪽에 옴) (표식 = x 1194~1244 → 빠짐)
  다른 크기면 건너뛰고 알림
"""
import argparse, glob, os
from PIL import Image

ap = argparse.ArgumentParser(); ap.add_argument('src', nargs='+'); ap.add_argument('--out', required=True); a = ap.parse_args()
os.makedirs(a.out, exist_ok=True)
files = [f for s in a.src for f in (sorted(glob.glob(os.path.join(s, '*.png'))) if os.path.isdir(s) else [s])]
for f in files:
    im = Image.open(f).convert('RGB'); w, h = im.size
    if (w, h) == (1024, 1024): box = (102, 0, 922, 820)
    elif (w, h) == (1344, 756): box = (0, 140, 1180, 730)
    else: print('건너뜀 (크기 다름)', os.path.basename(f), w, h); continue
    im.crop(box).save(os.path.join(a.out, os.path.basename(f)))
    print('✔', os.path.basename(f), w, h, '→', box[2] - box[0], box[3] - box[1])
