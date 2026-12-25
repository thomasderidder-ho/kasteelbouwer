"""Geluid bij de aardverschuiving: schade/geluid/helling.mp3.   python3 schade/hulp/klank_helling.py MAP REGEN [seconden naam]   (hoe lang het schuiven duurt, en hoe het bestand heet)
MAP als bij klank.py (rollen.mp3, schuiven.mp3); REGEN = een rustige regenopname uit kern/geluid/var. Eerst regen en enkele wortels die knappen, dan de laag die schuift: hoe sneller ze gaat, hoe voller het geluid."""
import pathlib, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt, resample_poly
SR, MAP, HIER = 44100, pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent
def lees(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def band(x, f, soort): return sosfiltfilt(butter(2, f, soort, fs=SR, output='sos'), x)
def lager(x, k): return resample_poly(x, 100, int(round(100 * k)))
def gelijk(x): return x / (np.sqrt(np.mean(x ** 2)) + 1e-9)
def zet(x, t, luid, links=0.):
    a = int(t * SR); x = x[:max(0, len(uit) - a)]; uit[a:a + len(x), 0] += x * luid * np.sqrt((1 - links) / 2); uit[a:a + len(x), 1] += x * luid * np.sqrt((1 + links) / 2)
def schoon(x, op, af): x = gelijk(x); n, m = int(op * SR), int(af * SR); x[:n] *= np.linspace(0, 1, n) ** 1.5; x[-m:] *= np.linspace(1, 0, m) ** 2; return x
def lus(x, n): return np.tile(x, int(np.ceil(n / len(x))))[:n]
rollen, schuif, regen = lees(MAP / 'rollen.mp3'), lees(MAP / 'schuiven.mp3'), lees(sys.argv[2]); rng = np.random.default_rng(11)
SCHUIF = float(sys.argv[3]) if len(sys.argv) > 3 else 6.4; NAAM = sys.argv[4] if len(sys.argv) > 4 else 'helling'; REK = SCHUIF / 6.4
NUL, VAL, DUUR = 1, 10, round(15.6 + SCHUIF); N = DUUR * SR; uit = np.zeros((N, 2)); t = np.arange(N) / SR + NUL
# regen die ophoudt
nat = np.interp(t, [0, 3, 9, 12], [1, 1, .45, 0]); r = gelijk(lus(regen[SR:], N + SR))
for k in (0, 1): uit[:, k] += .03 * nat * r[k * SR // 2:k * SR // 2 + N]
# snelheid van de laag, dezelfde kromme als uit() in verloop.js
u = np.clip((t - VAL) / SCHUIF, 0, 1); v = np.where((u <= 0) | (u >= 1), 0, np.where(u < .42, u / .42, (1 - u) / .58)); v = np.convolve(v, np.hanning(SR // 3) / np.hanning(SR // 3).sum(), 'same')
diep = gelijk(lus(lager(band(schuif[4 * SR:24 * SR], 420, 'low'), .5), N)); mid = gelijk(lus(lager(band(schuif[8 * SR:26 * SR], [180, 1500], 'band'), .72), N)); gruis = gelijk(lus(rollen[3 * SR:], N))
for k in (0, 1):
    s = int(k * .9 * SR); uit[:, k] += .15 * v ** 1.2 * np.roll(diep, s) + .075 * v ** 1.5 * np.roll(mid, s) + .02 * (v ** 1.2 + .25 * np.interp(t, [VAL + 5 * REK, VAL + 6.4 * REK, VAL + 6.4 * REK + 4], [0, 1, 0])) * np.roll(gruis, s)
# wortels en zoden die losscheuren: eerst enkele, dan veel
for tt in list(rng.uniform(4, 9.6, 5)) + list(VAL + 5 * REK * rng.beta(1.3, 2, int(22 * min(1.6, REK)))):
    a = int(rng.uniform(4, 24) * SR); zet(schoon(lager(band(schuif[a:a + int(.3 * SR)], [250, 2600], 'band'), rng.uniform(.6, .9)), .004, .28), tt - NUL, rng.uniform(.03, .08) * (.6 if tt < VAL else 1.3), rng.uniform(-.6, .6))
# zware klompen die neerkomen, de grootste als de voet stilvalt
for tt, l in [(11.6, .16), (12.5, .2), (13.2, .24), (14.1, .22), (15.0, .16), (15.9, .1)]:
    tt = VAL + (tt - VAL) * REK
    a = int(rng.uniform(6, 20) * SR); zet(schoon(lager(band(schuif[a:a + int(.55 * SR)], 380, 'low'), .45), .02, .8), tt - NUL, l, rng.uniform(-.5, .5))
uit *= np.interp(t - NUL, [0, .6, DUUR - 2.5, DUUR], [0, 1, 1, 0])[:, None]; top = np.percentile(abs(uit), 99.95); uit = np.tanh(uit / top * .8) * .92
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-21:TP=-2:LRA=20', '-ar', str(SR), '-map_metadata', '-1', '-b:a', '112k', HIER / 'geluid' / f'{NAAM}.mp3'], input=uit.astype(np.float32).tobytes(), check=True)
