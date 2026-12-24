"""Knipt de gekozen muziek in frases en de losse tonen per instrument, stemt ze en schrijft kern/geluid/muz/ en kern/js/muzieklijst.js.
Gebruik: python3 muziek-bak.py MAP   (MAP bevat leeg.mp3 en de losse tonen s??.mp3; zie kern/geluid/BRONNEN.md). Vraagt ffmpeg, numpy en scipy."""
import json, pathlib, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt

RUW, KERN, SR = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent, 44100
UIT = KERN / 'geluid' / 'muz'
# De gekozen muziek: waar elke zwelling begint (s). Alles staat op mi mol. Telkens tot de volgende, met een zachte rand.
ZWEL = [.0, 48.15, 71.55, 80.1, 95.6, 119.2, 129.9, 144.05, 153.25, 180]
# Losse tonen: bestand, vanaf (s), tot (s), uitsterven over (s). De toonhoogte wordt gemeten.
TOON = {
    'oud': [('so4', 0, 9, 2), ('so2', 0, 7, 2), ('so3', 0, 8, 2), ('so1', 6.25, 12, 2), ('so6', 0, 7, 2), ('so7', 0, 5, 1.5), ('so8', 0, 6.5, 2), ('so5', 0, 7, 2)],
    'ney': [('sn2', 0, 12, 3), ('sn4', 0, 11, 3), ('sn3', 0, 12, 3), ('sn1', 0, 11, 3)],
    'cetera': [('sc3', 0, 8.5, 2), ('sc2', 0, 8.3, 2), ('sc4', 0, 8, 2), ('sc1', .38, 9, 2)],
    'pifana': [('sh4', 0, 7.5, 2), ('sh3', 0, 7, 2), ('sh2', 0, 7.8, 2), ('sh1', 0, 8, 1.5)],
    'gamba': [('sg2', 0, 12, 4), ('sg1', 0, 11.5, 4), ('sg3', 0, 11, 4), ('sg4', 0, 10, 3)],
    'stem': [('sm3', .5, 10.2, 4), ('sm4', .3, 9.2, 4), ('sm2', .6, 10.2, 4)],
    'qanun': [('sq1', 0, 9, 2), ('sq2', 0, 8.7, 2), ('sq4', 0, 8.5, 2)],
    'trom': [('st1', 0, 6, 2), ('st2', 0, 6, 2), ('st3', 0, 6, 2), ('st4', 0, 6, 2)],
    'onrust': [('sx2', 0, 11, 4), ('sx1', 0, 13, 4), ('sx3', 0, 11, 3)],
}
STRIJK = {'ney', 'pifana', 'gamba', 'stem', 'onrust'}  # deze zwellen aan; de andere worden getokkeld of geslagen en krijgen geen inzet

def lees(f, kan=1): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', RUW / (f + '.mp3'), '-ac', str(kan), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, kan).astype(np.float64)
def rand(x, a, b):
    a, b, x = max(1, int(a * SR)), int(b * SR), x.copy(); x[:a] *= np.sin(np.linspace(0, np.pi / 2, a))[:, None]; x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b))[:, None] ** 1.5; return x
def schrijf(n, x, kbps): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-map_metadata', '-1', '-b:a', f'{kbps}k', UIT / (n + '.mp3')], input=x.astype(np.float32).tobytes(), check=True)
def luid(x, d=.4): h = int(d * SR); return max(np.sqrt(np.mean(x[i:i + h] ** 2)) for i in range(0, max(1, len(x) - h), h // 4))
def hoogte(x):
    """grondtoon in halve tonen (69 = la 440), uit de som van de boventonen op het luidste stuk; daarna fijn op de sterkste boventoon"""
    x = x[:, 0]; h = int(.05 * SR); k = max(range(0, len(x) - h, h), key=lambda i: np.mean(x[i:i + h] ** 2)); s = x[k + int(.12 * SR):][:int(1.5 * SR)]; n = 1 << 18; S = np.abs(np.fft.rfft(s * np.hanning(len(s)), n)); beste = (0, 0)
    for m in np.arange(33, 86, .05):
        q = 440 * 2 ** ((m - 69) / 12); A = [S[int(q * j * n / SR) - 5:int(q * j * n / SR) + 6].max() for j in range(1, 9)]; v = sum(a * .82 ** j for j, a in enumerate(A)) * (.4 if sum(A[::2]) < .12 * sum(A) else 1)
        if v > beste[0]: beste = (v, m, int(np.argmax(A)) + 1)
    _, m, j = beste; q = 440 * 2 ** ((m - 69) / 12) * j; a, b = int(q * .985 * n / SR), int(q * 1.015 * n / SR); R = []
    for d in range(3):  # blazers glijden soms bij de inzet: neem de middelste van drie metingen
        z = x[k + int((.3 + d * .9) * SR):][:int(1.2 * SR)]
        if len(z) > SR: S = np.abs(np.fft.rfft(z * np.hanning(len(z)), n)); R.append(a + int(np.argmax(S[a:b])))
    return 69 + 12 * np.log2(float(np.median(R)) * SR / n / j / 440)

UIT.mkdir(exist_ok=True); x = lees('leeg', 2); basis = []
for i, (a, b) in enumerate(zip(ZWEL, ZWEL[1:])):
    s = rand(x[int(a * SR):int(b * SR)], .12, min(6, (b - a) * .35)); l = luid(s); schrijf(f'z{i + 1}', s * min(1.6, .2 / l, .95 / np.abs(s).max()), 96); basis.append(round(len(s) / SR, 2))
print('zwellingen', basis)
tonen = {}
for naam, L in TOON.items():
    uit, S, t = [], [], 0
    for f, a, b, weg in L:
        s = lees(f)[int(a * SR):int(b * SR)]; s = sosfiltfilt(butter(2, 28 if naam in ('trom', 'onrust') else 55, 'high', fs=SR, output='sos'), s, axis=0); m = 39 if naam == 'trom' else hoogte(s)
        if naam not in STRIJK:  # de inzet precies vooraan: anders hinkt de frase
            e = np.abs(s[:, 0]); k = int(np.argmax(e > e.max() * .12)); s = s[max(0, k - 120):]
        s = rand(s, .25 if naam in STRIJK else .002, weg); s *= .16 / luid(s, .4); p = np.abs(s).max(); s *= min(1, .95 / p); uit += [s, np.zeros((int(.15 * SR), 1))]; S.append([round(t, 3), round(len(s) / SR, 2), round(float(m), 2)]); t += len(s) / SR + int(.15 * SR) / SR
    schrijf(naam, np.concatenate(uit), 80); tonen[naam] = S; print(naam, S)
(KERN / 'js' / 'muzieklijst.js').write_text('/* Gemaakt door hulp/muziek-bak.py, niet met de hand wijzigen.\n   ZWELLING = duur (s) van elke frase uit de gekozen muziek; TONEN = per instrument [begin (s), duur (s), toonhoogte in halve tonen, 69 = la 440] */\nexport const ZWELLING = ' + json.dumps(basis) + ';\nexport const TONEN = ' + json.dumps(tonen) + ';\n')
