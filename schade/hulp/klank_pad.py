"""Geluid bij het pad dat wegspoelt: schade/geluid/pad.mp3 en hout.mp3.   python3 schade/hulp/klank_pad.py MAP BEEK HOUT
MAP als bij klank.py (rollen.mp3, schuiven.mp3); BEEK en HOUT = beek-d.mp3 en hout-a.mp3 uit kern/geluid/var. Elk afkalvend blok uit plek.js krijgt een schuivende en een doffe klap op zijn eigen tijd."""
import pathlib, re, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt, resample_poly
SR, MAP, HIER = 44100, pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent
def lees(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def band(x, f, soort): return sosfiltfilt(butter(2, f, soort, fs=SR, output='sos'), x)
def lager(x, k): return resample_poly(x, 100, int(round(100 * k)))
def zet(x, t, luid, links=0.):
    a = int(t * SR); x = x[:max(0, len(uit) - a)]; uit[a:a + len(x), 0] += x * luid * np.sqrt((1 - links) / 2); uit[a:a + len(x), 1] += x * luid * np.sqrt((1 + links) / 2)
def schoon(x, op, af): x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9); n, m = int(op * SR), int(af * SR); x[:n] *= np.linspace(0, 1, n) ** 1.5; x[-m:] *= np.linspace(1, 0, m) ** 2; return x
beek, rollen, schuif = lees(sys.argv[2]), lees(MAP / 'rollen.mp3'), lees(MAP / 'schuiven.mp3'); rng = np.random.default_rng(7)
NUL, VAL, DUUR = 1, 8, 27; uit = np.zeros((DUUR * SR, 2)); t = np.arange(DUUR * SR) / SR; blok = (HIER / 'js' / 'pad' / 'plek.js').read_text()
BLOK = [list(map(float, b)) for b in re.findall(r'\[(-?1), (-?[\d.]+), ([\d.]+), ([\d.]+), ([\d.]+)\]', blok)]; assert len(BLOK) == 8
# de beek zwelt aan: harder en met meer laag erin, en zakt na de bui
vloed = np.interp(t + NUL, [0, 5, 9, 14, 18, 23, 28], [.12, .4, .75, 1, .9, .4, 0]); links = band(beek[:DUUR * SR], 110, 'high'); diep = lager(band(beek[18 * SR:46 * SR], 1400, 'low'), .72)[:DUUR * SR]
for k, x in enumerate((links, np.roll(links, int(1.7 * SR)))): uit[:, k] += .06 * vloed * x / np.sqrt(np.mean(x ** 2)) + .055 * vloed ** 2.2 * diep / np.sqrt(np.mean(diep ** 2))
for kant, z, l, w, b in BLOK:
    s, p = VAL + b - NUL, .35 * kant; a = int(rng.uniform(20.5, 23.5) * SR)
    zet(schoon(lager(band(schuif[a:a + int(.9 * SR)], 1500, 'low'), .6), .15, .7), s + .1, .1 * w / .3, p)                                        # de grond laat los
    a = int(rng.uniform(6, 11) * SR); zet(schoon(lager(band(schuif[a:a + int(.5 * SR)], 520, 'low'), .5), .02, .75), s + .62, .2 * w / .3, p)      # doffe plof
    a = int(rng.uniform(3, 40) * SR); zet(schoon(band(beek[a:a + int(.9 * SR)], 500, 'high'), .04, .75), s + .66, .15 * w / .3, p)                 # het water spat op
    a = int(rng.uniform(5, 14) * SR); zet(schoon(rollen[a:a + int(1.1 * SR)], .1, .8), s + .5, .018, p)                                           # kluitjes
uit *= np.interp(t, [0, 1, DUUR - 2.5, DUUR], [0, 1, 1, 0])[:, None]; top = np.percentile(abs(uit), 99.95); uit = np.tanh(uit / top * .8) * .92
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-21:TP=-2:LRA=20', '-ar', str(SR), '-map_metadata', '-1', '-b:a', '112k', HIER / 'geluid' / 'pad.mp3'], input=uit.astype(np.float32).tobytes(), check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '1', '-t', '6', '-i', sys.argv[3], '-ac', '1', '-map_metadata', '-1', '-b:a', '96k', HIER / 'geluid' / 'hout.mp3'], check=True)
