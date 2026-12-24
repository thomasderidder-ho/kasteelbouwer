"""Lange rok van een werkjurk (vrouwen): ingerimpeld onder de gordel, valt in ronde buisplooien tot op de enkel. Uitgewerkte vorm, geen toevallige val.
Veel kleine rimpels bij de gordel lopen naar onder samen tot een tiental brede plooien; de zoom is ruim genoeg om een stap te zetten. python rokl.py uit.json"""
import sys,json,base64,numpy as np,bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.ndimage import gaussian_filter1d as gf
from mens_in import *
g=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); b64=lambda x: base64.b64encode(np.ascontiguousarray(x).tobytes()).decode(); nrm=lambda v: v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
T=json.load(open('/home/user/kasteelbouwer/kern/mens/tuniek.json')); tp=np.frombuffer(base64.b64decode(T['P']),'<i2').reshape(-1,3)*T['m']/32767; tc=np.frombuffer(base64.b64decode(T['c']),np.uint8)
CX=.012; s=tp[(tc==14)&(tp[:,1]>.93)]; hs=np.arctan2(s[:,2],s[:,0]-CX); rs=np.hypot(s[:,2],s[:,0]-CX)
def taille(h): d=np.abs(np.arctan2(np.sin(hs-h),np.cos(hs-h)))<.2; return np.percentile(rs[d],55)
H0=np.linspace(-np.pi,np.pi,73)[:-1]; W0=gf(np.array([taille(h) for h in H0]),2.5,mode='wrap'); print('taille',W0.min().round(3),W0.max().round(3))
def maak(nu,nv):
    h=np.linspace(-np.pi,np.pi,nu+1)[:-1]; q=np.linspace(0,1,nv+1)**.92; U,Q=np.meshgrid(h,q); w=np.interp(U,np.r_[H0,np.pi],np.r_[W0,W0[0]])
    c,sn=np.cos(U),np.sin(U); e=2.15; zoom=(np.abs(c/np.where(c>0,.222,.255))**e+np.abs(sn/.272)**e)**(-1/e); k=.42*g(0,.30,Q)+.58*Q; R=w*.965*(1-k)+zoom*k
    def pl(n,zaad,spr):   # plooien met onregelmatige breedte; ronde rug, smal dal
        r=np.random.default_rng(zaad); kn=np.sort(-np.pi+(np.arange(n)+r.uniform(-spr,spr,n))*2*np.pi/n); A=r.uniform(.6,1.25,n); uu=U+.05*np.sin(Q*2.6+U*2)*Q; uu=(uu-kn[0])%(2*np.pi)+kn[0]; i=np.clip(np.searchsorted(kn,uu.ravel(),side='right').reshape(uu.shape)-1,0,n-1); kk=np.r_[kn,kn[0]+2*np.pi]; t=(uu-kk[i])/(kk[i+1]-kk[i]); return (np.sin(np.pi*np.clip(t,0,1))**.72-.6)*A[i]*(kk[i+1]-kk[i])*n/(2*np.pi),i,r
    p1,i1,r1=pl(13,5,.30); p2,_,_=pl(31,8,.30); p3,_,_=pl(52,3,.32)
    st=r1.uniform(.02,.34,13)[i1]; D=.047*p1*g(st,st+.62,Q)*(.55+.45*Q)+.013*p2*g(.0,.10,Q)*(1-.62*g(.25,.9,Q))+.0065*p3*(1-g(.10,.42,Q))*g(-.02,.03,Q)
    gl=max(1.,nu/300); D=gf(D,1.15*gl,axis=1,mode='wrap'); D=gf(D,1.1,axis=0,mode='nearest'); R=R+D
    y=.988-Q; y=y+(.010*np.cos(U*2+.7)+.008*np.sin(U*3))*Q**4 - .010*(D/.03)*Q**5*.6
    return np.stack([CX+c*R,y,sn*R],-1),D
def net(X):
    nv,nu=X.shape[0]-1,X.shape[1]; V=X.reshape(-1,3); F=[]
    # omgeslagen zoom: een centimeter terug naar binnen, zo heeft de rand dikte
    c=np.array([CX,0,0]); L=X[-1]; bn=nrm((L-c)*[1,0,1]); z1=L-bn*.004-np.array([0,.004,0]); z2=L-bn*.009+np.array([0,.004,0]); z3=L-bn*.010+np.array([0,.035,0]); V=np.concatenate([V,z1,z2,z3]); r=nv+4
    for j in range(r-1):
        a=j*nu+np.arange(nu); b=j*nu+(np.arange(nu)+1)%nu; F+= [np.stack([a,b,a+nu],1),np.stack([b,b+nu,a+nu],1)]
    F=np.concatenate(F); n=np.zeros_like(V); f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); [np.add.at(n,F[:,i],f) for i in range(3)]; n=nrm(n)
    if ((V[:nu*nv]-c)*[1,0,1]*n[:nu*nv]).sum()<0: n=-n; F=F[:,::-1]
    return V,n,F
Xh,_=maak(300,40); Vh,Nh,Fh=net(Xh); Va=Vh*[1,.93,1]; boom=BVHTree.FromPolygons(Va.tolist(),Fh.tolist())
def licht(P,N,K=48,ver=.20):
    r=np.random.default_rng(1); d0=nrm(r.normal(size=(K,3))); o=np.zeros(len(P))
    for i,(p,n) in enumerate(zip(P*[1,.93,1],N)):
        w=s=0
        for d in d0:
            c=d@n; d=d if c>0 else -d; c=abs(c); w+=c; t=boom.ray_cast(Vector(p+n*.004),Vector(d),ver); s+=c*(1 if t[0] is None else (t[3]/ver)**.7*.8)
        o[i]=s/w
    return o
al={k:[] for k in 'PNaiw'}; ff=[]; o=0
B_=BVHTree.FromPolygons(P.tolist(),DEEL['rok'].tolist()); R_=DEEL['rok']
for nu,nv in ((230,24),(84,8)):
    X,D=maak(nu,nv); v,n,f=net(X); dal=np.r_[g(-.022,.016,D).ravel(),np.full(3*nu,.35)]; a=licht(v,n)*(.42+.58*dal); a[-2*nu:]=.35; I=np.zeros((len(v),3),int); G=np.zeros((len(v),3))
    for i,p in enumerate(v):
        loc,_,j,_=B_.find_nearest(Vector(p)); t=R_[j]; A=P[t]; q=np.linalg.lstsq(np.vstack([A.T,[1,1,1]]),np.append(np.array(loc),1),rcond=None)[0]; q=np.clip(q,0,1); I[i]=t; G[i]=q/q.sum()
    ff.append(f+o); o+=len(v); [al[k].append(x) for k,x in zip('PNaiw',(v,n,a,I,G))]; print(len(v),len(f),'licht',np.percentile(a,[2,20,50,90]).round(2))
X,N_,a,I,G=[np.concatenate(al[k]) for k in 'PNaiw']; Bn=np.zeros((len(X),4),np.uint8); Wn=np.zeros((len(X),4),np.uint8)
for i in range(len(X)):
    d={}
    for j in range(3):
        ww=W[I[i,j]]/max(1,W[I[i,j]].sum())
        for q in range(4): k_=int(B[I[i,j],q]); d[k_]=d.get(k_,0)+ww[q]*G[i,j]
    k=sorted(d.items(),key=lambda e:-e[1])[:4]; s_=sum(e[1] for e in k); w=[round(e[1]/s_*255) for e in k]; w[0]+=255-sum(w); Bn[i,:len(k)]=[e[0] for e in k]; Wn[i,:len(k)]=w
mx=np.abs(X).max(); a=(a-a.min())/(np.percentile(a,96)-a.min()); J={'n':len(X),'m':float(mx),'P':b64(np.round(X/mx*32767).astype('<i2')),'N':b64(np.round(N_*127).astype(np.int8)),'a':b64(np.round(np.clip(.40+.6*a,.40,1)*255).astype(np.uint8)),'c':b64(np.full(len(X),14,np.uint8)),'B':b64(Bn),'W':b64(Wn),'i':b64(I.astype('<u2')),'w':b64(np.round(G*255).astype(np.uint8)),'f':b64(ff[0].astype('<u2')),'l':b64(ff[1].astype('<u2'))}
json.dump(J,open(sys.argv[1],'w')); print(len(json.dumps(J))//1024,'kB',X.min(0).round(2),X.max(0).round(2))
