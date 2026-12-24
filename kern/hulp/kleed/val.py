"""Een tuniek één keer echt laten vallen in een zithouding, met de stofsimulatie van Blender (pip install bpy).
   python val.py <uitvoer van uitv.mjs> <uit.npz> [beeld.png]
   Het lijf zelf komt er niet aan te pas: bollen en kokers rond heup, dijen, onderbenen en buik volstaan als vorm waar de stof op valt.
   Het resultaat staat in de ruimte van het bekken in rusthouding: in het spel volstaat dus bekkenmatrix x punt, voor elke lengte. x = vooruit, y = omhoog, z = rechts, meter."""
import sys, json, struct, tempfile, os, math
import numpy as np, bpy
d = json.load(open(sys.argv[1])); P = np.array(d['P']).reshape(-1, 3); S = np.array(d['S']).reshape(-1, 2)[:, 0]; I = np.array(d['I']).reshape(-1, 3)
Bo = np.array(d['Bo']).reshape(-1, 4); G = np.array(d['G'], float).reshape(-1, 4); G /= G.sum(1, keepdims=True); K = np.array(d['beeld']).reshape(len(d['beeld']), -1, 3, 4)
LANG = float(os.environ.get('LANG_M', d['maat'][0])); NA = int(os.environ.get('NA', 50)); DIK = float(os.environ.get('DIK', 1))
buiten = (S > 13.5) & (S < 14.15); F = I[buiten[I].all(1)]
Q = P.copy(); q = .988 - Q[:, 1]; Q[:, 1] = .988 - np.where(q > 0, q * LANG, q)
nrs = np.unique(F); sleutel = np.round(P[nrs], 4); uniek, eerste, terug = np.unique(sleutel, axis=0, return_index=True, return_inverse=True); terug = terug.ravel(); stof = nrs[eerste]
naar = np.full(len(P), -1); naar[nrs] = terug; T = naar[F]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; _, h = np.unique(np.sort(T, 1), axis=0, return_index=True); T = T[h]
schaal = np.linalg.norm(K[0, 0, :, 0]); K = K.copy(); grond0 = 0.; K[:, :, :, :] /= schaal                                     # alles op de maat van het geraamte, 1,70 m
def huid(M, X, B, W): H = np.c_[X, np.ones(len(X))]; return sum(W[:, k, None] * np.einsum('nij,nj->ni', M[B[:, k]], H) for k in range(4))
rij = [huid(M, Q[stof], Bo[stof], G[stof]) for M in K] + [None] * NA
for i in range(len(K), len(rij)): rij[i] = rij[len(K) - 1]
naam = {b: i for i, b in enumerate(['bekken', 'buik', 'borst', 'kop', 'armL1', 'armL2', 'armR1', 'armR2', 'handL', 'handR', 'beenL1', 'beenL2', 'voetL', 'beenR1', 'beenR2', 'voetR'])}
def koker(a, b, ra, rb, n=20, m=10):                                   # een koker met ronde kappen
    a, b = np.array(a, float), np.array(b, float); u = (b - a) / np.linalg.norm(b - a); v = np.cross(u, [1, 0, 0] if abs(u[0]) < .8 else [0, 0, 1]); v /= np.linalg.norm(v); w = np.cross(u, v); V, R = [], []
    for c, r, s in ((a, ra, -1), (b, rb, 1)):
        for j in (range(1, m // 2 + 1) if s < 0 else range(m // 2, 0, -1)):
            t = j / (m // 2) * math.pi / 2; V += [c + u * s * r * math.cos(t) + r * math.sin(t) * (v * math.cos(x) + w * math.sin(x)) for x in np.arange(n) / n * 2 * math.pi]
    k = len(V) // n; Fk = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(k - 1) for j in range(n)]; Fk += [list(range(n))[::-1], [(k - 1) * n + j for j in range(n)]]; return np.array(V), Fk
D_ = DIK; stukken = [('bekken', *koker([-.005, .90, -.055], [-.005, .90, .055], .098 * D_, .098 * D_)), ('buik', *koker([0, .98, -.05], [0, .98, .05], .088 * D_, .088 * D_))]
for k, z in (('L', -1), ('R', 1)): stukken += [(f'been{k}1', *koker([0, .86, z * .080], [.012, .475, z * .088], .078 * D_, .052)), (f'been{k}2', *koker([.012, .475, z * .088], [-.012, .10, z * .088], .053, .036))]
VB, FB, n0 = [[] for _ in rij], [], 0
for b, V, f in stukken:
    H = np.c_[V, np.ones(len(V))]
    for i in range(len(rij)): VB[i].append(H @ K[min(i, len(K) - 1), naam[b]].T)
    FB += [[j + n0 for j in q] for q in f]; n0 += len(V)
VB = [np.concatenate(v) for v in VB]; om = lambda X: np.stack([X[:, 0], -X[:, 2], X[:, 1]], 1); terugom = lambda X: np.stack([X[:, 0], X[:, 2], -X[:, 1]], 1)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.fps = 24; sc.frame_start = 1; sc.frame_end = len(rij); tmp = tempfile.mkdtemp()
def ding(naam, V, Fx, beelden):
    m = bpy.data.meshes.new(naam); m.from_pydata(om(V).tolist(), [], [list(map(int, f)) for f in Fx]); o = bpy.data.objects.new(naam, m); sc.collection.objects.link(o)
    if beelden is not None:
        p = f'{tmp}/{naam}.pc2'
        with open(p, 'wb') as u: u.write(struct.pack('<12siiffi', b'POINTCACHE2\0', 1, len(V), 1, 1, len(beelden))); [u.write(om(b).astype('<f4').tobytes()) for b in beelden]
        c = o.modifiers.new('beweging', 'MESH_CACHE'); c.cache_format = 'PC2'; c.filepath = p; c.frame_start = 1; c.play_mode = 'SCENE'; c.interpolation = 'NONE' if hasattr(c, 'interpolation') else None
    return o
lijf = ding('lijf', VB[0], FB, VB); grond = ding('grond', np.array([[-2, 0, -2], [2, 0, -2], [2, 0, 2], [-2, 0, 2.]]), [[0, 1, 2, 3]], None)
for o in (lijf, grond): o.modifiers.new('bots', 'COLLISION'); o.collision.thickness_outer = .006; o.collision.thickness_inner = .02; o.collision.cloth_friction = 12
doek = ding('doek', rij[0], T, rij); vg = doek.vertex_groups.new(name='vast'); y = Q[stof][:, 1]
for i, h in enumerate(y): vg.add([i], float(np.clip((h - .905) / .035, 0, 1)), 'REPLACE')
c = doek.modifiers.new('stof', 'CLOTH'); s = c.settings; s.quality = 14; s.mass = .35; s.tension_stiffness = s.compression_stiffness = 22; s.shear_stiffness = 8; s.bending_stiffness = float(os.environ.get('BUIG', .6)); s.tension_damping = s.compression_damping = 12; s.shear_damping = 8; s.bending_damping = .8; s.air_damping = 2; s.vertex_group_mass = 'vast'; s.pin_stiffness = 1
k = c.collision_settings; k.collision_quality = 6; k.distance_min = .005; k.use_self_collision = True; k.self_distance_min = .004; k.self_friction = 6; c.point_cache.frame_start = 1; c.point_cache.frame_end = len(rij)
for f in range(1, len(rij) + 1): sc.frame_set(f)
dg = bpy.context.evaluated_depsgraph_get(); e = doek.evaluated_get(dg).to_mesh(); X = np.empty(len(e.vertices) * 3); e.vertices.foreach_get('co', X); X = terugom(X.reshape(-1, 3)); N = np.empty(len(e.vertices) * 3); e.vertices.foreach_get('normal', N); N = terugom(N.reshape(-1, 3))
M = K[-1, 0]; R = np.linalg.inv(M[:, :3]); np.savez(sys.argv[2], nr=nrs, p=((X - M[:, 3]) @ R.T)[terug], n=(N @ M[:, :3])[terug], lang=LANG)
print('stof', len(stof), 'vlakken', len(T), 'laagste', X[:, 1].min().round(3), 'hoogste', X[:, 1].max().round(3), 'uitgerekt', (np.linalg.norm(X[T[:, 0]] - X[T[:, 1]], axis=1) / np.linalg.norm(rij[0][T[:, 0]] - rij[0][T[:, 1]], axis=1)).round(2).max())
if len(sys.argv) > 3:                                                  # snel nakijken, zonder Blender-licht
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from mpl_toolkits.mplot3d.art3d import Poly3DCollection
    fig = plt.figure(figsize=(15, 5)); L = np.array([.4, -.5, .8]); L /= np.linalg.norm(L)
    for j, (el, az) in enumerate(((25, 20), (30, -60), (75, 0))):
        ax = fig.add_subplot(1, 3, j + 1, projection='3d')
        for V, Fx, kl in ((om(VB[-1]), FB, (.8, .55, .42)), (om(X), T.tolist(), (.62, .60, .28))):
            pol = [V[f] for f in Fx]; nn = np.array([np.cross(p[1] - p[0], p[2] - p[0]) for p in pol]); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); li = .35 + .65 * np.abs(nn @ L); ax.add_collection3d(Poly3DCollection(pol, facecolors=np.clip(np.outer(li, kl), 0, 1)))
        ax.set(xlim=(-.4, .8), ylim=(-.6, .6), zlim=(0, 1.2)); ax.view_init(el, az); ax.set_axis_off(); ax.set_box_aspect((1, 1, 1), zoom=1.9)
    plt.tight_layout(pad=0); plt.savefig(sys.argv[3], dpi=100)
