#!/usr/bin/env python3
"""film.py LIG liggend [crf] | STA staand [crf]     (vraagt numpy, Pillow, opencv-python-headless en ffmpeg)
Maakt van de losse beelden (neem.mjs) een lus zonder zichtbare naad. LUS zegt van welk tot welk beeld: twee ogenblikken waarop iedereen bijna gelijk zit
(gezocht met lusplek.py). Eén seconde lang schuift het einde in het begin: niet door te vervagen (dan zie je iedereen dubbel), maar door elk beeldpunt mee te bewegen."""
import os, subprocess, sys
import cv2
import numpy as np

HZ, OVER = 24, 24
LUS = {'STA': (12, 368), 'LIG': (17, 372)}
naam, uit = sys.argv[1], sys.argv[2]
crf = sys.argv[3] if len(sys.argv) > 3 else '30'
van, tot = LUS[naam]
lees = lambda i: cv2.imread(f'f-{naam}/{i:04d}.jpg')
stroom = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)


def verschuif(beeld, richting, deel):
    h, w = beeld.shape[:2]
    x, y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    return cv2.remap(beeld, x + richting[..., 0] * deel, y + richting[..., 1] * deel, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def tussen(einde, begin, t):
    a, b = (cv2.cvtColor(v, cv2.COLOR_BGR2GRAY) for v in (einde, begin))
    heen, terug = stroom.calc(a, b, None), stroom.calc(b, a, None)
    return cv2.addWeighted(verschuif(einde, heen, -t), 1 - t, verschuif(begin, terug, -(1 - t)), t, 0)


lus = 'lus-' + naam
os.makedirs(lus, exist_ok=True)
for n in range(tot - van):
    beeld = lees(van + n)
    if n < OVER:
        s = (n + 1) / (OVER + 1)
        beeld = tussen(lees(tot + n), beeld, s * s * (3 - 2 * s))
    cv2.imwrite(f'{lus}/{n:04d}.jpg', beeld, [cv2.IMWRITE_JPEG_QUALITY, 95])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(HZ), '-i', f'{lus}/%04d.jpg', '-frames:v', str(tot - van), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
                '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', crf, '-aq-mode', '3', '-g', '48', '-colorspace', 'bt709', '-color_primaries', 'bt709',
                '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', uit + '.mp4'], check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', uit + '.mp4', '-frames:v', '1', '-q:v', '4', uit + '.jpg'], check=True)
