"""Legt het MakeHuman-hoofd op het gemeten hoofd (ICT, neutraal). Uitkomst pas.npz: per huidpunt van MakeHuman zijn plaats op ICT (driehoek + gewichten) en het geheel van maat en ligging tussen beide."""
import numpy as np, trimesh
from scipy.spatial import cKDTree
from scipy.interpolate import RBFInterpolator
import scipy.sparse as sp, scipy.sparse.linalg as sl
from vorm import *
M=np.load('mh.npz');Q=(M['P']+M['fY'])*100;kop=M['kop'];F=Z['F'];Mn=Z['M']
A=P0[:, [2,1,0]]*[1,1,-1]                       # ICT in onze assen, cm
fk=np.isin(Mn,['M_Face','M_BackHead'])&(F<11248).all(1);f=F[fk];tri=np.concatenate([f[:,:3],f[:,[0,2,3]]]);tri=tri[(tri[:,0]!=tri[:,2])&(tri[:,1]!=tri[:,2])&(tri[:,0]!=tri[:,1])]
# gelijke punten samen
u,na=np.unique(np.round(Q,4),axis=0,return_inverse=True);na=na.ravel();ku=np.unique(na[kop]);r=-np.ones(len(u),int);r[ku]=np.arange(len(ku));X=u[ku];K=r[na[kop]];K=K[(K[:,0]!=K[:,1])&(K[:,1]!=K[:,2])&(K[:,0]!=K[:,2])]
def vind(i): return r[na[i]]
eL,eR=Q[M['oogL']],Q[M['oogR']]
def ooghoeken(E):
    c=E.mean(0);R=np.linalg.norm(E-c,axis=1).max();d=np.linalg.norm(X-c,axis=1);k=np.where((d<R*1.12)&(X[:,0]>c[0]+.1*R))[0];z=X[k,2];return k[np.argmin(np.abs(z))],k[np.argmax(np.abs(z))],k[np.argmin(np.where((np.abs(z-c[2])<.35)&(X[k,1]>c[1]+.05),X[k,1]-X[k,0]*.0,999))],k[np.argmax(np.where((np.abs(z-c[2])<.35)&(X[k,1]<c[1]-.05),X[k,1],-99))]
mid=np.where(np.abs(X[:,2])<.02)[0];tip=vind(281);mc=[i for i in(vind(443),vind(444))]
kin=mid[np.argmax(np.where((X[mid,1]>146)&(X[mid,1]<149.3),X[mid,0],-99))]
nas=mid[np.argmin(np.where((X[mid,1]>156.5)&(X[mid,1]<160)&(X[mid,0]>4),X[mid,0],99))]
Lh=ooghoeken(eL);Rh=ooghoeken(eR);iL=lambda l:LM[l]
# ICT 68: 36 buitenhoek rechts (x<0?), 39 binnen; 42 binnen, 45 buiten
def ict_oog(z): 
    a=[LM[36],LM[39],LM[37],LM[38],LM[40],LM[41]] if np.sign(A[LM[36],2])==np.sign(z) else [LM[45],LM[42],LM[43],LM[44],LM[46],LM[47]];return a
par=[]
for h,E in((Lh,eL),(Rh,eR)):
    a=ict_oog(E.mean(0)[2]);par+=[(X[h[0]],A[a[1]]),(X[h[1]],A[a[0]]),(X[h[2]],A[a[2:4]].mean(0)),(X[h[3]],A[a[4:6]].mean(0))]
s=lambda z:1 if z>0 else -1
mcZ=abs(X[mc[0],2]);mhm={1:X[np.argmin(np.linalg.norm(X-(X[mc[0]]*[1,1,0]+[0,0,mcZ]),axis=1))],-1:X[np.argmin(np.linalg.norm(X-(X[mc[0]]*[1,1,0]-[0,0,mcZ]),axis=1))]}
for l in(48,54): par.append((mhm[s(A[LM[l],2])],A[LM[l]]))
Amid=np.where((np.abs(A[:11248,2])<.02))[0];ak=Amid[np.argmax(np.where((A[Amid,1]<A[LM[57],1]-.8)&(A[Amid,1]>A[LM[8],1]),A[Amid,0],-99))]
par+=[(X[tip],A[LM[30]]),(X[kin],A[ak]),(X[nas],A[LM[27]])]
S0=np.array([p[0] for p in par]);T0=np.array([p[1] for p in par]);print(np.round(np.c_[S0,T0],1))
# gelijkvormige ligging: ICT -> onze ruimte
def gelijk(a,b):
    ca,cb=a.mean(0),b.mean(0);k=np.sqrt(((b-cb)**2).sum()/((a-ca)**2).sum());return k,cb-k*ca
k,t=gelijk(T0,S0);print('maat ICT->MH',k,t);T=(T0*k+t);AA=A*k+t;top=lambda q:q[:,1].max();print('kruin',X[:,1].max(),AA[:11248,1].max(),'achter',X[:,0].min(),AA[:11248,0].min(),'breed',np.abs(X[X[:,1]>160,2]).max(),np.abs(AA[:11248][AA[:11248,1]>160,2]).max())
rb=RBFInterpolator(S0,T-S0,kernel='thin_plate_spline',smoothing=.05);Y=X+rb(X)*np.exp(-np.maximum(0,(X[:,0:1]*-1-0)/6)**2)
me=trimesh.Trimesh(AA[:11248],tri,process=False);n=len(X);e=np.unique(np.sort(np.concatenate([K[:,[0,1]],K[:,[1,2]],K[:,[0,2]]]),axis=1),axis=0);W=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n));W=W+W.T;L=sp.diags(np.asarray(W.sum(1)).ravel())-W
lmi=[int(np.argmin(np.linalg.norm(X-q,axis=1))) for q in S0];D0=sp.coo_matrix((np.ones(len(lmi)),(lmi,lmi)),(n,n))
for it,lam in enumerate([60,30,15,8,4,2,1,.6,.4,.3]):
    cp,d,ti=trimesh.proximity.closest_point(me,Y);N=trimesh.Trimesh(Y,K,process=False).vertex_normals;ok=((N*me.face_normals[ti]).sum(1)>.45)&(d<3);w=sp.diags(np.where(ok,1.,1e-3));H=w+lam*(L.T@L)+D0*(4 if it<6 else 0)
    b=w@(cp-Y);b[lmi]+=(4 if it<6 else 0)*(T-Y[lmi]);Y=Y+sl.splu(H.tocsc()).solve(np.asarray(b));print(it,ok.mean().round(3),d[ok].mean().round(3))
cp,d,ti=trimesh.proximity.closest_point(me,Y);bw=trimesh.triangles.points_to_barycentric(me.triangles[ti],cp)
np.savez('pas.npz',k=k,t=t,Y=Y,X=X,K=K,na=na,r=r,ti=ti,bw=bw,tri=tri,off=Y-cp,d=d);print('klaar',n,d.max())
