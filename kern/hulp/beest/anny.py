"""Eigen lichamen van Anny (anny 0.6.2, Apache 2.0, vormen CC0) voor nabij.js: python anny.py <an.npz> <lijf.npz> <uit.json>
an.npz: per persoon <naam>_V (punten in rust, x opzij, y omhoog, z vooruit, meter) en <naam>_J, plus BI (nummer in het net van MakeHuman). lijf.npz: zie torso.py.
Elk lijf houdt zijn eigen maten. Wat we bewaren: de plaats van zijn gewrichten, de maat van hoofd, hand en voet, en per punt de afwijking van het gewone lijf, zó dat geraamte.js het lijf in rust exact teruggeeft."""
import sys, json, base64, numpy as np
from scipy.spatial import cKDTree
AN, LIJF, UIT = sys.argv[1:4]
K = __file__.rsplit('/hulp/', 1)[0] + '/mens/'
raw = lambda s, t: np.frombuffer(base64.b64decode(s), t); i16 = lambda o: raw(o['d'], np.int16) * o['m'] / 32767
m = json.load(open(K + 'mens.json')); t = json.load(open(K + 'snit/torso.json')); g = json.load(open(K + 'gelaat.json')); a = np.load(AN); l = np.load(LIJF)
h = m['huid']; MP = np.r_[i16(m['P']).reshape(-1, 3)[:h], i16(t['P']).reshape(-1, 3)]; rij = lambda k: np.r_[raw(m[k], np.uint8).reshape(-1, 4)[:h], raw(t[k], np.uint8).reshape(-1, 4)].astype(int)
B, W = rij('B'), rij('W') / 255; BOT = m['bot']; W = W / W.sum(1, keepdims=True); N = len(MP)
nA = -np.ones(a['BI'].max() + 1, int); nA[a['BI']] = np.arange(len(a['BI'])); dd, mh = cKDTree(l['P']).query(MP); naar = nA[mh]; goed = (dd < 4e-4) & (naar >= 0); print('zonder tegenhanger', (~goed).sum())
# gewrichten van het gewone lijf in rust (mens.js, armen schuin zoals in mens.json)
J = {'heup': (0, .88, .088), 'knie': (.012, .475, .088), 'enkel': (-.012, .078, .088), 'schouder': (0, 1.349, .178), 'elleboog': (-.0025, 1.1395, .3606), 'pols': (.1811, 1.018, .4892)}; NEK = np.array([0, 1.435, 0]); HEUP = np.array([0, .88, 0]); PALM = (.226, .985, .512)
WIE = {'anto': 'man', 'ghita': 'vrouw', 'carlu': 'oudman2', 'matteo': 'kind', 'dume': 'kind2'}; H = {'anto': 1.68, 'ghita': 1.60, 'carlu': 1.67, 'matteo': 1.27, 'dume': 1.16}
OI = raw(g['oud']['i'], np.uint16).astype(int)
wat = lambda *q: sum(W[:, c] * np.isin(B[:, c], [BOT.index(b) for b in q]) for c in range(4)); hand = lambda s: wat('hand' + s, *[b for b in BOT if b[0] == 'v' and b[1].isdigit() and b[-1] == s])
def affien(p, q, w, x): A = np.c_[p, np.ones(len(p))]; s = np.sqrt(w)[:, None]; return np.r_[x, 1] @ np.linalg.lstsq(A * s, q * s, rcond=None)[0]
def bij(V, x, r): d = np.linalg.norm(MP - x, axis=1); k = (d < 2.2 * r) & goed; return affien(MP[k], V[k], np.exp(-(d[k] / r) ** 2), np.asarray(x, float))
def maat(p, q): p = p - p.mean(0); q = q - q.mean(0); return np.linalg.svd(p.T @ q)[1].sum() / (p ** 2).sum()
def as_(r, v): u = r / np.linalg.norm(r); v = v - (v @ u) * u; v /= np.linalg.norm(v); return np.c_[u, v, np.cross(u, v)]
def tussen(A0, B0, A1, B1, v0, v1): # legt het stuk A0-B0 op A1-B1; v houdt de draaiing rond de as vast (zelfde als in geraamte.js)
    R0, R1 = as_(B0 - A0, v0), as_(B1 - A1, v1); M = np.eye(4); M[:3, :3] = R1 @ np.diag([np.linalg.norm(B1 - A1) / np.linalg.norm(B0 - A0), 1, 1]) @ R0.T; M[:3, 3] = A1 - M[:3, :3] @ A0; return M
def rond(c, s, q): M = np.eye(4) * s; M[3, 3] = 1; M[:3, 3] = np.asarray(q) - s * np.asarray(c); return M
b64 = lambda x: base64.b64encode(np.ascontiguousarray(x).tobytes()).decode(); uit = {}; X, Y = np.array([1., 0, 0]), np.array([0, 1., 0])
for k, gz in WIE.items():
    V = a[k + '_V'][naar][:, [2, 1, 0]] * [1, 1, -1] / (H[k] / 1.7); q = {}
    for n, x in J.items():
        for s, z in (('L', -1), ('R', 1)): q[n + s] = bij(V, np.array(x) * [1, 1, z], .05 if n in ('knie', 'enkel', 'elleboog', 'pols') else .085)
    for n in J: v = (q[n + 'L'] * [1, 1, -1] + q[n + 'R']) / 2; q[n + 'L'] = v * [1, 1, -1]; q[n + 'R'] = v
    dx = q['heupR'][0]; V = V - [dx, 0, 0]; q = {n: v - [dx, 0, 0] for n, v in q.items()}; hy = q['heupR'][1]
    G = g['gezicht'][gz]; O = i16(G['oud']).reshape(-1, 3); sk = (MP[OI][:, 1] > 1.50) & goed[OI]; kop = maat(O[sk], V[OI][sk]); nek = V[OI][sk].mean(0) - kop * (O[sk].mean(0) - NEK)
    vt = (wat('voetR', 'teenR') > .9) & goed; hd = (hand('R') > .9) & goed; voet = maat(MP[vt], V[vt]); hand_ = maat(MP[hd], V[hd])
    top = bij(V, (-.01, 1.39, 0), .07); D = np.array([0, (top[1] - hy) / .51, q['schouderR'][2] / .178]); D[0] = (D[1] + D[2]) / 2
    T = {}; r = np.eye(4); r[:3, :3] = np.diag(D); r[0, 1] = lean = (top[0] + .01) / .51; r[:3, 3] = [0, hy, 0] - r[:3, :3] @ HEUP
    for b in ('bekken', 'buik', 'borst', 'sleutelL', 'sleutelR'): T[b] = r
    T['kop'] = rond(NEK, kop, nek); vn = (wat('nek') > .45) & goed; hs = [0, 2]; dik = maat(MP[vn][:, hs], V[vn][:, hs]); nm = np.array([-.02, 1.45, 0]); nq = bij(V, nm, .06); T['nek'] = rond(nm, dik, nq)
    for s, z in (('L', -1), ('R', 1)):
        S = lambda n: np.array(J[n]) * [1, 1, z]; e = lambda n: q[n + s]
        T['arm' + s + '1'] = tussen(S('schouder'), S('elleboog'), e('schouder'), e('elleboog'), X, X); T['arm' + s + '2'] = tussen(S('elleboog'), S('pols'), e('elleboog'), e('pols'), Y, Y)
        T['been' + s + '1'] = tussen(S('heup'), S('knie'), e('heup'), e('knie'), X, X); T['been' + s + '2'] = tussen(S('knie'), S('enkel'), e('knie'), e('enkel'), X, X)
        A = T['arm' + s + '2'][:3, :3]; R = as_(A @ X, A @ Y) @ as_(X, Y).T; M = np.eye(4); M[:3, :3] = R * hand_; M[:3, 3] = e('pols') - M[:3, :3] @ S('pols'); 
        for b in BOT:
            if b == 'hand' + s or b[0] == 'v' and b[1].isdigit() and b[-1] == s: T[b] = M
        for b in ('voet' + s, 'teen' + s): T[b] = rond(S('enkel') * [1, 0, 1], voet, e('enkel') * [1, 0, 1])
        q['enkel' + s] = (T['voet' + s] @ np.r_[S('enkel'), 1])[:3]; T['been' + s + '2'] = tussen(S('knie'), S('enkel'), e('knie'), e('enkel'), X, X)
    TT = np.array([T[b] for b in BOT]); M = np.einsum('nc,ncij->nij', W, TT[B]); P = np.linalg.solve(M, np.c_[V, np.ones(N)][:, :, None])[:, :3, 0]; d = P - MP; d[~goed] = d[goed][cKDTree(MP[goed]).query(MP[~goed], k=4)[1]].mean(1)
    c = np.linalg.norm(d, axis=1); y = MP[:, 1]; w = np.clip((1.435 - y) / .075, 0, 1); d *= (w * w * (3 - 2 * w))[:, None]; mx = np.abs(d).max()
    lang = lambda n, o: float(np.linalg.norm(q[n + 'R'] - q[o + 'R'])); rel = lambda v: [round(float(x), 5) for x in v - [0, hy - .88, 0]]
    uit[k] = {'n': N, 'heup': rel(q['heupR']), 'schouder': rel(q['schouderR']), 'nek': rel(nek), 'romp': [round(float(x), 4) for x in (*D, lean)], 'lang': [round(lang(*x), 5) for x in (('heup', 'knie'), ('knie', 'enkel'), ('schouder', 'elleboog'), ('elleboog', 'pols'))], 'kop': round(float(kop), 4), 'hals': rel(nq), 'dik': round(float(dik), 4), 'hand': round(float(hand_), 4), 'voet': round(float(voet), 4), 'd': {'m': float(mx), 'd': b64(np.round(d / mx * 32767).astype('<i2'))}}
    print(k, {n: v for n, v in uit[k].items() if n != 'd'}, 'afwijking mm', (np.percentile(np.linalg.norm(d, axis=1), [50, 90, 99, 100]) * 1000).round(1))
json.dump(uit, open(UIT, 'w'), separators=(',', ':'))
