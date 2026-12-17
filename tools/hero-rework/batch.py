#!/usr/bin/env python3
"""🧙 용사 한 명 일괄 뒤처리 — art-src/hero-rework/<NN>/src/<NN>_<항목>_v<판>.png → out/ 칸 · 등신 자 · 점검실 후보

  python3 -I tools/hero-rework/batch.py <NN> [--page <점검실 폴더>]
  배율 = 대기(idle) 띠 서기 칸 키 → 118 · 같은 캔버스 띠는 모두 그 배율 (없으면 띠마다)
"""
import argparse, glob, json, os, re, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
N = {'idle': 8, 'walk': 6, 'attack': 4, 'hit': 2, 'win': 2, 'fall': 2, 'cheer': 4, 'portal': 4, 'sit': 2, 'rise': 3, 'think': 2, 'pant': 8, 'charge': 3}
SEC = {'idle': (1.3, 0), 'walk': (0.9, 0), 'attack': (0.48, 0), 'hit': (0.5, 0), 'win': (0.7, 0), 'fall': (0.6, 1), 'cheer': (0.8, 0), 'portal': (0.9, 1), 'sit': (1.6, 0), 'rise': (0.9, 1), 'think': (1.4, 0), 'pant': (0.8, 0), 'charge': (0.6, 0)}
ap = argparse.ArgumentParser(); ap.add_argument('no'); ap.add_argument('--page'); ap.add_argument('--scale', type=float, help='대기 띠 없을 때 기본 배율 0.4104 대신 (등신 자가 ✖일 때)'); a = ap.parse_args()
no = a.no; base = f'art-src/hero-rework/{no}'; src, out = f'{base}/src', f'{base}/out'; os.makedirs(out, exist_ok=True)
def run(*c): r = subprocess.run([sys.executable, '-I', *c], capture_output=True, text=True); return r.stdout.strip().splitlines()[-1] if r.stdout.strip() else r.stderr.strip()[-300:]
files = sorted(glob.glob(f'{src}/{no}_*_v*.png')); res = {}
scale = None; BASE_W = 2816
idle = [f for f in files if re.search(rf'/{no}_idle_v\d+\.png$', f)]
if idle:
    r = json.loads(run(f'{HERE}/post.py', 'strip', idle[0], '--cells', '8', '--out', out + '/')); scale = r['scale']; from PIL import Image as _I; BASE_W = _I.open(idle[0]).width
else: scale = a.scale or 0.4104  # 📜 10장 판(대기 없음) · 8:1 캔버스(2816 × 352)에서 02~10 대기 배율 0.4097 ~ 0.4111 의 가운데
heroes = page = None
if a.page:
    page = a.page; heroes = json.load(open(f'{page}/data/heroes.json')); H = next(h for h in heroes if h['id'] == int(no)); sheet = f"{page}/{H['sheet']}"
for f in files:
    m = re.search(rf'/{no}_([a-z]+)_(v\d+\w*)\.png$', f); item, ver = m.group(1), m.group(2)
    if item == 'face':
        run(f'{HERE}/post.py', 'face', f, '--out', out + '/'); res['face'] = ver
        if heroes is not None: shutil.copy(f'{out}/{no}_face_{ver}-faces.png', f'{page}/art/'); H['face'] = f'art/{no}_face_{ver}-faces.png'
        continue
    if item not in N: res[item] = '모르는 항목'; continue
    from PIL import Image as _I
    sc = scale * BASE_W / _I.open(f).width if scale else 0  # 캔버스 폭이 다르면(2000 × 250 등) 그만큼 배율 맞춤
    args = [f'{HERE}/post.py', 'strip', f, '--cells', str(N[item]), '--out', out + '/'] + (['--scale', str(round(sc, 4))] if sc else [])
    try: r = json.loads(run(*args))
    except Exception as e: res[item] = f'자르기 실패 {e}'; continue
    cells = f'{out}/{no}_{item}_{ver}-cells.png'; ru = ''
    if heroes is not None:
        line = run(f'{HERE}/ruler.py', sheet, cells); ru = line.split('.png ', 1)[-1] if '.png ' in line else line
        shutil.copy(cells, f'{page}/art/')
        H.setdefault('cands', {})[f'{item}_{ver}'] = [item, f'art/{os.path.basename(cells)}', N[item], SEC[item][0], bool(SEC[item][1]), ver, f"{r['got']}칸", ru]
    res[item] = f"{r['got']}칸 · {ru}"
if heroes is not None:
    # 🎨 색 맞추기 (옛 숨쉬기 띠 기준) → 고친 칸을 점검실에 다시 복사 · 크게 다르면 표시
    ref = f"{page}/{H['idle8']}" if H.get('idle8') else None
    if ref and os.path.exists(ref):
        try: col = json.loads(run(f'{HERE}/colormatch.py', ref, no)); H['color'] = col; res['color'] = col
        except Exception as e: res['color'] = f'색 맞추기 실패 {e}'
        for f2 in glob.glob(f'{out}/{no}_*-cells.png') + glob.glob(f'{out}/{no}_face_*-faces.png'): shutil.copy(f2, f'{page}/art/')
    json.dump(heroes, open(f'{page}/data/heroes.json', 'w'), ensure_ascii=False)
print(json.dumps({'no': no, 'scale': scale, 'items': res}, ensure_ascii=False, indent=1))
