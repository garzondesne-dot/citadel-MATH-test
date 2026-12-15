#!/usr/bin/env python3
"""🎨 새 그림 색 → 지금 게임 그림 색 맞추기 (📜 2026-12-15 선생님 「색상 다르면 알아서 맞춰 주고 크게 틀어진 건 표시」)
  기준 = 옛 숨쉬기 띠(hero-<key>-idle8-v7.webp) 불투명 칸 · 비교 = 새 대기 띠(<NN>_idle_v*-cells.png)
  Lab 평균 · 퍼짐을 맞추는 변환 하나를 구해 그 용사의 새 칸 띠 · 표정 전부에 같이 씀 (배율 0.85 ~ 1.15 로 묶음)
  색 차이 ΔE(평균) = 보정 전 · 뒤를 기록 · 평균 ΔE ≥ 2 또는 퍼짐 차 ≥ 5% = 보정 · 평균 ΔE ≥ 8 또는 퍼짐 차가 묶음(15%)을 넘음 = 「크게 다름」 표시 (보정으로 다 못 맞춤 · 그림 자체가 다를 수 있음)
  python3 -I tools/hero-rework/colormatch.py <ref idle8.webp> <NN> [--dry]
"""
import glob, json, re, sys
import numpy as np
from PIL import Image
def srgb2lab(rgb):
    c = rgb / 255.0; c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]]); xyz = c @ M.T / np.array([0.9505, 1.0, 1.089])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def lab2srgb(lab):
    fy = (lab[..., 0] + 16) / 116; fx = fy + lab[..., 1] / 500; fz = fy - lab[..., 2] / 200; f = np.stack([fx, fy, fz], -1)
    xyz = np.where(f ** 3 > 0.008856, f ** 3, (f - 16 / 116) / 7.787) * np.array([0.9505, 1.0, 1.089])
    Mi = np.linalg.inv(np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])); c = xyz @ Mi.T
    c = np.where(c > 0.0031308, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - 0.055, 12.92 * c)
    return np.clip(np.round(c * 255), 0, 255).astype(np.uint8)
def opaque_lab(path):
    a = np.asarray(Image.open(path).convert('RGBA')); m = a[..., 3] > 200; return srgb2lab(a[..., :3][m].astype(float))
def stats(lab): return lab.mean(0), lab.std(0) + 1e-6
def de(m1, m2): return float(np.sqrt(((m1 - m2) ** 2).sum()))
def apply(path, mu_s, sd_s, mu_r, k):
    im = Image.open(path).convert('RGBA'); a = np.asarray(im).copy(); m = a[..., 3] > 0
    lab = srgb2lab(a[..., :3][m].astype(float)); lab = (lab - mu_s) * k + mu_r; a[..., :3][m] = lab2srgb(lab)
    Image.fromarray(a).save(path, optimize=True)
if __name__ == '__main__':
    ref, no, dry = sys.argv[1], sys.argv[2], '--dry' in sys.argv
    out = f'art-src/hero-rework/{no}/out'; idle = sorted(glob.glob(f'{out}/{no}_idle_v*-cells.png')) or sorted(glob.glob(f'{out}/{no}_think_v*-cells.png'))  # 10장 판 = 대기 없음 → 서 있는 생각 띠로 비교
    if not idle: print(json.dumps({'no': no, 'skip': '대기 띠 없음'})); sys.exit()
    mu_r, sd_r = stats(opaque_lab(ref)); mu_s, sd_s = stats(opaque_lab(idle[0])); before = de(mu_s, mu_r)
    raw = sd_r / sd_s; k = np.clip(raw, 0.85, 1.15); after_mu = (mu_s - mu_s) * k + mu_r
    targets = sorted(glob.glob(f'{out}/{no}_*-cells.png')) + sorted(glob.glob(f'{out}/{no}_face_*-faces.png'))
    rep = {'no': no, 'dE_before': round(before, 1), 'k': [round(float(x), 3) for x in k], 'files': len(targets)}
    spread = float(np.abs(k - 1).max()); rep['spread'] = round(spread, 3)
    if not dry and (before >= 2 or spread >= 0.05):
        for t in targets: apply(t, mu_s, sd_s, mu_r, k)
        rep['dE_after'] = round(de(stats(opaque_lab(idle[0]))[0], mu_r), 1)
    else: rep['dE_after'] = round(before, 1); rep['note'] = 'dry' if dry else '고칠 만큼 다르지 않음'
    rep['fixed'] = rep['dE_after'] != rep['dE_before']; rep['flag'] = '크게 다름' if before >= 8 or float(np.abs(raw - 1).max()) > 0.15 else ''
    json.dump(rep, open(f'{out}/{no}-color.json', 'w'), ensure_ascii=False); print(json.dumps(rep, ensure_ascii=False))
