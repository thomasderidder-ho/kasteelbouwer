#!/usr/bin/env python3
"""film.py LIG liggend [crf] | STA staand [crf]     (vraagt numpy, opencv-python-headless en ffmpeg)
Maakt van de opgenomen beelden (neem.mjs) een lus zonder zichtbare naad. LUS zegt van welk tot welk beeld: twee ogenblikken waarop iedereen bijna gelijk zit
(gezocht met lusplek.py). Eén seconde lang schuift het einde in het begin: niet door te vervagen (dan zie je iedereen dubbel), maar door elk beeldpunt mee te bewegen."""
import os, subprocess, sys
import cv2
from beelden import beeld, tussen

HZ, OVER = 24, 24
LUS = {'STA': (12, 368), 'LIG': (17, 372)}
MAAT = {'LIG': (1920, 1080), 'STA': (900, 1950)}  # groter opgenomen en dan verkleind: dat geeft gladde bladranden
naam, uit = sys.argv[1], sys.argv[2]
crf = sys.argv[3] if len(sys.argv) > 3 else '26'
van, tot = LUS[naam]
lees = lambda i: cv2.resize(beeld(naam, i), MAAT[naam], interpolation=cv2.INTER_AREA)

lus = 'lus-' + naam
os.makedirs(lus, exist_ok=True)
einde = [lees(tot + n) for n in range(OVER)]
for n in range(tot - van):
    b = lees(van + n)
    if n < OVER:
        s = (n + 1) / (OVER + 1)
        b = tussen(einde[n], b, s * s * (3 - 2 * s))
    cv2.imwrite(f'{lus}/{n:04d}.jpg', b, [cv2.IMWRITE_JPEG_QUALITY, 95])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(HZ), '-i', f'{lus}/%04d.jpg', '-frames:v', str(tot - van), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
                '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', crf, '-aq-mode', '3', '-g', '48', '-colorspace', 'bt709', '-color_primaries', 'bt709',
                '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', uit + '.mp4'], check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', uit + '.mp4', '-frames:v', '1', '-q:v', '3', uit + '.jpg'], check=True)
