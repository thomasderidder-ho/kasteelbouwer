"""Maakt van echte opnames (zie kern/geluid/BRONNEN.md) varianten d, e en f in kern/geluid/var/ en vult kern/js/geluidkeuze.js aan.
Gebruik: python3 geluid-opnames.py MAP [geluid ...]   (enkel die geluiden; zonder namen alles. MAP bevat de originelen onder de namen in TABEL). Vraagt ffmpeg, numpy en scipy.
De klankkleur blijft zoals opgenomen: enkel gerommel van wind in de microfoon gaat eruit, en waar 'zacht' staat, zijn de hoge tonen wat stiller."""
import json, pathlib, re, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt

RUW, KERN, SR = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent, 44100
UIT, KEUS = KERN / 'geluid' / 'var', KERN / 'js' / 'geluidkeuze.js'
# geluid, variant: bestand, vanaf (s), duur (s), alles onder deze toon weg (Hz), zacht = (vanaf Hz, dB)
TABEL = {('regen', 'd'): ('rain.m4a', 8, 48, 70, None), ('regen', 'e'): ('forest-rain.ogg', 20, 48, 70, None),
    ('hardregen', 'd'): ('heavy-rain.ogg', 0, 38, 60, None), ('hardregen', 'e'): ('landregen.wav', 2, 25, 60, None),
    ('wind', 'd'): ('dennen.m4a', 1, 48, 90, None), ('wind', 'e'): ('wind-veld.ogg', 6, 48, 130, None),
    ('winter', 'd'): ('wind-texas.m4a', 20, 48, 110, (2500, -6)), ('winter', 'e'): ('wind-veld.ogg', 90, 48, 110, (2500, -6)),
    ('zee', 'd'): ('waves.m4a', 60, 52, 60, (4500, -7)), ('zee', 'e'): ('hawaii.mp3', 30, 58, 60, (4500, -4)),
    ('beek', 'd'): ('stream.m4a', 30, 48, 120, None), ('beek', 'e'): ('stream.ogg', 20, 48, 120, None), ('beek', 'f'): ('beekje.wav', 0, 25, 100, None), ('fontein', 'd'): ('37209.mp3', 1, 32, 180, (2500, -7)), ('kikker', 'd'): ('boomkikker.mp3', .5, 37, 600, None)}
# losse golven: tijdstip van de top (s); voor en na = hoeveel seconden meegaan
GOLF = {'d': ('waves.m4a', [7.8, 12.7, 29.8, 42.1, 71.1, 86, 103.8], 1.1, 3.2), 'e': ('hawaii.mp3', [9.8, 24.1, 34.5, 49.3, 67.5, 78.7], 2.4, 4.4), 'f': ('strand.wav', [11.4, 19, 22.3, 38, 42.2, 46.2], 1.6, 2.6)}
# losse handelingen: bestand, alles onder deze toon weg (Hz), en waar elke slag zit [begin, duur] in seconden; met de hand gekozen op het spectrogram
LOS = {('spade', 'd'): ('spade-zand.mp3', 60, {'spade': [[.95, 1.2], [7.65, 1.3], [11.25, 1.3], [14.3, 1.2], [17.3, 1.1], [20.2, 1.3], [23.15, 1.1], [26, 1.2]]}), ('spade', 'e'): ('spade-rustig.mp3', 90, {'spade': [[2.3, 1.2], [5.4, 1.2], [8.5, 1.4], [14, 1.3], [16.55, 1.2], [19.5, 1.2]]}),
    ('riet', 'd'): ('sikkel-graan.mp3', 180, {'riet': [[1.1, 1], [2.55, 1], [4, 1], [5.4, 1], [6.8, 1], [8.15, 1], [9.35, 1], [10.45, 1], [11.75, 1], [12.9, 1], [14.3, 1]]}), ('riet', 'e'): ('sikkel-gras.mp3', 180, {'riet': [[.02, 1.05], [1.1, 1.4], [2.52, 1.1]]}),
    ('twijg', 'd'): ('mand.mp3', 150, {'twijg': [[2.6, 1.4], [4.9, 1.2], [9.6, 1.5], [11.8, 1.6], [17.9, 1.3], [22.4, 1.2], [24, 1.7]]}), ('twijg', 'e'): ('twijgen.mp3', 120, {'twijg': [[6.85, .7], [8.05, .7], [9.15, .6], [10.5, .6], [13.15, .8], [17.85, .6], [19.65, .6], [20.85, .6], [22.15, .6], [24.3, .8], [28.4, .7]]}),
    ('stenen', 'd'): ('kasseien.mp3', 60, {'stenen': [[.2, .8], [1.58, .8], [2.93, .8], [4.18, .8], [5.4, .8], [6.86, .8], [8.38, .8], [10.14, .8], [11.23, .75], [12.03, .75], [12.88, .8], [14.56, .8], [16.02, .8], [17.62, .55]]}), ('stenen', 'e'): ('stapelen.mp3', 60, {'stenen': [[.4, .48], [.88, .6]]}),
    ('boomval', 'd'): ('boom-dood.mp3', 45, {'kraak': [[.35, 5.6]], 'val': [[6.05, 3.4]]}), ('boomval', 'e'): ('boom-bos.mp3', 45, {'kraak': [[0, 2.2]], 'val': [[2.2, 4.2]]}), ('boomval', 'f'): ('boom-den.mp3', 45, {'kraak': [[.7, 1.8]], 'val': [[2.5, 2.4]]}),
    ('bel', 'd'): ('bel.mp3', 200, {'bel': [[1.12, 2.2], [3.75, 2.5], [6.62, 2.2], [10.25, 1.9], [12.65, 1.3], [14.02, 1.3]]}), ('bel', 'e'): ('geitenbel.mp3', 350, {'bel': [[.6, 1.7], [4.3, 2.2], [9.6, 1.5], [14, 1.6]]}),
    ('sneeuwbal', 'd'): ('sneeuwbal.mp3', 60, {'sneeuwbal': [[.235, .4], [1.975, .3], [3.655, .5], [5.505, .35]]}),
    # het dorp (dorp/js/dorpsgeluid.js)
    ('aambeeld', 'd'): ('137836.mp3', 350, {'aambeeld': [[4.7, .5], [5.22, .5], [5.76, 1.1], [7.16, .5], [7.7, .5], [8.22, 1.2], [11.58, .5], [12.1, .9], [13.26, .5], [13.82, .5], [14.36, .6], [18.14, 1.1]]}), ('hak', 'd'): ('503672.mp3', 70, {'hak': [[.04, .55], [1.44, .55], [2.8, .5], [3.98, .55], [5.18, .5], [6.26, .55], [7.36, .55], [8.52, .5], [9.4, .55]]}),
    ('beitel', 'd'): ('240981.mp3', 90, {'beitel': [[.37, .3], [1.25, .4], [1.95, .4], [3.1, .4], [4.43, .4], [5.29, .4], [6.29, .5], [7.39, .5], [8.27, .5], [9.47, .5], [12.03, .5], [14.13, .5]]}), ('klok', 'd'): ('115409.mp3', 180, {'klok': [[.5, 4.7], [10.5, 4.7]]}),
    ('deur', 'd'): ('182495.mp3', 90, {'deur': [[4.75, 2.1], [14, 1.6], [30.2, 1.7], [40.4, 1.7]]}), ('emmer', 'd'): ('421184.mp3', 150, {'emmer': [[.12, 2.5]]}), ('maalsteen', 'd'): ('232102.mp3', 220, {'maalsteen': [[2.6, 1.8], [6, 1.8], [10.5, 1.8], [15, 1.8], [20, 1.8], [27, 1.8], [33, 1.8]]}),
    ('was', 'a'): ('was1.mp3', 90, {'was': [[1.35, .95], [2.46, 1], [3.57, .95], [4.58, 1], [5.69, .95], [6.75, 1.1]]}), ('was', 'b'): ('was3.mp3', 90, {'was': [[.16, 1.1], [2.2, 1.3], [3.75, 1.2], [5.22, 1.3], [6.65, 1.1]]}),
    ('hond', 'd'): ('161924.mp3', 400, {'hond': [[188.1, 1], [191.15, 1.55], [198.75, 2.1], [202.2, 1.2], [226.4, 1.4], [339.65, 2.55], [348.75, 1.45], [397.55, 1.15], [402, 1.1], [415.3, 1], [416.9, 2.1], [422.9, 1.7], [486.6, 1.4], [490.2, 3.1]]}, 5000), ('haan', 'd'): ('161924.mp3', 480, {'haan': [[14.8, 2.2], [48.6, 2.1], [228.2, 2.1], [350.7, 2], [412.1, 2.1]]}, 5000),
    # vogels: hele zinnen, zoals gezongen
    ('roodborst', 'd'): ('roodborst-laat.mp3', 1500, {'roodborst': [[.4, 2.8], [7.2, 2.6], [15.1, 3.4], [27.3, 3], [39.3, 3.1], [45.5, 4.9], [63.2, 3], [71.2, 3.6], [102, 3.2], [110.1, 2.5]]}), ('roodborst', 'e'): ('roodborst-kort.mp3', 1500, {'roodborst': [[1.55, 1.2], [6.3, 1.9], [12.55, 2.6]]}),
    ('nachtegaal', 'd'): ('nachtegaal-a.mp3', 800, {'nachtegaal': [[.6, 3.6], [10.1, 3.5], [20.2, 3.3], [28.3, 2.9], [36.6, 3], [51.5, 3.2], [63.3, 4], [83.5, 4.2], [94.6, 3.2], [123.7, 3.9]]}), ('nachtegaal', 'e'): ('nachtegaal-b.mp3', 800, {'nachtegaal': [[7, 3.5], [14.1, 4.4], [28.3, 3.7], [35.7, 4.3], [51.1, 4.2], [73.5, 5], [90.8, 4.7], [127.1, 4.4], [175.1, 4.9], [191.2, 5.7]]}),
    ('koekoek', 'd'): ('koekoek.mp3', 350, {'koekoek': [[.3, 6.6], [7.15, 4.7], [18.7, 4.7]]}, 1500), ('kraai', 'd'): ('kraai.mp3', 350, {'kraai': [[.3, 3.5], [11.1, 5.5], [21.9, 1.9], [28.5, 2], [64.3, 3.4]]}),
    ('gierzwaluw', 'd'): ('gierzwaluw.mp3', 2000, {'gierzwaluw': [[.6, 5], [6.6, 4.3], [12, 6], [18, 6], [24, 6], [40.8, 2.8]]})}
ENKEL = set(sys.argv[2:]); TABEL, LOS = ({k: v for k, v in T.items() if not ENKEL or k[0] in ENKEL} for T in (TABEL, LOS)); GOLF = GOLF if not ENKEL or 'golf' in ENKEL else {}
MUZIEK = {'d': ('ney.mp3', None), 'e': ('oud.mp3', 83), 'f': ('leeg.mp3', None)} if not ENKEL or 'muziek' in ENKEL else {}

VOGELS = {'hond', 'haan', 'roodborst', 'nachtegaal', 'koekoek', 'kraai', 'gierzwaluw'}
def lees(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', RUW / f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)
def hoog(x, f): return sosfiltfilt(butter(2, f, 'high', fs=SR, output='sos'), x, axis=0)
def zachter(x, q): return x if not q else (lambda laag: laag + (x - laag) * 10 ** (q[1] / 20))(sosfiltfilt(butter(1, q[0], 'low', fs=SR, output='sos'), x, axis=0))
def rond(x): return np.where(abs(x) < .6, x, np.sign(x) * (.6 + .32 * np.tanh((abs(x) - .6) / .32)))
def schrijf(n, x, kbps=128): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-b:a', f'{kbps}k', UIT / (n + '.mp3')], input=x.astype(np.float32).tobytes(), check=True)
def rand(x, a, b): a, b = int(a * SR), int(b * SR); x = x.copy(); x[:a] *= np.sin(np.linspace(0, np.pi / 2, a))[:, None]; x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b))[:, None]; return x

tekst = KEUS.read_text(); VAR, STUK = (json.loads(re.search(rf'export const {n} = (.*);', tekst)[1]) for n in ('VAR', 'VSTUK'))
def meld(n, v, S): VAR[n] = sorted({*VAR.get(n, []), v}); STUK[f'{n}-{v}'] = S
for (n, v), (f, a, d, laag, zacht) in TABEL.items():
    x = zachter(hoog(lees(f), laag), zacht)[int(a * SR):int((a + d) * SR)]; x = rond(x * .1 / np.sqrt(np.mean(x ** 2))); schrijf(f'{n}-{v}', x); meld(n, v, []); print(n, v, round(len(x) / SR), 's piek', round(abs(x).max(), 2))
for v, (f, T, voor, na) in GOLF.items():
    x, uit, S, t = hoog(lees(f), 60), [], [], 0
    for top in T:
        s = rand(x[int((top - voor) * SR):int((top + na) * SR)], voor * .7, na * .6); s *= .22 / np.sqrt(np.mean(s[int((voor - .3) * SR):int((voor + .5) * SR)] ** 2)); uit += [rond(s), np.zeros((int(.25 * SR), 2))]; S.append([round(t, 3), round(len(s) / SR, 3)]); t += len(s) / SR + .25
    schrijf(f'golf-{v}', np.concatenate(uit)); meld('golf', v, S); print('golf', v, len(S), 'golven')
for (n, v), (f, laag, stukken, *top) in LOS.items():
    x, uit, S, t = hoog(lees(f), laag).mean(1, keepdims=True), [], {}, 0; x = sosfiltfilt(butter(4, top[0], 'low', fs=SR, output='sos'), x, axis=0) if top else x; h = int(.05 * SR)
    for k, L in stukken.items():
        for a, d in L: s = rand(x[int(a * SR):int((a + d) * SR)], .05 if n in VOGELS else .006, .25 if n in VOGELS else .12); s *= .3 / max(np.sqrt(np.mean(s[i:i + h] ** 2)) for i in range(0, len(s) - h, h // 2)); uit += [rond(s), np.zeros((int(.2 * SR), 1))]; S.setdefault(k, []).append([round(t, 3), round(len(s) / SR, 3)]); t += len(s) / SR + .2
    schrijf(f'{n}-{v}', np.repeat(np.concatenate(uit), 2, 1), 112); VAR[n] = sorted({*VAR.get(n, []), v}); STUK |= {f'{k}-{v}': L for k, L in S.items()}; print(n, v, {k: len(L) for k, L in S.items()})
for v, (f, eind) in MUZIEK.items():
    # gewoon zachter of luider zetten: een automatische regelaar zou de stiltes vol trekken
    x = lees(f)[:eind and eind * SR]; l = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-i', RUW / f, *(['-t', str(eind)] if eind else []), '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1]); x = rand(rond(x * 10 ** ((-20 - l) / 20)), .5, 4); schrijf(f'muziek-{v}', x, 160); VAR['muziek'] = sorted({*VAR['muziek'], v}); print('muziek', v, l, 'LUFS, piek', round(abs(x).max(), 2))
KEUS.write_text(tekst.split('export')[0] + 'export const VAR = ' + json.dumps(VAR) + ';\nexport const VSTUK = ' + json.dumps(STUK) + ';\n')
