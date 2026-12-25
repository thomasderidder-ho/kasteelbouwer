"""Het blote bovenlijf en de heupen, die mens.json niet had: python torso.py <map met makehuman/data 1.1.1> uit.json lijf.npz
Leest dezelfde vrije (CC0) vormen als mens-bak.py, maar uit het Debian-pakket makehuman-data (base.npz, targets.npz), en laat mens-bak.py zelf de vormen op het geraamte leggen.
lijf.npz = het hele lijf van een man, waarop snit.py de kleren laat vallen."""
import sys,types,json,base64,os,numpy as np
from scipy.spatial import cKDTree
D,UIT,NPZ=sys.argv[1:4]; hier=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,hier); D=D.rstrip('/')+'/'
b=np.load(D+'3dobjs/base.npz',allow_pickle=False); m=types.ModuleType('mens_lees'); V=b['coord'].astype(float); F=b['fvert'].astype(int); FT=b['fuvs'].astype(int)
namen=[]; st=b['fgstr'].tobytes(); ix=b['fgidx']
for i,a in enumerate(ix): namen.append(st[a:(ix[i+1] if i+1<len(ix) else len(st))].decode().strip('\0'))
G=np.array([namen[g] for g in b['group']]); Tz=np.load(D+'targets.npz',allow_pickle=False); _c={}
def tgt(n):
    if n not in _c: A=np.zeros_like(V); i=Tz['targets/'+n+'.index']; w_=Tz['targets/'+n+'.vector']; A[i]=w_*(1e-3 if w_.dtype.kind=='i' else 1); _c[n]=A   # gehele getallen: duizendsten
    return _c[n]
W=json.load(open(D+'rigs/default_weights.mhw'))['weights']; SK=json.load(open(D+'rigs/default.mhskel'))
bron=open(hier+'/../mens_lees.py').read(); bron=bron[bron.index("M='macrodetails/'"):]; m.__dict__.update(np=np,json=json,V=V,T=b['texco'].astype(float),F=F,FT=FT,G=G,W=W,SK=SK,D=D,tgt=tgt); exec(bron,m.__dict__); sys.modules['mens_lees']=m
v=Tz['targets/macrodetails/caucasian-male-young.vector']; print('vectoren',v.dtype,np.abs(v).max())
s=open(hier+'/../mens-bak.py').read(); s=s[:s.index("# gezicht\nlr=")]; s=s.replace('import fast_simplification as fs','').replace("UIT=sys.argv[1]","UIT='/tmp'"); g={'__file__':hier+'/../mens-bak.py'}; exec(s,g)
MY,MORF,GW,BOT=g['MY'],g['MORF'],g['GW'],g['BOT']
import mens_in as M
huid=(G=='body'); Q=F[huid]; h=int(M.J['huid']); kt=cKDTree(M.P[:h]); d,_=kt.query(MY[:13380]); print('punten die al in mens.json zitten',(d<3e-4).sum(),'van',len(d))
# een vlak is er al als zijn vier hoeken alle in hetzelfde bestaande deel zitten
S={k:cKDTree(M.P[np.unique(M.DEEL[k])]) for k in('kop','hand','voet','been','arm')}
mid={k:cKDTree(M.P[M.DEEL[k]].mean(1)) for k in S}; q=MY[Q]; T1=(q[:,0]+q[:,1]+q[:,2])/3; T2=(q[:,0]+q[:,1]+q[:,3])/3; er=np.zeros(len(Q),bool)
for k in S: er|=(mid[k].query(T1)[0]<6e-4)|(mid[k].query(T2)[0]<6e-4)
c=q.mean(1); nieuw=~er&(c[:,1]<1.47)&(c[:,1]>.3); print('nieuwe vlakken',nieuw.sum()); R=Q[nieuw]; u=np.unique(R); r=-np.ones(len(V),int); r[u]=np.arange(len(u)); T3=np.concatenate([r[R][:,[0,1,2]],r[R][:,[0,2,3]]])
P=MY[u]; o=np.argsort(-GW[u],1)[:,:4]; w=np.take_along_axis(GW[u],o,1); w/=w.sum(1,keepdims=True); w=np.round(w*255).astype(int); w[:,0]+=255-w.sum(1)
dd,jj=kt.query(P); zelf=np.where(dd<4e-4,jj,65535); print('gedeeld met de rand',(zelf<65535).sum(),'van',len(u))
b64=lambda x: base64.b64encode(np.ascontiguousarray(x).tobytes()).decode(); q16=lambda a:(lambda m:{'m':float(m),'d':b64(np.round(a/m*32767).astype('<i2'))})(np.abs(a).max())
json.dump({'n':len(u),'P':q16(P),'B':b64(o.astype('u1')),'W':b64(w.astype('u1')),'f':b64(T3.astype('<u2')),'zelf':b64(zelf.astype('<u2')),'vorm':{k:q16(MORF[k][u]) for k in MORF}},open(UIT,'w'))
T=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]]); np.savez_compressed(NPZ,P=MY[:13380],F=T,GW=GW[:13380],**{'v_'+k:MORF[k][:13380] for k in MORF}); print(os.path.getsize(UIT)//1024,'kB',P.min(0).round(2),P.max(0).round(2))
