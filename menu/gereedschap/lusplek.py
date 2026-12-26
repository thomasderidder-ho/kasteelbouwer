#!/usr/bin/env python3
"""lusplek.py LIG|STA : zoekt twee ogenblikken waarop iedereen bijna gelijk zit, om de lus zonder naad te sluiten. Het vuur telt niet mee."""
import sys
import cv2
import numpy as np
from beelden import MENSEN, RAAM, VUUR, aantal, raam

naam = sys.argv[1]
x, y = RAAM[naam][:2]
m0, m1, m2, m3 = (v - o for v, o in zip(MENSEN[naam], (x, y, x, y)))
v0, v1, v2, v3 = (v - o for v, o in zip(VUUR[naam], (x, y, x, y)))
B = []
for i in range(aantal(naam)):
    g = cv2.cvtColor(raam(naam, i), cv2.COLOR_BGR2GRAY)
    g[v1:v3, v0:v2] = 0
    g = g[m1:m3, m0:m2]
    B.append(cv2.resize(g, (g.shape[1] // 6, g.shape[0] // 6), interpolation=cv2.INTER_AREA).astype(np.float32).ravel())
B = np.array(B)
N, O = len(B), 24
s = (B ** 2).sum(1)
D = (s[:, None] + s[None] - 2 * B @ B.T) / B.shape[1]
P = sorted((float(max(D[i, j], D[i + 12, j + 12], D[i + O - 1, j + O - 1])), i, j) for i in range(N - O) for j in range(i + 200, N - O))
print(naam, N, 'ter vergelijking, een halve seconde later:', round(float(D[10, 22]), 1))
for L in (200, 264, 312, 336, 352):
    q = [p for p in P if p[2] - p[1] >= L][:1]
    if q:
        print(f'minstens {L / 24:.0f} s: verschil {q[0][0]:.1f}, van {q[0][1]} tot {q[0][2]} ({(q[0][2] - q[0][1]) / 24:.1f} s)')
