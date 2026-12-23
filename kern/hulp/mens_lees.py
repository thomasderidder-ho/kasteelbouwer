import numpy as np, json
D='/home/user/makehumancommunity/makehuman/makehuman/data/'
V=[];T=[];F=[];FT=[];G=[];g=None
for l in open(D+'3dobjs/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v': V.append([float(x) for x in p[1:4]])
    elif p[0]=='vt': T.append([float(x) for x in p[1:3]])
    elif p[0]=='g': g=p[1]
    elif p[0]=='f':
        q=[a.split('/') for a in p[1:]]; F.append([int(a[0])-1 for a in q]); FT.append([int(a[1])-1 for a in q]); G.append(g)
V=np.array(V);T=np.array(T);G=np.array(G);F=np.array(F);FT=np.array(FT)
W=json.load(open(D+'rigs/default_weights.mhw'))['weights'];SK=json.load(open(D+'rigs/default.mhskel'))
_c={}
def tgt(n):
    if n not in _c:
        A=np.zeros_like(V)
        for l in open(D+'targets/'+n+'.target'):
            p=l.split()
            if len(p)==4 and p[0][0]!='#': A[int(p[0])]=[float(x) for x in p[1:]]
        _c[n]=A
    return _c[n]
M='macrodetails/'
def pp(sex,age,sp='average',ge='average',eth='caucasian'): return [M+f'{eth}-{sex}-{age}',M+f'universal-{sex}-{age}-{sp}muscle-{ge}weight']
PERS={'mY':pp('male','young'),'fY':pp('female','young'),'mO':pp('male','old'),'fO':pp('female','old'),'mC':pp('male','child'),'fC':pp('female','child'),
 'mDik':pp('male','young',ge='max'),'mDun':pp('male','young',ge='min'),'fDik':pp('female','young',ge='max'),'fDun':pp('female','young',ge='min'),'mSpier':pp('male','young','max'),'mAfr':pp('male','young',eth='african'),'mAz':pp('male','young',eth='asian')}
def pers(n,extra=()):
    P=V.copy()
    for t in list(PERS[n])+list(extra): P+=tgt(t)
    return P
def joints(P):
    J={}
    for b,v in SK['bones'].items(): J[b]=P[SK['joints'][v['head']]].mean(0); J[b+'>']=P[SK['joints'][v['tail']]].mean(0)
    return J
