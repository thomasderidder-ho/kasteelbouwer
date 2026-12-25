"""Midden van het groene voorstelvlak op het scherm: [x, y, aantal beeldpunten]"""
import sys, json, numpy as np; from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(int); h = int(a.shape[0] * .6); a = a[:h]
r, g, b = a[..., 0], a[..., 1], a[..., 2]
m = (g > 195) & (g - r > 14) & (g - b > 32) & (r > 120); y, x = np.nonzero(m)
if len(x): k = np.abs(x - np.median(x)) < 130; x, y = x[k], y[k]
# links van het midden, want in het midden hangt vaak de draaiknop
print(json.dumps([int(np.percentile(x, 2) * .72 + np.percentile(x, 98) * .28), int(np.median(y)), len(x)] if len(x) else [0, 0, 0]))
