"""Meet hoe luid elk geluid voor het oor is (LUFS volgens ITU-R BS.1770) en schrijft dat in kern/js/geluidsterkte.js, zodat het spel alles eerst even luid maakt.
Lus: gemiddeld over het hele bestand. Losse slag: het luidste stukje van 0,4 s, en daarvan de middelste waarde van alle slagen. Gebruik: python3 geluid-sterkte.py, na geluid-varianten.py of geluid-opnames.py."""
import json, pathlib, re, subprocess
import numpy as np
from scipy.signal import lfilter

KERN, SR = pathlib.Path(__file__).resolve().parent.parent, 48000
js = lambda f, n: json.loads(re.sub(r"(\w+):", r'"\1":', m) if '"' not in (m := re.search(rf'export const {n} = (.*?);\s*$', (KERN / 'js' / f).read_text(), re.M | re.S)[1]) else m)
STUK = js('geluidkeuze.js', 'VSTUK') | js('geluiddata.js', 'STUK')
def lees(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
def oor(x):   # de K-weging uit de norm, bij 48 kHz
    x = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0)
    return lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], x, axis=0)
def lufs(p): return -.691 + 10 * np.log10(p + 1e-12)
UIT = {}
for f in sorted([*(KERN / 'geluid').glob('*.mp3'), *(KERN / 'geluid' / 'var').glob('*-*.mp3')]):
    if f.stem.startswith('muziek'): continue
    x = oor(lees(f)); e = (x ** 2).sum(1); n = f.stem
    stukken = [L for k, L in STUK.items() if k == n or n.startswith('boomval-') and k in ('kraak-' + n[8:], 'val-' + n[8:])]
    if not any(stukken): UIT[n] = round(float(lufs(e.mean())), 1); continue
    c = np.concatenate([[0], np.cumsum(e)]); W = int(.4 * SR); top = []
    for a, d in sum(stukken, []): i, j = int(a * SR), min(len(e), int((a + d) * SR)); top.append(max((c[min(j, k + W)] - c[k]) / W for k in range(i, max(i + 1, j - W + 1), SR // 100)))
    UIT[n] = round(float(lufs(np.median(top))), 1)
(KERN / 'js' / 'geluidsterkte.js').write_text('/* Gemaakt door hulp/geluid-sterkte.py: hoe luid elk bestand is (LUFS). */\nexport const STERKTE = ' + json.dumps(UIT) + ';\n'); print(UIT)
