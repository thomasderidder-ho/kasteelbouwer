"""Maakt van de Magnific-geluiden (zie kern/geluid/BRONNEN.md) even luide varianten in kern/geluid/var/ en schrijft kern/js/geluidkeuze.js.
Gebruik: python3 geluid-varianten.py MAP   (bestanden heten daar bijl-a.mp3, bijl-b.mp3, regen-a.mp3 ...). Vraagt ffmpeg, numpy en scipy.
De bestanden blijven heel; VSTUK zegt waar de losse slagen zitten: [begin, duur] in seconden. Een lus heeft een lege lijst."""
import json, pathlib, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt

RUW, KERN, SR = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent, 44100
UIT = KERN / 'geluid' / 'var'; UIT.mkdir(parents=True, exist_ok=True)
LUS = {'wind': 250, 'winter': 90, 'regen': 250, 'hardregen': 120, 'zeil': 60, 'beek': 150, 'zee': 60, 'vuur': 60, 'cicade': 1000, 'krekel': 1500}   # onder deze toonhoogte (Hz) weg: gerommel
LUID = {'zee': .11, 'vuur': .035, 'cicade': .12, 'merel': .16, 'meeuw': .22}                      # anders dan .1 (lus) of .3 (slag): even luid als de opname die er al was
SLAG = {'bijl': .8, 'klief': 1.6, 'paal': .7, 'stenen': .8, 'spade': 1.1, 'hout': .9}          # langste duur van één slag
VLOEI = {'plons': 1.2, 'meeuw': 1.5, 'uil': 1.6}                                                                          # zachter begin: knippen op de stiltes
# met de hand geknipt op het spectrogram, waar een regel de handeling niet goed vindt
VAST = {('riem', 'a'): {'riem': [[.5, 1.7], [3.6, 1.7], [5.9, 1.7], [8.3, 1.7]]}, ('riem', 'b'): {'riem': [[2.2, 1.6], [4.2, 1.9], [8.2, 1.8]]}, ('riet', 'a'): {'riet': [[.05, 1.5], [1.7, 1.6], [3.4, 1.5], [4.9, 1.4], [6.2, 1.3]]}, ('riet', 'b'): {'riet': [[.2, 1.2], [1.6, 1.2], [3, 1.2], [4.4, 1.2], [5.8, 1.2]]}, ('twijg', 'a'): {'twijg': [[.1, .95], [2.4, .8], [4.4, 1], [5.5, 1]]}, ('twijg', 'b'): {'twijg': [[.3, 1.5], [2, 1.2], [5.6, 1.3]]},
    ('paal', 'b'): {'paal': [[.355, .7], [2.275, .7], [3.625, .7], [5.505, .7], [7.275, .66]]}} | {
    ('geiten', 'a'): {'geiten': [[.4, .8], [1.65, 1.2], [4.2, .95], [5.2, .7], [6.8, .7], [7.7, 1.1], [9.1, .95]]}, ('geiten', 'b'): {'geiten': [[.9, 1.7], [4.6, 1], [7, 1.6]]}, ('merel', 'a'): {'merel': [[.1, 1.9], [2.4, 2.6], [5.7, 2.7], [8.5, 2.7]]}, ('merel', 'b'): {'merel': [[0, 3], [4.2, 2.9], [8.45, 2.7]]},
    ('uil', 'a'): {'uil': [[.7, 1.6], [3.3, 1.5]]}, ('uil', 'b'): {'uil': [[.3, 1.6], [3.9, 1.6], [7.4, 1.5]]}} | {(n, v): {n: L} for v in 'ab' for n, L in {'donderver': [[0, 12.8]], 'kiel': [[0, 3.9]], 'bel': [[round(.7 + i * 1.25, 2), 1.15] for i in range(5)]}.items()} | {
    # 'oud' = proefopname van de berekende klanken uit de eerste versie: vier slagen, om de 2 seconden
    ('golf', 'oud'): {'golf': [[.35, 4.6], [5.35, 4.6]]}, ('donder', 'oud'): {'donder': [[.38, 9.6]]}, ('boomval', 'oud'): {'kraak': [[.4, 4.3]], 'val': [[4.88, 4.5]]}} | {(n, 'oud'): {n: [[.38 + 2 * i, 1.95] for i in range(4)]} for n in 'bijl klief paal hout stenen spade riet twijg riem plons kiel bel'.split()} | {('donder', v): {'donder': [[0, 9.6]]} for v in 'abc'} | {('ezel', v): {'ezel': [[0, 5.9]]} for v in 'ab'} | {
    ('golf', 'a'): {'golf': [[.7, 2.9], [4.2, 3.2]]}, ('golf', 'b'): {'golf': [[1.1, 3.6]]}, ('golf', 'c'): {'golf': [[2.4, 2.6]]},
    ('boomval', 'a'): {'kraak': [[.4, 4.3]], 'val': [[4.95, 3.4]]}, ('boomval', 'b'): {'kraak': [[.3, 3.2]], 'val': [[4.4, 4.4]]}, ('boomval', 'c'): {'kraak': [[.2, 4.6]], 'val': [[4.85, 3.4]]}}
def lees(f, ch): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, ch).astype(np.float64)
def hoog(x, f): return sosfiltfilt(butter(2, f, 'high', fs=SR, output='sos'), x, axis=0)
def omhul(x, ms=10): h = int(SR * ms / 1000); m = x.mean(1); return np.array([np.sqrt(np.mean(m[i:i + h] ** 2)) for i in range(0, len(m) - h, h)]) + 1e-7
def schrijf(n, x, kbps): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-map_metadata', '-1', '-b:a', f'{kbps}k', UIT / (n + '.mp3')], input=x.astype(np.float32).tobytes(), check=True)
def slagen(x, lang):
    """een slag = een plotse sprong omhoog; hoort bij het volgende: van net ervoor tot de volgende slag"""
    e = 20 * np.log10(omhul(x)); top = e.max(); P = []
    for i in range(len(e)):
        a, b = max(0, i - 6), min(len(e), i + 6)
        if e[i] == e[a:b].max() and e[i] > top - 15 and e[i] - (e[max(0, i - 8):i].min() if i > 2 else -120) > 12 and (not P or i - P[-1] > 28): P.append(i)
    return [[round(max(0, p * .01 - .035), 3), round(min(lang, ((P[j + 1] if j + 1 < len(P) else len(e)) - p) * .01 - .02), 3)] for j, p in enumerate(P)]
def vloei(x, lang):
    e = 20 * np.log10(np.convolve(omhul(x), np.ones(9) / 9, 'same')); op = e > e.max() - 20; L, a, laatst = [], None, 0
    for i, v in enumerate(list(op) + [False] * 20):
        if v: a = i if a is None else a; laatst = i
        elif a is not None and i - laatst > 9:
            if laatst - a > 18: L.append([round(max(0, a * .01 - .04), 3), round(min(lang, (laatst - a) * .01 + .12), 3)])
            a = None
    return L
VAR, STUK = {}, {}
for f in sorted([*RUW.glob('*-[abc].mp3'), *RUW.glob('*-oud.wav')]):
    n, v = f.stem.rsplit('-', 1)
    if n == 'muziek': continue
    lus = n in LUS; breed = lus or n in ('donder', 'golf'); x = lees(f, 2 if breed else 1); x = hoog(x, LUS.get(n, 45))
    if v != 'oud': VAR.setdefault(n, []).append(v)
    if lus: x *= LUID.get(n, .1) / np.sqrt(np.mean(x ** 2)); x = np.tanh(x / .8) * .8; S = {n: []}
    else:
        S = VAST.get((n, v)) or {n: slagen(x, SLAG[n]) if n in SLAG else vloei(x, VLOEI[n])}
        x *= LUID.get(n, .3) / np.sort(omhul(x, 50))[-2]; x = np.where(abs(x) < .6, x, np.sign(x) * (.6 + .32 * np.tanh((abs(x) - .6) / .32)))
    for k, L in S.items(): STUK[f'{k}-{v}'] = L
    schrijf(f.stem, x, 96 if breed else 64); print(f.stem, 'lus' if lus else S)
for v in 'abc':
    if (RUW / f'muziek-{v}.mp3').exists():
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', RUW / f'muziek-{v}.mp3', '-map_metadata', '-1', '-af', 'loudnorm=I=-19:TP=-2', '-ar', '44100', '-b:a', '112k', UIT / f'muziek-{v}.mp3'], check=True); VAR.setdefault('muziek', []).append(v)
if (RUW / 'muziek-oud.wav').exists(): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '9', '-i', RUW / 'muziek-oud.wav', '-af', 'loudnorm=I=-19:TP=-2,afade=t=in:d=1,afade=t=out:st=63:d=3', '-ar', '44100', '-b:a', '112k', UIT / 'muziek-oud.mp3'], check=True)
(KERN / 'js' / 'geluidkeuze.js').write_text('/* Gemaakt door hulp/geluid-varianten.py: welke varianten er per geluid zijn, en waar de losse slagen zitten [begin, duur]; leeg = een lus. */\nexport const VAR = ' + json.dumps(VAR) + ';\nexport const VSTUK = ' + json.dumps(STUK) + ';\n')
