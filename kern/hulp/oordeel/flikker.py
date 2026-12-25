"""Telt beeldpunten die tussen bijna gelijke beelden heen en weer springen, en tekent waar."""
import sys, json, numpy as np
from PIL import Image
uit, L = sys.argv[1], sys.argv[2:]
A = np.stack([np.asarray(Image.open(f).convert('L')).astype(np.int16) for f in L])
d = np.abs(np.diff(A, axis=0)); op = (d > 40).sum(0) >= 3
h, b = op.shape; bak = 40; vak = []
for y in range(0, h - bak + 1, bak):
    for x in range(0, b - bak + 1, bak):
        m = op[y:y+bak, x:x+bak].mean()
        if m > .12: vak.append({'x': x + bak // 2, 'y': y + bak // 2, 'deel': round(float(m), 2)})
im = np.asarray(Image.open(L[0]).convert('RGB')).copy(); im[op] = (255, 0, 80); Image.fromarray(im).save(uit, quality=85)
print(json.dumps({'deel_van_beeld_procent': round(float(op.mean() * 100), 2), 'plekken': sorted(vak, key=lambda v: -v['deel'])[:12], 'kaart': uit}))
