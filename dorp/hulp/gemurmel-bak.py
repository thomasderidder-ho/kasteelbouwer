"""Maakt kern/geluid/var/gemurmel-d.mp3 en kinderen-d.mp3: het geroezemoes van een dorp, gemengd uit de eigen stemmen (kern/geluid/stemmen).
Gebruik: python3 dorp/hulp/gemurmel-bak.py MAP_MET_STEMPAKKEN. Vraagt ffmpeg, numpy, scipy.
Zo'n vier gesprekken door elkaar, elk met pauzes, zoals mensen op een plein: je hoort dat er gesproken wordt, niet wat. Het einde loopt over in het begin, dus de lus heeft geen naad."""
import json, pathlib, re, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt
PAK, HIER, SR = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parents[1], 44100
js = (HIER.parent / 'kern/js/stemlijst.js').read_text(); js = js[js.index('{', js.index('export const PAK')):js.rindex('}') + 1]
LIJST = json.loads(re.sub(r',(\s*[}\]])', r'\1', re.sub(r"'([^']*)':", r'"\1":', re.sub(r'//.*', '', js))))
r = np.random.default_rng(7)
def lees(p, van, n):
    d = subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], input=(PAK / f'{p}.mp3').read_bytes()[van:van + n], capture_output=True).stdout
    return np.frombuffer(d, np.float32).astype(float)
def zeef(x, f, soort, n=2): return sosfilt(butter(n, f, soort, fs=SR, output='sos'), x, axis=0)
def maak(naam, soorten, wie, duur, groepen, rust, hoog, peil=-24):
    A = {}
    for p, L in LIJST.items():
        for q in L:
            if q[1] in soorten and wie(q[0]): A.setdefault(q[0], []).append((p, q[2], q[3]))
    uit = np.zeros((duur * SR, 2)); mensen = list(A); r.shuffle(mensen); per = max(2, len(mensen) // groepen)
    for g in range(groepen):
        kring = mensen[g * per:(g + 1) * per] or mensen[-2:]; pan = -.75 + 1.5 * (g + .5) / groepen; ver = r.uniform(.45, 1); t = r.uniform(0, 3); vorige = None
        while t < duur:
            w = r.choice([m for m in kring if m != vorige] or kring); vorige = w; x = lees(*A[w][r.integers(len(A[w]))])
            if len(x) < 2000: continue
            x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * .1 * ver * r.uniform(.7, 1.1); i = (int(t * SR) + np.arange(len(x))) % len(uit); p = np.clip(pan + r.uniform(-.12, .12), -1, 1)
            np.add.at(uit, (i, 0), x * np.cos((p + 1) * np.pi / 4)); np.add.at(uit, (i, 1), x * np.sin((p + 1) * np.pi / 4)); t += len(x) / SR + r.exponential(rust)
    # buiten, tussen muren: hoge tonen verdwijnen onderweg, en de muren geven korte weerkaatsingen terug
    droog = np.vstack([uit, uit]); nat = zeef(droog, hoog, 'low'); gal = np.zeros_like(nat)
    for k in range(26):
        d = int(r.uniform(.012, .42) * SR); gal[d:] += nat[:-d][:, ::r.choice([1, -1])] * .34 * np.exp(-d / SR / .16) * r.choice([-1, 1])
    x = zeef(nat * .75 + zeef(gal, 1500, 'low'), 160, 'high')[len(uit):]; x *= 10 ** (peil / 20) / np.sqrt(np.mean(x ** 2)); x = np.tanh(x * 1.2) / 1.2
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-b:a', '96k', HIER.parent / 'kern/geluid/var' / f'{naam}-d.mp3'], input=x.astype(np.float32).tobytes(), check=True)
    e = 20 * np.log10(np.sqrt(np.convolve(x.mean(1) ** 2, np.ones(SR // 2) / (SR // 2), 'valid')[::4410]) + 1e-9); print(naam, len(mensen), 'stemmen, piek', round(abs(x).max(), 2), 'spreiding dB', np.round(np.percentile(e, [5, 50, 95]), 1))
maak('gemurmel', {'praat', 'vertel', 'groet', 'lach'}, lambda w: w < 12, 58, 5, 1.3, 2200)
maak('kinderen', {'spel', 'lach', 'roep', 'praat'}, lambda w: w >= 12, 47, 3, 2.2, 3200)
KEUS = HIER.parent / 'kern/js/geluidkeuze.js'; t = KEUS.read_text(); m = re.search(r'export const VAR = (.*);', t); V = json.loads(m[1]) | {'gemurmel': ['d'], 'kinderen': ['d']}; KEUS.write_text(t.replace(m[1], json.dumps(V)))
