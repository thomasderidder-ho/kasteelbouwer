"""python mantel_uit.py mantel.npz uit.json : de gevallen mantel klaar voor het spel: drie nettten (dichtbij, middenafstand, ver), licht uit de plooien, botten van het oude kledingstuk, een ronde speld."""
import sys,json,base64,numpy as np,bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mens_in import *
a=np.load(sys.argv[1]); V=a['v']; F=a['f'].astype(int); nrm=lambda v: v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def norm(V,F):
    n=np.zeros_like(V); f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); [np.add.at(n,F[:,i],f) for i in range(3)]; return nrm(n)
# overal buiten de tuniek blijven; bovenop de schouder extra ruimte voor de bewegende arm
t_=json.load(open('uit/tuniek.json')); q8=lambda k: np.frombuffer(base64.b64decode(t_[k]),np.uint8).reshape(-1,4); tv=np.frombuffer(base64.b64decode(t_['P']),'<i2').reshape(-1,3)*t_['m']/32767; tc=np.frombuffer(base64.b64decode(t_['c']),np.uint8); tf=np.frombuffer(base64.b64decode(t_['f']),'<u2').reshape(-1,3).astype(int)
tf=tf[(tc[tf[:,0]]!=24)&(tc[tf[:,0]]!=15)]; FX=np.tile(np.eye(4),(len(BOT),1,1))   # de tuniek met hangende armen, zoals in het spel
for n_,q in J['fix'].items(): FX[BOT.index(n_),:3,:3]=np.array(q['r']).reshape(3,3); FX[BOT.index(n_),:3,3]=q['t']
A4=np.einsum('ij,ijkl->ikl',q8('W')/255.,FX[q8('B')]); tv=np.einsum('ijk,ik->ij',A4[:,:3,:3],tv)+A4[:,:3,3]; tn=norm(tv,tf); bt_=BVHTree.FromPolygons(tv.tolist(),tf.tolist()); g_=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); buur=[None]
import scipy.sparse as sp
from scipy.spatial import cKDTree
e_=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); A_=sp.coo_matrix((np.ones(2*len(e_)),(np.r_[e_[:,0],e_[:,1]],np.r_[e_[:,1],e_[:,0]])),(len(V),)*2).tocsr(); A_.data[:]=1; gd=np.asarray(A_.sum(1))
q_=np.abs(tv[:,2])<.1; TS=np.sign((tn[q_]*(tv[q_]-[0,0,0]))[:,0].sum()); print('buiten',TS)
for ronde in range(6):
    D=np.zeros_like(V)
    for i in np.where((V[:,1]>.95)&(np.abs(V[:,2])<.40))[0]:
        loc,_,j,_=bt_.find_nearest(Vector(V[i]),.05)
        if loc is None: continue
        n_=TS*nrm(tn[tf[j]].mean(0)); d=(V[i]-np.array(loc))@n_; wil=.008
        if d<wil: D[i]=n_*(wil-d)
    # wat vlak boven een opgeschoven laag ligt, schuift evenveel mee: anders vallen twee lagen samen
    if ronde<3:
        D0=D.copy(); K_=cKDTree(V); ii=np.where(np.linalg.norm(D0,axis=1)>1e-5)[0]
        for i,b_ in zip(ii,K_.query_ball_point(V[ii],.022)):
            m_=np.linalg.norm(D[b_],axis=1)<np.linalg.norm(D0[i]); D[np.array(b_)[m_]]=D0[i]
    for _ in range(3): D=np.where(np.linalg.norm(D,axis=1,keepdims=True)>np.linalg.norm(A_@D/gd,axis=1,keepdims=True),D,A_@D/gd)
    V=V+D
V[:,0]-=0*np.exp(-((V[:,1]-1.09)/.12)**2)*g_(.11,.19,np.abs(V[:,2]))*(1-g_(-.08,.0,V[:,0]))   # ruimte voor de elleboog die naar achter zwaait
N=norm(V,F)
if (N*(V-[0,1.2,0]))[:,[0,2]].sum()<0: F=F[:,::-1]; N=-N
hoog=BVHTree.FromPolygons(V.tolist(),F.tolist()); vast=BVHTree.FromPolygons(a['bv'].tolist(),a['bf'].tolist())
def dec(doel):
    me=bpy.data.meshes.new('m'); me.from_pydata(V.tolist(),[],F.tolist()); o=bpy.data.objects.new('m',me); bpy.context.scene.collection.objects.link(o); m=o.modifiers.new('d','DECIMATE'); m.ratio=doel/len(F); e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); return np.array([q.co[:] for q in e.vertices]),np.array([t.vertices[:] for t in e.loop_triangles])
r=np.random.default_rng(1); RI=nrm(r.normal(size=(48,3)))
def stuk(doel):
    v,f=dec(doel); n=np.zeros_like(v); ao=np.zeros(len(v))
    for i,p in enumerate(v):
        loc,_,j,_=hoog.find_nearest(Vector(p)); q=1/(np.linalg.norm(V[F[j]]-np.array(loc),axis=1)+1e-4); n[i]=nrm(q@N[F[j]]); s=w=0
        for d in RI:
            c=d@n[i]; d=d if c>0 else -d; c=abs(c); w+=c; h=hoog.ray_cast(Vector(p+n[i]*.005),Vector(d),.25); s+=c*(1 if h[0] is None else (h[3]/.25)**.7*.8)
        ao[i]=np.clip(s/w,.4,1)**1.7
    return v,n,ao,f,np.full(len(v),19)
def speld(K):   # ronde bronzen speld onder de hals
    vr=V[(np.abs(V[:,2])<.03)&(V[:,0]>.05)&(V[:,1]<1.40)]; vr=V[(np.abs(V[:,2])<.012)&(V[:,0]>.05)&(np.abs(V[:,1]-1.375)<.012)]; m=np.array([vr[:,0].max()+.001,1.375,0.]); print('speld',m); as_=nrm(np.array([.93,.36,0])); u=np.array([0,0,1.]); w=np.cross(as_,u); v,n,f=[m+as_*.010],[as_],[]
    for q,(R,h,nn) in enumerate([(.007,.009,.2),(.012,.007,.5),(.0155,.002,1.),(.014,-.010,1.)]):
        for i in range(K): t=2*np.pi*i/K; d=u*np.cos(t)+w*np.sin(t); v.append(m+d*R+as_*h); n.append(nrm(as_*(1-nn)+d*nn))
    for i in range(K):
        k=(i+1)%K; f.append([0,1+i,1+k])
        for q in range(3): A_,B_=1+q*K,1+(q+1)*K; f+=[[A_+i,B_+i,B_+k],[A_+i,B_+k,A_+k]]
    return np.array(v),np.array(n),np.full(len(v),.9),np.array(f),np.full(len(v),23)
T=DEEL['mantel']; bt=BVHTree.FromPolygons(P.tolist(),T.tolist()); al=[]; ff=[[],[]]; o=0
for l,L in enumerate([[stuk(6200),speld(12)],[stuk(1100),speld(6)]]):
    for s in L: ff[l].append(s[3]+o); o+=len(s[0]); al.append(s)
X,Nn,ao,c=[np.concatenate([s[i] for s in al]) for i in (0,1,2,4)]; I=np.zeros((len(X),3),int); G=np.zeros((len(X),3)); Bn=np.zeros((len(X),4),np.uint8); Wn=np.zeros((len(X),4),np.uint8)
for i,p in enumerate(X):
    loc,_,j,_=bt.find_nearest(Vector(p)); t=T[j]; q=1/(np.linalg.norm(P[t]-np.array(loc),axis=1)+1e-4); q/=q.sum(); I[i]=t; G[i]=q; d={}
    for a_ in range(3):
        ww=W[t[a_]]/max(1,W[t[a_]].sum())
        for b_ in range(4): d[int(B[t[a_],b_])]=d.get(int(B[t[a_],b_]),0)+ww[b_]*q[a_]
    hs=lambda a,b,x: float(g_(a,b,x)); y=p[1]; sl='sleutelR' if p[2]>0 else 'sleutelL'; zw=hs(.03,.17,abs(p[2]))*hs(1.15,1.36,y); o=hs(1.22,.86,y); be=hs(.92,.62,y)*.30; L_=hs(-.12,.12,p[2]); d={BOT.index(sl):zw,BOT.index('borst'):(1-zw)*(1-o)+(1-o)*0,BOT.index('bekken'):(1-zw)*o*(1-be),BOT.index('beenR1'):(1-zw)*o*be*L_,BOT.index('beenL1'):(1-zw)*o*be*(1-L_)}
    k=sorted(d.items(),key=lambda e:-e[1])[:4]; s=sum(e[1] for e in k); w=[round(e[1]/s*255) for e in k]; w[0]+=255-sum(w); Bn[i,:len(k)]=[e[0] for e in k]; Wn[i,:len(k)]=w
# dik of dun, smal of breed: bovenaan volgt de mantel het lijf, zoals de tuniek
T2=DEEL['romp']; b2=BVHTree.FromPolygons(P.tolist(),T2.tolist())
for i in np.where(X[:,1]>1.05)[0]: loc,_,j,_=b2.find_nearest(Vector(X[i])); t=T2[j]; q=1/(np.linalg.norm(P[t]-np.array(loc),axis=1)+1e-4); I[i]=t; G[i]=q/q.sum()
print('botten',{BOT[b_] for b_ in np.unique(Bn[Wn>0])})
b64=lambda x: base64.b64encode(np.ascontiguousarray(x).tobytes()).decode(); mx=np.abs(X).max(); i16_=lambda x: b64(np.round(x/mx*32767).astype('<i2')); vv,vn,va,vf,_=stuk(320)
J={'n':len(X),'m':float(mx),'P':i16_(X),'N':b64(np.round(Nn*127).astype(np.int8)),'a':b64(np.round(ao*255).astype(np.uint8)),'c':b64(c.astype(np.uint8)),'B':b64(Bn),'W':b64(Wn),'i':b64(I.astype('<u2')),'w':b64(np.round(G*255).astype(np.uint8)),'f':b64(np.concatenate(ff[0]).astype('<u2')),'l':b64(np.concatenate(ff[1]).astype('<u2')),
 'ver':{'P':i16_(vv),'N':b64(np.round(vn*127).astype(np.int8)),'a':b64(np.round(va*255).astype(np.uint8)),'f':b64(vf.astype('<u2'))}}
json.dump(J,open(sys.argv[2],'w')); print(len(X),sum(map(len,ff[0])),sum(map(len,ff[1])),len(vf),len(json.dumps(J))//1024,'kB ao',np.percentile(ao,[5,50,95]))
