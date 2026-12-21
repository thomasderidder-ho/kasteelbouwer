"""Oplosser voor Kasteelbouwer (boetseren op een hexraster).
Zoekt met CP-SAT het kleinste aantal stenen dat alle doelen haalt, en bewijst dat het niet minder kan (status OPTIMAL).
Leest modelgegevens van tools/export.mjs op stdin. Uitvoer: JSON {status, stones, items, build:{h,gate,dug,bridge,torch,fund}, bound}.
Opties: --skip <doel-index> laat een doel weg, --time <s>, --max <stenen> legt een bovengrens op."""
import json, sys
from ortools.sat.python import cp_model

def solve(d, skip=None, time_limit=60.0, maxstones=None):
    N, MAXZ, nb, walk, flow = d['N'], d['MAXZ'], d['nb'], d['walk'], d['flow']
    terr, zone, bz, marks, inv = d['terrain'], d['zone'], d['bridgeZone'], d['marks'], d['inv']
    goals = [g for k, g in enumerate(d['goals']) if k != skip]
    m = cp_model.CpModel()
    ZERO = m.NewConstant(0)
    B = lambda name: m.NewBoolVar(name)
    river = [1 if terr[i] == 'rivier' else 0 for i in range(N)]
    o = [[(B(f"o{i}_{z}") if zone[i] else ZERO) for z in range(MAXZ)] for i in range(N)]
    gt = [(B(f"g{i}") if zone[i] else ZERO) for i in range(N)]
    fund = [(B(f"f{i}") if zone[i] and terr[i] == 'moeras' and inv.get('fundering', 0) else ZERO) for i in range(N)]
    dug = [(B(f"d{i}") if zone[i] and terr[i] != 'rots' and inv.get('gracht', 0) else ZERO) for i in range(N)]
    br = [(B(f"b{i}") if inv.get('brug', 0) and (river[i] and (bz[i] or zone[i]) or (zone[i] and terr[i] != 'rots' and inv.get('gracht', 0))) else ZERO) for i in range(N)]
    tor = [(B(f"t{i}") if zone[i] and inv.get('fakkel', 0) else ZERO) for i in range(N)]
    for i in range(N):
        if not zone[i]: continue
        for z in range(1, MAXZ): m.Add(o[i][z] <= o[i][z - 1])
        m.Add(o[i][0] >= gt[i]); m.Add(o[i][1] >= gt[i]); m.Add(o[i][2] + gt[i] <= 1)
        m.Add(o[i][0] + dug[i] <= 1); m.Add(fund[i] + dug[i] <= 1)
        if terr[i] == 'moeras': m.Add(o[i][0] <= fund[i])
        m.Add(tor[i] <= o[i][0])
    for i in range(N):
        if not river[i]: m.Add(br[i] <= dug[i])
    stones = sum(o[i][z] for i in range(N) for z in range(MAXZ))
    m.Add(stones <= inv.get('stenen', 0))
    for k, arr in (('fakkel', tor), ('brug', br), ('gracht', dug), ('fundering', fund)): m.Add(sum(arr) <= inv.get(k, 0))
    # water: gevuld als verbonden met de rivier via gegraven cellen op hetzelfde of een lager terras (exact, met afstandslabels)
    Wt = [ZERO] * N; Dw = [None] * N
    for i in range(N):
        if not river[i] and not isinstance(dug[i], int) and dug[i] is not ZERO: Wt[i] = B(f"w{i}"); Dw[i] = m.NewIntVar(0, N, f"dw{i}")
    for i in range(N):
        if Wt[i] is ZERO: continue
        m.Add(Wt[i] <= dug[i])
        fl = flow[i]
        for j in fl:
            if river[j]: m.Add(Wt[i] >= dug[i])
            elif Wt[j] is not ZERO: m.Add(Wt[i] >= dug[i] + Wt[j] - 1)
        if any(river[j] for j in fl): continue
        es = []
        for j in fl:
            if Wt[j] is ZERO: continue
            e = B(f"we{i}_{j}"); m.Add(e <= Wt[j]); m.Add(Dw[j] + 1 <= Dw[i]).OnlyEnforceIf(e); es.append(e)
        m.Add(Wt[i] <= sum(es)) if es else m.Add(Wt[i] == 0)
    sb = d['staticBlock']
    def must_block(klim):
        pI = []
        for i in range(N):
            if sb[i] or river[i]: pI.append(0); continue
            if not zone[i]: pI.append(1); continue
            v = B(f"pi{klim}_{i}")
            if klim < MAXZ: m.Add(v == 1 - o[i][klim] - Wt[i]) if Wt[i] is not ZERO else m.Add(v == 1 - o[i][klim])
            else: m.Add(v == 1 - Wt[i]) if Wt[i] is not ZERO else m.Add(v == 1)
            pI.append(v)
        r = [B(f"ri{klim}_{i}") for i in range(N)]
        for e in d['entries']: m.Add(r[e] == 1)
        for i in range(N):
            for j in walk[i]:
                if isinstance(pI[j], int):
                    if pI[j] == 1: m.Add(r[j] >= r[i])
                else: m.Add(r[j] >= r[i] + pI[j] - 1)
        for v in marks['V']: m.Add(r[v] == 0)
    def must_reach(start, limit, tag):
        pV = []
        for i in range(N):
            if sb[i]: pV.append(0); continue
            if river[i]: pV.append(br[i]); continue
            if not zone[i]: pV.append(1); continue
            v = B(f"pv{tag}_{i}")
            m.Add(v <= 1 - o[i][0] + gt[i])
            if Wt[i] is not ZERO: m.Add(v <= 1 - Wt[i] + br[i])
            pV.append(v)
        r = [B(f"rv{tag}_{i}") for i in range(N)]
        D = [m.NewIntVar(0, limit, f"dv{tag}_{i}") for i in range(N)]
        m.Add(r[start] == 1); m.Add(D[start] == 0)
        for i in range(N):
            if i == start: continue
            if isinstance(pV[i], int):
                if pV[i] == 0: m.Add(r[i] == 0); continue
            elif pV[i] is not ZERO: m.Add(r[i] <= pV[i])
            else: m.Add(r[i] == 0); continue
            es = []
            for j in walk[i]:
                e = B(f"ve{tag}_{i}_{j}"); m.Add(e <= r[j]); m.Add(D[j] + 1 <= D[i]).OnlyEnforceIf(e); es.append(e)
            m.Add(r[i] <= sum(es))
        m.AddBoolOr([r[v] for v in marks['V']])
    for g in goals:
        t = g['t']
        if t == 'indringers': must_block(g.get('klim', d['klim']))
        elif t == 'evacuatie':
            lim = g.get('stappen') or N
            for n, p in enumerate(marks['p']): must_reach(p, lim, f"{n}")
        elif t == 'storm':
            for i in range(N):
                if not zone[i]: continue
                ors = []
                for u, v in d['axes'][i]:
                    a = B(f"ax{i}_{u}"); m.Add(a <= o[u][0]); m.Add(a <= o[v][0]); m.Add(a + gt[u] <= 1); m.Add(a + gt[v] <= 1); ors.append(a)
                m.Add(gt[i] <= sum(ors)) if ors else m.Add(gt[i] == 0)
                m.Add(o[i][0] <= sum(o[j][0] for j in nb[i]))
        elif t == 'zicht':
            up = g.get('doel') == 'uitkijk'
            ray = d['towerRay'] if up else d['gateRay']
            vis = []
            for i_s, rr in ray.items():
                i = int(i_s)
                if rr is None: continue
                v = B(f"vis{i}"); m.Add(v <= (o[i][2] if up else gt[i]))
                for j, maxH in rr:
                    if maxH < MAXZ and zone[j]: m.Add(o[j][maxH] == 0).OnlyEnforceIf(v)
                vis.append(v)
            m.AddBoolOr(vis) if vis else m.AddBoolOr([ZERO])
        elif t == 'nacht':
            lc = d['lightCover']
            def lit(i): return sum(tor[j] if kind == 'fakkel' else (o[j][2]) for j, kind in lc[str(i)])
            for i in marks['L']: m.Add(lit(i) >= 1)
            for i in range(N):
                if zone[i]: m.Add(gt[i] <= lit(i))
            if g.get('poort', True) is not False or not marks['L']: m.Add(sum(gt) >= 1)
        elif t == 'gracht':
            for xm in marks['X']:
                if not any(river[j] for j in nb[xm]): m.AddBoolOr([Wt[j] for j in nb[xm] if Wt[j] is not ZERO] or [ZERO])
        elif t == 'poorten':
            m.Add(sum(gt) == g['n'])
        else: raise ValueError(t)
    items = sum(tor) + sum(br) + sum(dug) + sum(fund)
    if maxstones is not None: m.Add(stones <= maxstones)
    m.Minimize(stones * 100 + items)
    s = cp_model.CpSolver(); s.parameters.max_time_in_seconds = time_limit; s.parameters.num_workers = 4
    st = s.Solve(m)
    name = s.StatusName(st)
    if st not in (cp_model.OPTIMAL, cp_model.FEASIBLE): return {'status': name}
    val = lambda v: v if isinstance(v, int) else s.Value(v)
    build = {'h': [sum(val(o[i][z]) for z in range(MAXZ)) for i in range(N)], 'gate': [val(gt[i]) for i in range(N)],
             'dug': [val(dug[i]) for i in range(N)], 'bridge': [val(br[i]) for i in range(N)], 'torch': [val(tor[i]) for i in range(N)], 'fund': [val(fund[i]) for i in range(N)]}
    imax = sum(inv.get(k, 0) for k in ('fakkel', 'brug', 'gracht', 'fundering'))
    lb = -(-(int(s.BestObjectiveBound() + 1e-6) - imax) // 100)  # ondergrens voor het aantal stenen
    return {'status': name, 'stones': sum(build['h']), 'stoneBound': lb, 'proven': name == 'OPTIMAL' or lb >= sum(build['h']), 'items': int(sum(sum(build[k]) for k in ('dug', 'bridge', 'torch', 'fund'))),
            'bound': s.BestObjectiveBound() / 100, 'build': build, 'time': s.WallTime()}

if __name__ == '__main__':
    args = sys.argv[1:]
    skip = int(args[args.index('--skip') + 1]) if '--skip' in args else None
    tl = float(args[args.index('--time') + 1]) if '--time' in args else 60.0
    mx = int(args[args.index('--max') + 1]) if '--max' in args else None
    d = json.load(sys.stdin)
    print(json.dumps(solve(d, skip=skip, time_limit=tl, maxstones=mx)))
