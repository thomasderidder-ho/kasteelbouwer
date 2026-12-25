#!/usr/bin/env python3
"""Bouwt de gedeelde vingerbesturing (kern/js/gebaren.js) in op een andere tak, ook met een oudere kern.
Gebruik, vanuit de projectmap van die tak:  git show <commit>:kern/hulp/gebaren-inbouwen.py > /tmp/g.py && python3 /tmp/g.py <commit>
Neemt de stukken code uit <commit> (tak claude/project-thread-3j3fnd) en vervangt de oude gebaren in kern.js, modellen/js/toneel.js en dieren/pagina.js, voor zover die bestaan. Verandert niets anders; twee keer draaien kan geen kwaad."""
import subprocess, sys, os, re
C = sys.argv[1]; bron = lambda p: subprocess.run(['git', 'show', f'{C}:{p}'], capture_output=True, text=True, check=True).stdout
def stuk(s, begin, eind, tot):  # van begin tot en met (tot=True) of tot net voor eind
    i = s.index(begin); j = s.index(eind, i); return i, j + (len(eind) if tot else 0)
def zet(p, s): open(p, 'w').write(s); print('aangepast', p)
os.makedirs('kern/js', exist_ok=True); zet('kern/js/gebaren.js', bron('kern/js/gebaren.js'))
def doe(p, begin_oud, eind_oud, tot_oud, begin_nieuw, eind_nieuw, tot_nieuw, invoer):
    if not os.path.exists(p): return
    s = open(p).read()
    if 'maakGebaren' in s: return print('had het al', p)
    n = bron(p); a, b = stuk(n, begin_nieuw, eind_nieuw, tot_nieuw); i, j = stuk(s, begin_oud, eind_oud, tot_oud); s = s[:i] + n[a:b] + s[j:]
    m = list(re.finditer(r"^import .*$", s, re.M)); assert m, p; k = m[-1].end() if p.endswith('kern.js') else m[0].end(); zet(p, s[:k] + '\n' + invoer + s[k:])
doe('kern/js/kern.js', 'if (!SPEL) luister();', '\nlet pr = ', False, '/* de gebaren van het spel, uit', '\nlet pr = ', False, "import { maakGebaren } from './gebaren.js';")
p = 'kern/js/kern.js'  # een oudere kern heeft de camera nog niet die over het land glijdt: die komt mee, want de gebaren rekenen ermee
if os.path.exists(p) and 'function oog(' not in open(p).read():
    s = open(p).read(); n = bron(p); a, b = stuk(n, '/* C.zacht (het spel)', '\n/* kamp: dunne stokken', False); i, j = stuk(s, 'function camera() {', '\n', False)
    maat = '' if 'maat.js' in s else 'const X0 = -HALF, Z0 = -HALF, X1 = HALF, Z1 = HALF, NX = HALF * 2 + 1, NZ = NX, buiten = (x, z) => Math.max(Math.abs(x), Math.abs(z));\n'
    zet(p, s[:i] + maat + n[a:b] + s[j:])
doe('modellen/js/toneel.js', 'const vinger = new Map(); let knijp = null;', "{ passive: false });", True, '/* de gebaren van het spel', 'elMax: 1.45 });', True, "import { maakGebaren } from '../../kern/js/gebaren.js';")
doe('dieren/pagina.js', 'const vinger = new Map(); let knijp = 0;', "{ passive: false });", True, '/* de gebaren van het spel', '* 14); } });', True, "import { maakGebaren } from '../kern/js/gebaren.js';")
if os.path.exists('kern/js/kern.js') and '__verste ?? 460, elMin' in open('kern/js/kern.js').read(): print('klaar. Pas zelf nog de uitlegtekst aan; uitleg("land") en uitleg("ding") in gebaren.js geven de vaste woorden.')
