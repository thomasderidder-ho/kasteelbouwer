"""Zet echte opnames op de klappen die bak.mjs uitrekende: schade/geluid/val.mp3 loopt gelijk met de val.   python3 schade/hulp/klank.py MAP
MAP bevat: kassei.mp3 (freesound 268055, jobel0092, CC0), rollen.mp3 (190505, gfrog, CC0), schuiven.mp3 (438684, craigsmith, CC0). Vraagt ffmpeg, numpy, scipy."""
import json, pathlib, re, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt, resample_poly
SR, MAP, HIER = 44100, pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent
def lees(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', MAP / f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def band(x, f, soort): return sosfiltfilt(butter(2, f, soort, fs=SR, output='sos'), x)
def lager(x, k): return resample_poly(x, 100, int(round(100 * k)))          # k = .6: trager en lager, dus een grotere steen
def pieken(x, drempel, afstand):                                           # begin van elke losse klap in een opname
    e = np.sqrt(np.convolve(x ** 2, np.ones(441) / 441, 'same')); uit, i = [], 0
    while i < len(e):
        if e[i] > drempel * e.max(): uit.append(max(0, i - 300)); i += int(afstand * SR)
        else: i += 50
    return uit
kassei, rollen, schuif = lees('kassei.mp3'), lees('rollen.mp3'), lees('schuiven.mp3'); rng = np.random.default_rng(4)
baan = (HIER / 'js' / 'baan.js').read_text(); KLAP = json.loads(re.search(r'KLAP = (\[.*?\]\]);', baan)[1]); DUUR = 13.5; uit = np.zeros((int(DUUR * SR), 2))
def leg(x, t, luid, links=0.):                                               # links: -1 tot 1
    a = int(t * SR); x = x[:max(0, len(uit) - a)]
    if a < 0 or not len(x): return
    uit[a:a + len(x), 0] += x * luid * np.sqrt((1 - links) / 2); uit[a:a + len(x), 1] += x * luid * np.sqrt((1 + links) / 2)
def slag(bron, p, duur, k): x = lager(bron[p:p + int(duur * SR)], k); n = int(.25 * len(x)); x[-n:] *= np.linspace(1, 0, n) ** 2; return x / (abs(x).max() + 1e-9)
K, S = pieken(kassei, .25, .7), pieken(rollen, .3, .35)
# grote stenen: de kassei, lager afgespeeld naarmate de klap zwaarder is, dof omdat ze in natte aarde vallen; kleine: losse steentjes uit de helling
laatst = -1
for t, kracht, x in sorted(KLAP):
    g = min(1, kracht / 90); links = float(np.clip(x / 3, -.6, .6))
    if kracht > 12:
        if t - laatst < .03: continue
        laatst = t; q = slag(kassei, K[rng.integers(len(K))], .75, .78 - .3 * g + rng.uniform(-.06, .06)); leg(band(q, 2600 - 1100 * g, 'low'), t, .16 + .6 * g, links)
    if kracht > 2 and rng.random() < .75: leg(slag(rollen, S[rng.integers(len(S))], .3, rng.uniform(.7, 1.05)), t, .05 + .16 * min(1, kracht / 30), links)
# het rollen vooraf en erna, en de aarde die meeschuift
def laag(x, t, op, af, luid, links=0): x = x.copy(); n, m = int(op * SR), int(af * SR); x[:n] *= np.linspace(0, 1, n) ** 1.5; x[-m:] *= np.linspace(1, 0, m) ** 2; leg(x, t, luid / (np.sqrt(np.mean(x ** 2)) + 1e-9), links)
laag(rollen[int(11 * SR):int(15 * SR)], .6, .5, 1, .02)
laag(lager(band(schuif[int(6 * SR):int(12.5 * SR)], 90, 'high'), .7), 3.9, 1.2, 4.5, .085)
laag(lager(band(schuif[int(20.5 * SR):int(25.5 * SR)], 1600, 'low'), .55), 4.1, 1.5, 4.5, .07)
laag(rollen[int(5 * SR):int(9 * SR)], 8.6, .8, 2.4, .014)
top = np.percentile(abs(uit), 99.95); uit = np.tanh(uit / top * .8) * .92; (HIER / 'geluid').mkdir(exist_ok=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-19:TP=-2:LRA=20', '-ar', str(SR), '-map_metadata', '-1', '-b:a', '128k', HIER / 'geluid' / 'val.mp3'], input=uit.astype(np.float32).tobytes(), check=True)
