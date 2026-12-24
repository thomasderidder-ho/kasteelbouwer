"""De gevallen tuniek (lap.py) klaarmaken voor het spel: minder driehoeken, vaste plooien in de mouw, licht uit de hoeken, botten en lichaamsvormen van het oude kledingstuk, gordel met los eind en onderhemd.
python kleed.py tuniek.npz uit.json"""
import sys,json,base64,numpy as np,bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mens_in import *
a=np.load(sys.argv[1]); V=a['v']; F=a['f']; nrm=lambda v: v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9); glad=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def norm(V,F):
    n=np.zeros_like(V); f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); [np.add.at(n,F[:,i],f) for i in range(3)]; return nrm(n)
S_,E_,P_=[np.array(q) for q in ((0,1.358,.17),(-.002,1.139,.361),(.182,1.019,.489))]
# buitenkant buiten
N=norm(V,F); 
if (N[:,1]*(V[:,1]-1.35))[(V[:,1]>1.40)].mean()<0: F=F[:,::-1]; N=-N
# eerst verfijnen, dan de opgeschoven plooien van de mouw
def verfijn(V,F):
    e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u,inv=np.unique(e,axis=0,return_inverse=True); inv=inv.ravel(); m=len(V)+inv.reshape(3,-1).T; W=np.concatenate([V,(V[u[:,0]]+V[u[:,1]])/2]); return W,np.concatenate([np.stack([F[:,0],m[:,0],m[:,2]],1),np.stack([F[:,1],m[:,1],m[:,0]],1),np.stack([F[:,2],m[:,2],m[:,1]],1),m])
V,F=verfijn(V,F); N=norm(V,F)
h=V.copy(); h[:,2]=np.abs(h[:,2]); zij=np.sign(V[:,2]); u=nrm(P_-E_); u1=nrm(E_-S_); lo=np.linalg.norm(P_-E_); la=np.linalg.norm(E_-S_)
t2=(h-E_)@u; t1=(h-S_)@u1; as_=S_+np.clip(t1,0,la)[:,None]*u1; as2=E_+np.clip(t2,0,None)[:,None]*u; op=t2>0; r=nrm(h-np.where(op[:,None],as2,as_)); bu=nrm(np.cross(u1,u)); bin_=nrm(u-u1); fi=np.arctan2(r@bu,r@bin_)
arm=glad(.23,.28,h[:,2]); s=np.where(op,la+t2,t1)
rng=np.random.default_rng(4); ring=lambda s,fi,z,st: sum(np.maximum(0,1-np.abs((s-c-b*np.sin(fi*k+f+z)-d*(fi/3.14)**2*.5)/w))**1.5*(.45+.55*np.cos(fi-f2-z*.7))*g for c,b,k,f,d,w,f2,g in st)
st=[(c,rng.uniform(.004,.010),rng.integers(1,3),rng.uniform(0,6),rng.uniform(-.02,.02),rng.uniform(.010,.016),rng.uniform(-1.2,1.2),g) for c,g in zip(list(la+np.linspace(.055,lo-.035,8)+rng.uniform(-.006,.006,8)),[.5,.7,.8,1,1,1,.9,.7])]
el=[(la+c,.004,1,f,.09*np.sign(c+.001),.013,0,.9) for c,f in [(-.035,.3),(-.012,1.),(.012,2.),(.036,.6)]]
bo=[(la*c,.010,1,f,.05,.018,f2,.45) for c,f,f2 in [(.45,1,.6),(.62,3,-.8),(.78,2,.4)]]
rand=np.minimum(1,glad(la+lo+.0,la+lo-.03,s)+.15); d=arm*(ring(s,fi,zij,st)*.0065*rand+ring(s,fi,zij,el)*.0065*glad(2.4,1.,np.abs(fi))+ring(s,fi,zij,bo)*.005)
V=V+N*d[:,None]; Nh=norm(V,F)
# de hals ligt op de schouders: naar het echte lijf trekken, uitlopend over zeven centimeter
_e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); _u,_c=np.unique(_e,axis=0,return_counts=True); rd=np.unique(_u[_c==1]); rd=rd[(V[rd,1]>1.27)]
from scipy.spatial import cKDTree
af=cKDTree(V[rd]).query(V)[0]; T_=np.concatenate([DEEL['romp'],DEEL['kop'][(P[DEEL['kop']][:,:,1].max(1)<1.53)]]); vl=norm(P,T_); hb=BVHTree.FromPolygons(P.tolist(),T_.tolist())
for i in np.where((af<.07)&(V[:,1]>1.25))[0]:
    loc,_,j,_=hb.find_nearest(Vector(V[i])); loc=np.array(loc); n_=nrm(vl[T_[j]].mean(0)); n_=n_ if n_@(loc-np.array([-.01,1.25,0]))>0 else -n_; d_=(V[i]-loc)@n_; k_=1-glad(0,.07,af[i]); V[i]-=(V[i]-(loc+n_*np.clip(d_,.008,.012)))*k_
# de schouders volgen het lijf: ruim onder de oksel, maar bovenop ligt de stof aan
T2=np.concatenate([DEEL['romp'],DEEL['mouw']]); v2=norm(P,T2); h2=BVHTree.FromPolygons(P.tolist(),T2.tolist()); az=np.abs(V[:,2]); ks=glad(.115,.165,az)*(1-glad(.24,.30,az))*glad(1.22,1.33,V[:,1])
for i in np.where(ks>.01)[0]:
    loc,_,j,_=h2.find_nearest(Vector(V[i])); loc=np.array(loc); n_=nrm(v2[T2[j]].mean(0)); n_=n_ if n_@(loc-np.array([0,1.2,np.sign(V[i,2])*.12]))>0 else -n_; d_=(V[i]-loc)@n_; V[i]-=n_*max(0,d_-.003)*ks[i]*.9
from scipy.sparse import coo_matrix
_A=coo_matrix((np.ones(2*len(_u)),(np.r_[_u[:,0],_u[:,1]],np.r_[_u[:,1],_u[:,0]])),(len(V),)*2).tocsr(); _g=np.asarray(_A.sum(1)); _m=(1-glad(.03,.06,af))*(V[:,1]>1.24); _m[rd]*=.5
for _ in range(14): V+=_m[:,None]*.6*(_A@V/_g-V)
Nh=norm(V,F)
# minder driehoeken
def dec(V,F,doel):
    me=bpy.data.meshes.new('m'); me.from_pydata(V.tolist(),[],F.tolist()); o=bpy.data.objects.new('m',me); bpy.context.scene.collection.objects.link(o); m=o.modifiers.new('d','DECIMATE'); m.ratio=doel/len(F); e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); v=np.array([q.co[:] for q in e.vertices]); f=np.array([t.vertices[:] for t in e.loop_triangles]); return v,f
hoog=BVHTree.FromPolygons(V.tolist(),F.tolist()); L0=dec(V,F,11500); L1=dec(V,F,2300)
def licht(P,N,K=40,ver=.22):
    r=np.random.default_rng(1); q=nrm(r.normal(size=(K,3))); o=np.zeros(len(P))
    for i,(p,n) in enumerate(zip(P,N)):
        w=0; s=0
        for d in q:
            c=d@n; d=d if c>0 else -d; c=abs(c); w+=c; hit=hoog.ray_cast(Vector(p+n*.004),Vector(d),ver); s+=c*(1 if hit[0] is None else (hit[3]/ver)**.7*.8)
        o[i]=s/w
    return o
def vol(V0,F0):
    T=V[F]; fn=nrm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0])); n=np.zeros_like(V0)
    for i,p in enumerate(V0):
        loc,_,j,_=hoog.find_nearest(Vector(p)); t=T[j]; q=np.linalg.lstsq(np.vstack([t.T,[1,1,1]]),np.append(np.array(loc),1),rcond=None)[0]; n[i]=q@Nh[F[j]]
    n=nrm(n); return n,licht(V0,n)
stuk=[]  # (P,N,ao,F,code)
LEN=.506; GY=1.000
for (v,f) in (L0,L1):
    n,ao=vol(v,f); c=v[f].mean(1); code=np.where(c[:,1]<GY,14,np.where((np.abs(c[:,2])>.215)&(c[:,1]>.95),11,10)); code=np.where((np.abs(c[:,2])>.24)&(c[:,1]<1.02)&(((np.stack([c[:,0],c[:,1],np.abs(c[:,2])],1)-E_)@u)>.05),11,code)
    vv,ff=[],[]; mp={}
    for t,k in zip(f,code):
        r=[]
        for i in t:
            if (i,k) not in mp: mp[(i,k)]=len(vv); vv.append((i,k))
            r.append(mp[(i,k)])
        ff.append(r)
    vv=np.array(vv); stuk.append((v[vv[:,0]],n[vv[:,0]],ao[vv[:,0]],np.array(ff),vv[:,1])); print('driehoeken',len(f),'punten',len(vv))
# gordel: riem rond de taille, over de stof; een lus eromheen, het eind hangt over de rok
romp_=F[(np.abs(V[F][:,:,2]).max(1)<.215)&(V[F][:,:,1].max(1)<1.2)]; LIJF=BVHTree.FromPolygons(V.tolist(),romp_.tolist())
def straal(y,h):
    d=np.array([np.cos(h),0,np.sin(h)]); o=np.array([.022,y,0]); q=LIJF.ray_cast(Vector(o+d*.5),Vector(-d),.5); return .5-q[3] if q[0] else .13
def riem(baan,br,dik,seg):  # baan: punten (P,buiten,dwars)
    V_,F_=[],[]
    for (p,b,w,bw) in baan:
        for (x,y) in ((-1,.35),(-.9,1),(0,1.12),(.9,1),(1,.35),(.9,-.5),(-.9,-.5)): V_.append(p+w*x*bw/2+b*y*dik)
    K=7
    for i in range(len(baan)-1):
        for j in range(K): a_,b_,c_,d_=i*K+j,i*K+(j+1)%K,(i+1)*K+(j+1)%K,(i+1)*K+j; F_+=[[a_,d_,b_],[b_,d_,c_]]
    for e in (0,len(baan)-1): F_+=[[e*K,e*K+j,e*K+j+1] if e==0 else [e*K,e*K+j+1,e*K+j] for j in range(1,K-1)]
    return np.array(V_),np.array(F_)
def gordel(M,kl):
    H=np.linspace(0,2*np.pi,M+1); ys=lambda h: 1.004+.006*np.sin(h+.6)-.005*np.cos(h*2); R=np.array([max(straal(ys(h)+q,h) for q in (-.012,0,.012)) for h in H]); R=np.stack([np.roll(R[:-1],k) for k in (-1,0,1)]).max(0); R=np.convolve(np.r_[R[-1],R,R[0]],[.25,.5,.25],'valid'); R=np.r_[R,R[0]]
    p=lambda h,r,y: np.array([.022+np.cos(h)*r,y,np.sin(h)*r]); bn=[(p(h,r+.002,ys(h)),np.array([np.cos(h),0,np.sin(h)]),np.array([0,1.,0]),.030) for h,r in zip(H,R)]; uit=[riem(bn,0,.0035,0)]
    h0=.33; rh=lambda h: np.interp(h%(2*np.pi),H,R); b0=np.array([np.cos(h0),0,np.sin(h0)]); dw=np.array([-np.sin(h0),0,np.cos(h0)]); q=np.linspace(0,2*np.pi,(12 if kl else 6)+1)[:-1]
    # de lus: het eind slaat over de riem en komt er onderdoor
    lus=[(p(h0,rh(h0)+.0045+.0065*np.cos(t)+.001,ys(h0)+.021*np.sin(t)),nrm(b0*np.cos(t)*.6+np.array([0,1.,0])*np.sin(t)),dw,.024) for t in np.r_[q,q[:1]]]; uit.append(riem(lus,0,.003,0))
    n_=14 if kl else 5; ei=[]
    for i,t in enumerate(np.linspace(0,1,n_)): y=.992-.235*t; h=h0+.05*np.sin(t*2.6)+.05*t; ei.append([h,y,max(straal(y+k,h+g) for k in (-.01,.01) for g in (-.06,0,.06))])
    rr=np.array([e[2] for e in ei]); rr=np.maximum.accumulate(rr); rr[0]=rh(h0)+.012
    ei=[(p(h,r+.004,y),nrm(np.array([np.cos(h),.12,np.sin(h)])),nrm(np.array([-np.sin(h),.10,np.cos(h)])),.024*(1 if i<n_-1 else .45)) for i,((h,y,_),r) in enumerate(zip(ei,rr))]; uit.append(riem(ei,0,.0028,0))
    V_,F_=[],[]; o=0
    for v,f in uit: V_.append(v); F_.append(f+o); o+=len(v)
    v,f=np.concatenate(V_),np.concatenate(F_); nn=norm(v,f); return v,nn,np.clip(licht(v,nn,24,.08)*1.05,0,1),f,np.full(len(v),15)
gs=[gordel(72,1),gordel(26,0)]
# buitenkant van de gordel controleren
for i,g in enumerate(gs):
    c=g[0]-np.array([.022,1.,0]); c[:,1]=0
    if (g[1]*c).sum()<0: gs[i]=(g[0],-g[1],g[2],g[3][:,::-1],g[4])
# onderhemd: de bovenrand van het oude lijfje, iets naar binnen
R=DEEL['romp']; cr=P[R].mean(1); R=R[(cr[:,1]>1.27)&(cr[:,1]<1.432)&(np.abs(cr[:,2])<.047)&(cr[:,0]>.0)]; g=np.unique(R); m=-np.ones(len(P),int); m[g]=np.arange(len(g)); on=norm(P,DEEL['romp'])[g]; ov=P[g]
if (on[:,0]*ov[:,0]).sum()<0: on=-on
hs=np.array([hoog.find_nearest(Vector(p))[3] for p in ov]); ov=ov-on*.013; ov[:,1]-=.03*glad(.018,.045,np.abs(ov[:,2])); ov[:,0]-=.012*glad(.018,.045,np.abs(ov[:,2])); hemd=(ov,on,np.full(len(g),.75),m[R],np.full(len(g),24))
# botten en vormen: van de dichtste driehoek van het oude kledingstuk
def bind(v,code,nr):
    delen={10:['romp','mouw'],11:['romp','mouw'],14:['rok'],15:['gordel','rok'],24:['romp']}[nr]; T=np.concatenate([DEEL[k] for k in delen]); PP=P.copy()
    if nr==14 or nr==15: x=v.copy(); x[:,1]=np.where(x[:,1]<.988,.988-(.988-x[:,1])/LEN,x[:,1]); 
    else: x=v
    b=BVHTree.FromPolygons(PP.tolist(),T.tolist()); ix=np.zeros((len(v),3),int); w=np.zeros((len(v),3))
    for i,p in enumerate(x):
        loc,_,j,_=b.find_nearest(Vector(p)); t=T[j]; A_=PP[t]; e0,e1,e2=A_[1]-A_[0],A_[2]-A_[0],np.array(loc)-A_[0]; M=np.array([[e0@e0,e0@e1],[e0@e1,e1@e1]]); q=np.linalg.lstsq(M,np.array([e2@e0,e2@e1]),rcond=None)[0]; q=np.clip(np.array([1-q.sum(),*q]),0,1); ix[i]=t; w[i]=q/q.sum()
    return ix,w,x
# botten van lijf en mouwen: eerst overnemen, dan over de stof uitsmeren zodat schouder en oksel niet scheuren
from scipy.sparse import coo_matrix
bov=np.unique(F[(V[F][:,:,1].min(1)>.90)]); bm=-np.ones(len(V),int); bm[bov]=np.arange(len(bov)); VB=V[bov]; Fb=bm[F[(bm[F]>=0).all(1)]]
T_=np.concatenate([DEEL['romp'],DEEL['mouw']]); bb=BVHTree.FromPolygons(P.tolist(),T_.tolist()); WD=np.zeros((len(VB),len(BOT)))
WO=np.zeros((len(P),len(BOT))); [np.add.at(WO,(np.arange(len(P)),B[:,q]),W[:,q]/255.) for q in range(4)]
for i,p in enumerate(VB): loc,_,j,_=bb.find_nearest(Vector(p)); d=np.linalg.norm(P[T_[j]]-np.array(loc),axis=1); k=1/(d+1e-4); WD[i]=(k/k.sum())@WO[T_[j]]
e_=np.concatenate([Fb[:,[0,1]],Fb[:,[1,2]],Fb[:,[2,0]]]); e_=np.concatenate([e_,e_[:,::-1]]); A_=coo_matrix((np.ones(len(e_)),(e_[:,0],e_[:,1])),(len(VB),)*2).tocsr(); A_.data[:]=1; A_=coo_matrix((1/np.asarray(A_.sum(1)).ravel(),(range(len(VB)),range(len(VB))))).tocsr()@A_
vrij=(glad(.075,.135,np.abs(VB[:,2]))*glad(1.02,1.10,VB[:,1])*(1-glad(.30,.34,np.abs(VB[:,2]))))[:,None]
for _ in range(45): WD+=vrij*.8*(A_@WD-WD)
WB=BVHTree.FromPolygons(VB.tolist(),Fb.tolist())
# omgezoomde halsrand: een dun koord van stof langs hals en split
be=_u[_c==1]; bur={}; [bur.setdefault(a_,[]).append(b_) or bur.setdefault(b_,[]).append(a_) for a_,b_ in be]
def lus(st_):
    lp=[st_]; vo=-1
    while True:
        k=[q for q in bur[lp[-1]] if q!=vo]; vo=lp[-1]
        if not k or k[0]==st_ or len(lp)>8000: return lp
        lp.append(k[0])
def zoom(M,K,lp,code=10,dk=1.):
    p=V[lp]; [exec('p=(np.roll(p,1,0)+2*p+np.roll(p,-1,0))/4') for _ in ()]; 
    for _ in range(6): p=(np.roll(p,1,0)+2*p+np.roll(p,-1,0))/4
    n=Nh[lp]; L=np.r_[0,np.cumsum(np.linalg.norm(np.roll(p,-1,0)-p,axis=1))]; q=np.linspace(0,L[-1],M+1)[:-1]; pc=np.r_[p,p[:1]]; nc=np.r_[n,n[:1]]; p=np.stack([np.interp(q,L,pc[:,a]) for a in range(3)],1); n=nrm(np.stack([np.interp(q,L,nc[:,a]) for a in range(3)],1)); t=nrm(np.roll(p,-1,0)-np.roll(p,1,0)); b=nrm(np.cross(t,n)); v_,f_=[],[]
    for i in range(M):
        for k in range(K): a=2*np.pi*k/K; v_.append(p[i]+n[i]*(.0028*dk*np.sin(a)+.0005)+b[i]*.0046*dk*np.cos(a))
    for i in range(M):
        for k in range(K): a,b_,c_,d_=i*K+k,i*K+(k+1)%K,((i+1)%M)*K+(k+1)%K,((i+1)%M)*K+k; f_+=[[a,b_,c_],[a,c_,d_]]
    v_,f_=np.array(v_),np.array(f_); nn=norm(v_,f_); 
    if ((v_-np.repeat(p,K,0))*nn).sum()<0: nn=-nn; f_=f_[:,::-1]
    return v_,nn,np.full(len(v_),.86),f_,np.full(len(v_),code)
rp=np.unique(be); kies=lambda m: lus(rp[m(V[rp])][0]); l_hals=kies(lambda q:q[:,1]>1.36); l_rok=kies(lambda q:q[:,1]<.55); l_pol=[kies(lambda q:(q[:,2]*s>.4)&(q[:,1]>.8)) for s in (-1,1)]
def bijeen(L):
    o=0; F_=[]
    for q in L: F_.append(q[3]+o); o+=len(q[0])
    return tuple(np.concatenate([q[i] for q in L]) if i!=3 else np.concatenate(F_) for i in range(5))
zs=[bijeen([zoom(110,6,l_hals,10,.8),zoom(120,5,l_rok,14,.8),*[zoom(34,5,q,11,.9) for q in l_pol]]),bijeen([zoom(40,4,l_hals),zoom(44,3,l_rok,14,.8)])]
bw,ff=[],[[],[]]; o=0; al={k:[] for k in 'PNaciw'}
hemd1=hemd
def voeg(st,lod):
    global o
    v,n,ao,f,c=st; X=v.copy(); I=np.zeros((len(v),3),int); G=np.zeros((len(v),3))
    for k in np.unique(c): s=c==k; I[s],G[s],X[s]=bind(v[s],c,int(k))
    # het losse eind van de riem hangt: enkel punten onder de riem schalen mee met de rok
    al['P'].append(X); al['N'].append(n); al['a'].append(ao); al['c'].append(c); al['i'].append(I); al['w'].append(G); ff_=f+o; o+=len(v); return ff_
for l in (0,1): ff[l]=[voeg(stuk[l],l),voeg(gs[l],l),voeg(zs[l],l)]
hf=voeg(hemd,0); [q.append(hf) for q in ff]
X,Nn,ao,c,I,G=[np.concatenate(al[k]) for k in 'PNaciw']
# de 4 zwaarste botten
Bn=np.zeros((len(X),4),np.uint8); Wn=np.zeros((len(X),4),np.uint8)
for i in range(len(X)):
    d={}
    if c[i] in (10,11):
        loc,_,j,_=WB.find_nearest(Vector(X[i])); q_=1/(np.linalg.norm(VB[Fb[j]]-np.array(loc),axis=1)+1e-4); w_=(q_/q_.sum())@WD[Fb[j]]; k=np.argsort(-w_)[:4]; w=np.round(w_[k]/w_[k].sum()*255).astype(int); w[0]+=255-w.sum(); Bn[i]=k; Wn[i]=w; continue
    for j in range(3):
        ww=W[I[i,j]]/max(1,W[I[i,j]].sum())
        for q in range(4): d[int(B[I[i,j],q])]=d.get(int(B[I[i,j],q]),0)+ww[q]*G[i,j]
    k=sorted(d.items(),key=lambda e:-e[1])[:4]; s=sum(e[1] for e in k); w=[round(e[1]/s*255) for e in k]; w[0]+=255-sum(w); Bn[i,:len(k)]=[e[0] for e in k]; Wn[i,:len(k)]=w
b64=lambda x: base64.b64encode(np.ascontiguousarray(x).tobytes()).decode(); mx=np.abs(X).max()
J={'n':len(X),'m':float(mx),'P':b64(np.round(X/mx*32767).astype('<i2')),'N':b64(np.round(Nn*127).astype(np.int8)),'a':b64(np.round(np.clip(ao,0.45,1)**1.6*255).astype(np.uint8)),'c':b64(c.astype(np.uint8)),'B':b64(Bn),'W':b64(Wn),'i':b64(I.astype('<u2')),'w':b64(np.round(G*255).astype(np.uint8)),'f':b64(np.concatenate(ff[0]).astype('<u2')),'l':b64(np.concatenate(ff[1]).astype('<u2'))}
json.dump(J,open(sys.argv[2],'w')); np.savez('kleed.npz',v=np.concatenate([stuk[0][0],gs[0][0]]),f=np.concatenate([stuk[0][3],gs[0][3]+len(stuk[0][0])]))
print(len(X),[sum(map(len,q)) for q in ff],len(json.dumps(J))//1024,'kB ao',np.percentile(ao,[1,20,50,90]).round(2))
