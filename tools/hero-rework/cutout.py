#!/usr/bin/env python3
"""🧙 조각 움직이기 (📜 2026-12-12 선생님 1-A 「기준 한 장」) — 서기 칸 한 장을 조각내 돌리고 옮겨서 동작 칸을 만듦
  다시 그리지 않으므로 등신 · 색 · 장갑 · 칼이 서기 칸과 100% 같음 · 크레딧 0
  rig(용사마다 한 번 잼) = 뒤쪽 팔 상자 · 어깨 축 · 빈자리 색
  python3 -I tools/hero-rework/cutout.py <시트.webp> <rig.json> <동작> <out.png>
"""
import json, sys
import numpy as np
from PIL import Image

CW, CH, FOOT = 256, 144, 135


def stand(sheet):
    return np.asarray(Image.open(sheet).convert('RGBA'))[0:CH, 0:CW].copy()


def split_arm(base, rig):
    x0, y0, x1, y1 = rig['arm']
    arm = np.zeros_like(base); body = base.copy()
    arm[y0:y1, x0:x1] = base[y0:y1, x0:x1]
    hole = base[y0:y1, x0:x1, 3] > 0
    # 빈자리 = 상자 밖 가장 가까운 몸 칸 색으로 메움(가로 먼저 · 왼쪽 망토 / 오른쪽 옷)
    for y in range(y0, y1):
        for x in range(x0, x1):
            if not hole[y - y0, x - x0]: continue
            L = next((base[y, xx] for xx in range(x0 - 1, max(0, x0 - 12), -1) if base[y, xx, 3]), None)
            R = next((base[y, xx] for xx in range(x1, min(CW, x1 + 12)) if base[y, xx, 3]), None)
            c = L if (R is None or (L is not None and x - x0 < x1 - x)) else R
            body[y, x] = c if c is not None else (0, 0, 0, 0)
    return Image.fromarray(body), Image.fromarray(arm)


def rot_arm(arm, deg, pivot):
    return arm.rotate(deg, resample=Image.NEAREST, center=tuple(pivot))


def shear(img, dx_top, base_y=FOOT):
    """발(base_y)은 그대로 · 위로 갈수록 dx_top 만큼 옆으로 (기울기 · 도트 줄이 깨지지 않음)"""
    a = np.asarray(img); out = np.zeros_like(a)
    ys = np.nonzero(a[..., 3].any(1))[0]; top = ys.min()
    for y in range(CH):
        off = round(dx_top * (base_y - y) / max(1, base_y - top)) if y <= base_y else 0
        out[y] = np.roll(a[y], off, axis=0)
    return Image.fromarray(out)


def squash(img, sy, sx=None, base_y=FOOT):
    sx = sx or 1 / sy ** 0.5
    w, h = round(CW * sx), round(CH * sy)
    s = img.resize((w, h), Image.NEAREST)
    out = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    out.alpha_composite(s, (round(CW / 2 - CW * sx / 2), round(base_y + 1 - (base_y + 1) * sy)))
    return out


def hop(img, dy):
    out = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); out.alpha_composite(img, (0, -dy)); return out


def compose(body, arm):
    o = body.copy(); o.alpha_composite(arm); return o


def make(sheet, rig, motion):
    base = stand(sheet); B = Image.fromarray(base)
    if motion == 'cheer':
        body, arm = split_arm(base, rig); p = rig['shoulder']; d = rig.get('cheer_dir', -1)
        f = [B, compose(body, rot_arm(arm, d * 120, p)), hop(compose(body, rot_arm(arm, d * 160, p)), 2), compose(body, rot_arm(arm, d * 135, p))]
    elif motion == 'hit':
        f = [hop(shear(B, -14), 1), shear(B, -7), squash(B, 0.92), B]
    else:
        raise SystemExit('동작: cheer | hit')
    sheet_out = Image.new('RGBA', (CW * len(f), CH), (0, 0, 0, 0))
    for i, c in enumerate(f): sheet_out.paste(c, (i * CW, 0))
    return sheet_out


if __name__ == '__main__':
    sheet, rigp, motion, out = sys.argv[1:5]
    rig = json.load(open(rigp))
    make(sheet, rig, motion).save(out, optimize=True)
