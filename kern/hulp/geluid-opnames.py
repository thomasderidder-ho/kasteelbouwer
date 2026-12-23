"""Maakt van echte opnames (zie kern/geluid/BRONNEN.md) varianten d, e en f in kern/geluid/var/ en vult kern/js/geluidkeuze.js aan.
Gebruik: python3 geluid-opnames.py MAP   (MAP bevat de originelen onder de namen in TABEL). Vraagt ffmpeg, numpy en scipy.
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
    ('beek', 'd'): ('stream.m4a', 30, 48, 120, None), ('beek', 'e'): ('stream.ogg', 20, 48, 120, None), ('beek', 'f'): ('beekje.wav', 0, 25, 100, None)}
# losse golven: tijdstip van de top (s); voor en na = hoeveel seconden meegaan
GOLF = {'d': ('waves.m4a', [7.8, 12.7, 29.8, 42.1, 71.1, 86, 103.8], 1.1, 3.2), 'e': ('hawaii.mp3', [9.8, 24.1, 34.5, 49.3, 67.5, 78.7], 2.4, 4.4), 'f': ('strand.wav', [11.4, 19, 22.3, 38, 42.2, 46.2], 1.6, 2.6)}
MUZIEK = {'d': ('ney.mp3', None), 'e': ('oud.mp3', 83), 'f': ('leeg.mp3', None)}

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
for v, (f, eind) in MUZIEK.items():
    # gewoon zachter of luider zetten: een automatische regelaar zou de stiltes vol trekken
    x = lees(f)[:eind and eind * SR]; l = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-i', RUW / f, *(['-t', str(eind)] if eind else []), '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1]); x = rand(rond(x * 10 ** ((-20 - l) / 20)), .5, 4); schrijf(f'muziek-{v}', x, 160); VAR['muziek'] = sorted({*VAR['muziek'], v}); print('muziek', v, l, 'LUFS, piek', round(abs(x).max(), 2))
KEUS.write_text(tekst.split('export')[0] + 'export const VAR = ' + json.dumps(VAR) + ';\nexport const VSTUK = ' + json.dumps(STUK) + ';\n')
