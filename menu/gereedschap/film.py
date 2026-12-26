#!/usr/bin/env python3
"""film.py LIG liggend [crf] | STA staand [crf]     (vraagt numpy, opencv-python-headless en ffmpeg)
Maakt van de opgenomen beelden (neem.mjs) een lus zonder zichtbare naad. LUS zegt van welk tot welk beeld: twee ogenblikken waarop iedereen bijna gelijk zit
(gezocht met lusplek.py). Eén seconde lang schuift het einde in het begin: niet door te vervagen (dan zie je iedereen dubbel), maar door elk beeldpunt mee te bewegen."""
import os, subprocess, sys
import cv2
import numpy as np
from beelden import beeld, tussen

HZ, OVER = 24, 24
LUS = {'STA': (5, 371), 'LIG': (12, 372)}  # lengte = veelvoud van 6, zie HEEN
MAAT = {'LIG': (1920, 1080), 'STA': (900, 1950)}  # groter opgenomen en dan verkleind: dat geeft gladde bladranden
naam, uit = sys.argv[1], sys.argv[2]
crf = sys.argv[3] if len(sys.argv) > 3 else '26'
van, tot = LUS[naam]
lees = lambda i: cv2.resize(beeld(naam, i), MAAT[naam], interpolation=cv2.INTER_AREA)

# De geiten stappen af en toe verder en staan dus nooit meer op dezelfde plek. In hun vakken loopt het beeld daarom heen en weer over de eerste beelden, waarin ze blijven staan.
GEITEN = {'STA': [(30, 1185, 262, 1325), (130, 1100, 850, 1262)], 'LIG': [(640, 630, 1310, 785)]}
HEEN = (tot - van) // 6


def zet_geiten(b, n):
    m = n % (2 * HEEN)
    b0 = lees(m if m <= HEEN else 2 * HEEN - m)
    for vak in GEITEN[naam]:
        x0, y0, x1, y1 = (round(v * MAAT[naam][0] / {'LIG': 2400, 'STA': 1080}[naam]) for v in vak)
        z = np.zeros((y1 - y0, x1 - x0), np.float32)
        z[9:-9, 9:-9] = 1
        z = cv2.GaussianBlur(z, (0, 0), 3.5)[..., None]
        b[y0:y1, x0:x1] = (b0[y0:y1, x0:x1] * z + b[y0:y1, x0:x1] * (1 - z) + .5).astype(np.uint8)


lus = 'lus-' + naam
os.makedirs(lus, exist_ok=True)
einde = [lees(tot + n) for n in range(OVER)]
for n in range(tot - van):
    b = lees(van + n)
    if n < OVER:
        s = (n + 1) / (OVER + 1)
        b = tussen(einde[n], b, s * s * (3 - 2 * s))
    zet_geiten(b, n)
    cv2.imwrite(f'{lus}/{n:04d}.jpg', b, [cv2.IMWRITE_JPEG_QUALITY, 95])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(HZ), '-i', f'{lus}/%04d.jpg', '-frames:v', str(tot - van), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
                '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', crf, '-aq-mode', '3', '-g', '48', '-colorspace', 'bt709', '-color_primaries', 'bt709',
                '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', uit + '.mp4'], check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', uit + '.mp4', '-frames:v', '1', '-q:v', '3', uit + '.jpg'], check=True)
