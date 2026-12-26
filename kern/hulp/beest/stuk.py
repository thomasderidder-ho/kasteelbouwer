"""Van een gevallen kledingstuk (snit.py) naar een bestand voor het spel: python stuk.py stuk.npz lijf.npz torso.json uit.json
Minder driehoeken, normalen en licht uit de hoeken van het fijne net, een omgeslagen rand, maten van het platte doek (voor weefsel, strepen en lappen), en voor elk punt de driehoek van het lijf waar het aan hangt."""
import bpy,sys,json,base64,os,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.sparse import coo_matrix
from scipy.spatial import cKDTree
import mens_in as M
a=np.load(sys.argv[1]); V,F,V0,rb=a['v'],a['f'],a['v0'],a['rand']; NAAM=str(a['naam']); LAP='uv' in a.files; UVP=a['uv'] if LAP else None; Z=np.load(sys.argv[2]); LP,LF,GW=Z['P'].astype(float),Z['F'],Z['GW']; TJ=json.load(open(sys.argv[3])); BOT=M.BOT
nrm=lambda v: v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9); glad=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); A=lambda *q: np.array(q,float)
def norm(V,F): n=np.zeros_like(V); f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); [np.add.at(n,F[:,i],f) for i in range(3)]; return nrm(n)
S_,E_,P_=A(0,1.358,.17),A(-.002,1.139,.361),A(.182,1.019,.489); u1,u2=nrm(E_-S_),nrm(P_-E_); la=np.linalg.norm(E_-S_)
# buitenkant buiten: weg van het lijf
hL=BVHTree.FromPolygons(LP.tolist(),LF.tolist()); N=norm(V,F); rnd=np.random.default_rng(2).choice(len(V),400); s=0
for i in rnd: loc,_,_,_=hL.find_nearest(Vector(V[i])); s+=(V[i]-np.array(loc))@N[i]
if s<0: F=F[:,::-1]; N=-N
# maten van het platte doek: een voorpand en een achterpand met de naad opzij, de mouw langs de arm
def plat(q):
    h=np.concatenate([q[:,:2],np.abs(q[:,2:])],1); z=np.sign(q[:,2])+(q[:,2]==0); vouw=lambda x,d: np.pi/2-np.abs(np.abs(np.arctan2(d,x))-np.pi/2)
    if 'broek' in NAAM: b=h[:,1]<.84; zc=np.where(b,.095,0); r=np.hypot(q[:,0],h[:,2]-zc); return np.stack([np.where(b,np.sign(h[:,2]-.095)*vouw(q[:,0],h[:,2]-.095)*np.maximum(r,.05)+.10,vouw(q[:,0],h[:,2])*.15)*z,q[:,1]],1),np.zeros(len(q),bool)
    mouw=(h[:,2]>.205)&(h[:,1]>.93)&(np.hypot(*(h-(S_+np.clip((h-S_)@u1,0,la)[:,None]*u1))[:,[0,1]].T)<.13)|((h-E_)@u2>.0)&(h[:,2]>.30); t1=np.clip((h-S_)@u1,0,la); t2=np.clip((h-E_)@u2,0,None); as_=np.where((t2>0)[:,None],E_+t2[:,None]*u2,S_+t1[:,None]*u1); d=h-as_; bo=nrm(np.cross(u1,A(1,0,0))); bo=bo*np.sign(bo[1]); hoek=np.arctan2(d[:,0],d@bo); r=np.linalg.norm(d,axis=1)
    R=np.hypot((q[:,0]-.012),q[:,2]); return np.stack([np.where(mouw,.17+t1+t2,vouw(q[:,0]-.012,h[:,2])*np.maximum(R,.08))*z,np.where(mouw,1.36-np.abs(hoek)*r,q[:,1])],1),mouw
# minder driehoeken
def dec(doel):
    me=bpy.data.meshes.new('m'); me.from_pydata(V.tolist(),[],F.tolist()); o=bpy.data.objects.new('m',me); bpy.context.scene.collection.objects.link(o); m=o.modifiers.new('d','DECIMATE'); m.ratio=doel/len(F); e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); return np.array([q.co[:] for q in e.vertices]),np.array([t.vertices[:] for t in e.loop_triangles])
hoog=BVHTree.FromPolygons(V.tolist(),F.tolist()); n0=len(F)
DOEL={'broek-kuit':(4800,900),'kiel-kort':(6000,1100),'deken':(8000,1500),'overgooi':(4200,800),'zeilhoek':(6000,1100),'dekenrok':(7500,1400),'broek-kort':(3600,700),'broek-wijd':(6500,1100),'hemd':(6500,1200),'kiel':(6500,1200),'hemd-groot':(7500,1300),'jas':(5200,1100),'vest':(3000,600),'lijfje':(3000,600),'jurk':(8000,1400),'jurk-op':(9000,1500)}[NAAM]
K_=nrm(np.random.default_rng(1).normal(size=(36,3)))
def licht(P,N,ver=.20):
    o=np.zeros(len(P))
    for i,(p,n) in enumerate(zip(P,N)):
        w=s=0
        for d in K_:
            c=d@n; d=d if c>0 else -d; c=abs(c); w+=c; q=p+n*.004; hit=hoog.ray_cast(Vector(q),Vector(d),ver); h2=hL.ray_cast(Vector(q),Vector(d),ver); t=min(hit[3] if hit[0] else 9,h2[3] if h2[0] else 9); s+=c*(1 if t>8 else (t/ver)**.7*.8)
        o[i]=s/w
    return o
def fijn(P):   # normaal, platte maat en rust van het fijne net op deze plaats
    n=np.zeros_like(P); r=np.zeros((len(P),2 if LAP else 3)); BR=UVP if LAP else V0
    for i,p in enumerate(P):
        loc,_,j,_=hoog.find_nearest(Vector(p)); t=V[F[j]]; q=np.linalg.lstsq(np.vstack([t.T,[1,1,1]]),np.append(np.array(loc),1),rcond=None)[0]; q=np.clip(q,0,1); q/=q.sum(); n[i]=q@N[F[j]]; r[i]=q@BR[F[j]]
    return nrm(n),r
# gewichten: van de huid, breed uitgesmeerd waar de stof los hangt
e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); eu,ec=np.unique(e,axis=0,return_counts=True); SM=coo_matrix((np.ones(2*len(eu)),(np.r_[eu[:,0],eu[:,1]],np.r_[eu[:,1],eu[:,0]])),(len(V),)*2).tocsr(); gd=np.asarray(SM.sum(1)).ravel()[:,None]
GEEN_ARM=NAAM in('dekenrok','vest','lijfje','jurk','jurk-op') or 'broek' in NAAM; mag=np.ones(len(LP),bool); arm=[i for i,b in enumerate(BOT) if b[:3]=='arm' or b[:4]=='hand' or (b[0]=='v' and b[1].isdigit())]
bh=np.zeros(len(LP)); bh=GW[:,arm].sum(1); hand=GW[:,[i for i in arm if BOT[i][:3]!='arm']].sum(1)
f_ok=(hand[LF].max(1)<.3)&((bh[LF].max(1)<.5) if GEEN_ARM else True); LT=LF[f_ok]; hB=BVHTree.FromPolygons(LP.tolist(),LT.tolist())
def hang(P,mouw):
    I=np.zeros((len(P),3),int); W=np.zeros((len(P),3))
    for i,p in enumerate(P):
        q=np.array(p); loc,_,j,_=hB.find_nearest(Vector(q)); t=LP[LT[j]]; w=np.linalg.lstsq(np.vstack([t.T,[1,1,1]]),np.append(np.array(loc),1),rcond=None)[0]; w=np.clip(w,0,1); I[i]=LT[j]; W[i]=w/w.sum()
    return I,W
I,W=hang(V,None); G=(GW[I]*W[:,:,None]).sum(1)
ROK=NAAM in('jurk','jurk-op','hemd-groot','kiel','dekenrok'); los=glad(.97,.86,V[:,1]) if ROK or NAAM=='hemd' else (glad(.93,.84,V[:,1])*glad(.66,.78,V[:,1]) if 'broek' in NAAM else 0*V[:,1])
G0=G.copy(); X=G.copy()
if LAP and NAAM!='dekenrok':   # hoe verder van de huid, hoe minder de stof die ene arm of heup volgt
    af=np.array([hB.find_nearest(Vector(p))[3] for p in V]); los=glad(.022,.09,af)*glad(1.42,1.30,V[:,1])
elif NAAM=='kiel-kort': los=glad(.96,.86,V[:,1])
for _ in range(320 if NAAM=='deken' else 200 if LAP else 260 if NAAM=='jurk' else 110 if ROK else 45 if NAAM=='hemd' else 14): X=.3*X+.7*(SM@X)/gd
G=G0+(X-G0)*los[:,None]; X=G.copy()
for _ in range(4): X=.4*X+.6*(SM@X)/gd
G=X
if NAAM=='zeilhoek':   # het zeil hangt van de schouders: wie bukt, neemt het niet mee met de dijen
    bn=[i for i,b in enumerate(BOT) if b[:4] in('been','voet','teen')]; G[:,0]+=G[:,bn].sum(1); G[:,bn]=0
kv=cKDTree(V)
# omgeslagen rand
def lussen():
    b=eu[ec==1]; nb={}
    for x,y in b: nb.setdefault(x,[]).append(y); nb.setdefault(y,[]).append(x)
    over=set(nb); uit=[]
    while over:
        s=over.pop(); L=[s]; k=s; 
        while True:
            q=[j for j in nb[k] if j in over]
            if not q: break
            k=q[0]; over.discard(k); L.append(k)
        if len(L)>12: uit.append((np.array(L),s in nb[k]))
    return uit
def zoom(stap,z,r):
    P,Fz,n_,Lt=[],[],0,[]
    for L,dicht in lussen():
        q=V[L]; nn=N[L]; q=np.concatenate([q,q[:1]]) if dicht else q; nn=np.concatenate([nn,nn[:1]]) if dicht else nn; l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; m=max(4,int(l[-1]/stap)); t=np.linspace(0,l[-1],m+1); c=np.stack([np.interp(t,l,q[:,i]) for i in range(3)],1); d=nrm(np.stack([np.interp(t,l,nn[:,i]) for i in range(3)],1)); ta=nrm(np.gradient(c,axis=0)); w=nrm(np.cross(ta,d))
        for k in range(m+1):
            for j in range(z): h=j/z*2*np.pi; P.append(c[k]+d[k]*np.cos(h)*r*.8+w[k]*np.sin(h)*r*1.5)
        for k in range(m):
            for j in range(z): p,p2=n_+k*z+j,n_+k*z+(j+1)%z; Fz+=[[p,p+z,p2],[p2,p+z,p2+z]]
        Lt+=[(h/z*.012,x) for x in t for h in range(z)]; n_=len(P)
    P,Fz=np.array(P),np.array(Fz); nz=norm(P,Fz); c=P.reshape(-1,z,3).mean(1).repeat(z,0)
    if ((P-c)*nz).sum()<0: Fz=Fz[:,::-1]; nz=-nz
    return P,Fz,nz,np.array(Lt)
al={k:[] for k in 'PNacuBWiw'}; ff=[]; o=0; r3=.0062 if NAAM=='zeilhoek' else .0040 if NAAM in('deken','dekenrok') else .0032 if NAAM in('jas','broek-wijd') else .0026 if 'jurk' in NAAM else .0019
for lod in(0,1):
    v,f=dec(DOEL[lod]); n,r=fijn(v); ao=licht(v,n); uv,mw=(r,np.zeros(len(r),bool)) if LAP else plat(r); fm=mw[f].sum(1)>1; y=v[f].mean(1)[:,1]; code=np.where(ROK&(y<.985),14,11); mp={}; vv=[]; g=[]
    for t,k,m_ in zip(f,code,fm):
        q=[]
        for i in t:
            s=(i,k,bool(m_))
            if s not in mp: mp[s]=len(vv); vv.append(s)
            q.append(mp[s])
        g.append(q)
    ix=np.array([s[0] for s in vv]); cd=np.array([s[1] for s in vv]); ms=np.array([s[2] for s in vv]); L=[(v[ix],n[ix],ao[ix],cd,None,np.array(g),r[ix],ms)]
    zP,zF,zN,zL=zoom(.011 if lod==0 else .035,6 if lod==0 else 3,r3); _,zr=fijn(zP); TOUW=NAAM=='zeilhoek'; zc=np.where(ROK&(zP[:,1]<.985),14,11)
    if TOUW: hals_=np.hypot(zr[:,0],zr[:,1])<.16; zc=np.where(hals_,11,15); zr=np.where(hals_[:,None],zr,zL)
    L.append((zP,zN,np.full(len(zP),.86),zc,None,zF,zr,None))
    fl=[]
    for (p,n_,ao_,cd_,_,f_,r_,ms_) in L:
        uv_,mw_=(r_,None) if LAP else plat(r_)
        d,j=kv.query(p,k=4); g_=1/(d+1e-4); g_/=g_.sum(1,keepdims=True); w_=(G[j]*g_[:,:,None]).sum(1); k=np.argsort(-w_,1)[:,:4]; w4=np.take_along_axis(w_,k,1); w4/=w4.sum(1,keepdims=True); w4=np.round(w4*255).astype(int); w4[:,0]+=255-w4.sum(1); i_,b_=hang(p,None)
        for key,x in zip('PNacuBWiw',(p,n_,ao_,cd_,uv_,k,w4,i_,b_)): al[key].append(x)
        fl.append(f_+o); o+=len(p)
    ff.append(np.concatenate(fl))
Q={k:np.concatenate(x) for k,x in al.items()}
# punten van het hele lijf naar hun nummer in mens.json, of 30000 + hun nummer in torso.json
b=lambda s,t: np.frombuffer(base64.b64decode(s),t); tp=b(TJ['P']['d'],'<i2').reshape(-1,3)*TJ['P']['m']/32767; d1,j1=cKDTree(M.P[:M.J['huid']]).query(LP); d2,j2=cKDTree(tp).query(LP); nr=np.where(d1<4e-4,j1,30000+j2); g=np.unique(Q['i']); print('ver van een bekend punt',(np.minimum(d1,d2)[g]>1e-3).sum())
b64=lambda x: base64.b64encode(np.ascontiguousarray(x).tobytes()).decode(); mx=np.abs(Q['P']).max(); mu=np.abs(Q['u']).max()
json.dump({'n':len(Q['P']),'m':float(mx),'mu':float(mu),'P':b64(np.round(Q['P']/mx*32767).astype('<i2')),'N':b64(np.round(Q['N']*127).astype(np.int8)),'u':b64(np.round(Q['u']/mu*32767).astype('<i2')),'a':b64(np.round(np.clip(Q['a'],.25,1)**1.5*255).astype(np.uint8)),'c':b64(Q['c'].astype(np.uint8)),'B':b64(Q['B'].astype(np.uint8)),'W':b64(Q['W'].astype(np.uint8)),'i':b64(nr[Q['i']].astype('<u2')),'w':b64(np.round(Q['w']*255).astype(np.uint8)),'f':b64(ff[0].astype('<u2')),'l':b64(ff[1].astype('<u2'))},open(sys.argv[4],'w'))
print('KLAAR',NAAM,'van',n0,'naar',[len(x) for x in ff],'punten',o,os.path.getsize(sys.argv[4])//1024,'kB ao',np.percentile(Q['a'],[5,50,95]).round(2))
