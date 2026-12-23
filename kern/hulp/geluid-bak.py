"""Knipt de opnames van Wikimedia Commons (zie kern/geluid/BRONNEN.md) tot kleine mp3's en schrijft kern/js/geluiddata.js.
Gebruik: python3 geluid-bak.py MAP_MET_OPNAMES   (bestanden heten daar zee.ogg, vuur.ogg, geiten.ogg ...). Vraagt ffmpeg, numpy en scipy.
Een lus wordt één stuk; losse geluiden komen achter elkaar in één bestand, met in STUK telkens [begin, duur] in seconden."""
import json, pathlib, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt

RUW, KERN, SR = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent, 44100
def lees(n, ch=1):
    f = next(iter(RUW.glob(n + '.*')), None)
    if f is None or f.stat().st_size < 9000: return None
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).reshape(-1, ch).astype(np.float64)
def filt(x, lo=None, hi=None):
    if lo: x = sosfiltfilt(butter(3, lo, 'high', fs=SR, output='sos'), x, axis=0)
    if hi: x = sosfiltfilt(butter(3, hi, 'low', fs=SR, output='sos'), x, axis=0)
    return x
def rms(x): return np.sqrt(np.mean(x ** 2))
def schrijf(n, x, kbps):
    x = np.clip(x, -.97, .97).astype(np.float32)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-map_metadata', '-1', '-b:a', f'{kbps}k', KERN / 'geluid' / (n + '.mp3')], input=x.tobytes(), check=True)
def lus(n, van, tot, doel, ch=2, kbps=96, piek=.9, **f):
    x = lees(n, ch)
    if x is None: return
    x = filt(x[int(van * SR):int(tot * SR)], **f); x *= doel / rms(x)
    x = np.tanh(x / piek) * piek   # enkele uitschieters zacht afronden
    schrijf(n, x, kbps); STUK[n] = []
def stukken(n, uit, L, kbps=80, piek=.8, in_=.012, uit_=.12, **f):
    """L = [(begin, einde), ...]; elk stuk even luid, met een korte op- en uitloop en stilte ertussen"""
    x = lees(n)
    if x is None: return
    x = filt(x, **f); D, S, t = [], [], .08; D.append(np.zeros((int(.08 * SR), 1)))
    for a, b in L:
        s = x[int(a * SR):int(b * SR)].copy(); m = len(s); w = np.ones(m); i, o = int(in_ * SR), int(min(uit_, (b - a) * .6) * SR); w[:i] = np.linspace(0, 1, i); w[-o:] *= np.linspace(1, 0, o) ** 1.5
        s *= w[:, None]; s *= piek / np.abs(s).max(); D += [s, np.zeros((int(.12 * SR), 1))]; S.append([round(t, 3), round(m / SR, 3)]); t = sum(map(len, D)) / SR
    schrijf(uit, np.concatenate(D), kbps); STUK[uit] = S
def zoek(n, drempel, gat=.12, kort=.2, lang=3, **f):
    """losse roepen vinden: waar het geluid boven de drempel (dB onder de luidste) komt"""
    x = lees(n)
    if x is None: return []
    x = filt(x, **f)[:, 0]; h = int(.01 * SR); e = np.array([rms(x[i:i + 3 * h]) for i in range(0, len(x) - 3 * h, h)]); op = e > e.max() * 10 ** (-drempel / 20); L, a, laatst = [], None, 0
    for i, v in enumerate(op):
        if v:
            if a is None: a = i
            laatst = i
        elif a is not None and i - laatst > gat * 100: L.append((max(0, a * .01 - .03), laatst * .01 + .1)); a = None
    return [(p, q) for p, q in L if kort < q - p < lang]
STUK = {}
if __name__ == '__main__':
    (KERN / 'geluid').mkdir(exist_ok=True)
    lus('zee', 60, 104, .11); lus('vuur', 10, 44, .035, ch=1, kbps=80, piek=.22, lo=120); lus('cicade', 30, 48, .12, ch=1, kbps=96, lo=1500)
    R = {n: zoek(n, **k) for n, k in {'geiten': dict(drempel=17, lo=300, kort=.5, lang=2.2), 'meeuw': dict(drempel=14, lo=700, kort=.2, lang=1.6), 'merel': dict(drempel=24, lo=1200, gat=.35, kort=1, lang=4.5)}.items()}
    for n, L in R.items(): print(n, len(L), [(round(a, 1), round(b - a, 2)) for a, b in L])
    stukken('geiten', 'geiten', R['geiten'], lo=250); stukken('meeuw', 'meeuw', R['meeuw'], lo=500); stukken('merel', 'merel', R['merel'], lo=900, piek=.6)
    stukken('donder4', 'donderver', [(1.4, 12), (12, 24), (18.6, 31.5)], kbps=96, in_=.25, uit_=4)
    (KERN / 'js' / 'geluiddata.js').write_text('/* Gemaakt door hulp/geluid-bak.py: per opname de losse stukken [begin, duur] in seconden; leeg = een lus. */\nexport const STUK = ' + json.dumps(STUK) + ';\n')
