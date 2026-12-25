"""Eiland "Schuine lagen": een gekanteld blok kalk op klei. Alles volgt uit de laag waarin een punt ligt: s = hoogte min het kantelvlak.
   Stappen: blok met kust, slijtage door water bij een lagere zee, hellingen die instorten tot het talud van hun laag, zee stijgt, golven, zand; dan van 2 m naar 1 m met banken en blokken.
   Uitvoer: uit/schuin.npz (h, laag, vocht, bron, strand ... op 1 m)."""
import sys,math,heapq,numpy as np
sys.path.insert(0,'/home/user/reeks')
from numba import njit
from scipy import ndimage as nd
X0,Z0,NX,NZ=-546,-336,1093,673
C=2.;nx,nz=NX//2+1,NZ//2+1
def glad(a,b,v): t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def ruis(seed,s,n,x,z):
    r=np.random.default_rng(seed);G=r.random((256,256));u=0;w=0;a=1.;x=x/s+r.random()*90;z=z/s+r.random()*90
    for k in range(n):
        i=np.floor(x).astype(int);j=np.floor(z).astype(int);f=x-i;g=z-j;f=f*f*(3-2*f);g=g*g*(3-2*g);q=lambda a_,b_:G[b_&255,a_&255]
        u=u+a*((q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g);w+=a;a*=.5;x,z=x*1.6-z*1.2+17.3,x*1.2+z*1.6+5.1
    return u/w
RICHT=math.radians(-14);DIP=.056            # helt naar het oosten, een beetje noordelijk (z wijst naar het zuiden)
TOP=57.;WEST=-470.
def vlak(x,z): return TOP-DIP*((x-WEST)*math.cos(RICHT)+(z-60)*math.sin(RICHT))+1.6*np.sin(x/170+z/240+.6)
GRENS=[-16.,-31.,-42.]                      # onderkant van kap, klei, onderste kalk
def laagvan(s): return 1+(s<GRENS[0]).astype(np.int8)+(s<GRENS[1])+(s<GRENS[2])
HARD=np.array([0,.10,1.,.16,.75]);TAL=np.array([0,2.6,.40,2.2,.52]);KUST=np.array([0,.20,1.25,.5,1.])
@njit(cache=True)
def stroom(h,vast,cel):
    m,n=h.shape;NN=n*m;H=h.ravel().copy();v=vast.ravel();rec=np.arange(NN);order=np.empty(NN,np.int64);c=0;dicht=np.zeros(NN,np.bool_);q=[(0.,0)];q.pop()
    for k in range(NN):
        if v[k]: heapq.heappush(q,(H[k],k));dicht[k]=True
    while q:
        y,k=heapq.heappop(q);order[c]=k;c+=1;i=k%n;j=k//n
        for dj in(-1,0,1):
            for di in(-1,0,1):
                a=i+di;b=j+dj
                if(di or dj) and 0<=a<n and 0<=b<m:
                    e=b*n+a
                    if not dicht[e]:
                        dicht[e]=True
                        if H[e]<=y: H[e]=y+1e-4
                        heapq.heappush(q,(H[e],e))
    for k in range(NN):
        if v[k]: continue
        i=k%n;j=k//n;best=0.
        for dj in(-1,0,1):
            for di in(-1,0,1):
                a=i+di;b=j+dj
                if(di or dj) and 0<=a<n and 0<=b<m:
                    e=b*n+a;s=(H[k]-H[e])/(1.4142 if di and dj else 1.)
                    if s>best: best=s;rec[k]=e
    A=np.full(NN,cel*cel)
    for t in range(c-1,-1,-1):
        k=order[t]
        if rec[k]!=k: A[rec[k]]+=A[k]
    return H.reshape(m,n),rec,order[:c],A
@njit(cache=True)
def snij(h,rec,order,A,K,cel):
    m,n=h.shape;H=h.ravel().copy();k_=K.ravel()
    for k in order:
        r=rec[k]
        if r==k: continue
        d=abs(k-r);L=cel*(1. if d==1 or d==n else 1.4142);f=k_[k]*A[k]**.45/L
        if H[k]>H[r]: H[k]=(H[k]+f*H[r])/(1+f)
    return H.reshape(m,n)
def stort(h,V,cel,n,deel=.2,tal=TAL):
    """wat steiler staat dan het talud van zijn laag schuift af"""
    for _ in range(n):
        T=tal[laagvan(h-V)];d=np.zeros_like(h)
        for s,a in((1,0),(-1,0),(1,1),(-1,1)):
            o=np.roll(h,s,a);t=np.maximum(0,h-o-T*cel)*deel;d-=t;d+=np.roll(t,-s,a)
        h=h+d
    return h
def lijnstuk(P,x,z):
    """afstand tot een lijn, en de plaats erlangs van 0 tot 1"""
    P=np.array(P,float);L=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];D=np.full(x.shape,1e9);T=np.zeros(x.shape)
    for k in range(len(P)-1):
        d=P[k+1]-P[k];t=np.clip(((x-P[k,0])*d[0]+(z-P[k,1])*d[1])/(d@d),0,1);q=np.hypot(x-P[k,0]-t*d[0],z-P[k,1]-t*d[1]);m=q<D;D=np.where(m,q,D);T=np.where(m,(L[k]+t*(L[k+1]-L[k]))/L[-1],T)
    return D,T
# omtrek van het blok (voor de zee eraan knaagt) en de dalen die er al waren
BLOK=[(-486,-120),(-500,20),(-478,150),(-400,232),(-250,262),(-90,276),(70,268),(210,262),(330,238),(440,190),(505,96),(512,-20),(470,-120),(380,-196),(230,-240),(60,-262),(-130,-258),(-300,-232),(-420,-190)]
DALEN=[dict(l=[(80,310),(70,225),(20,150),(-30,84),(-120,52),(-200,70)],d=30,b=30),   # zuiden: beek die door de kap tot in de klei snijdt
       dict(l=[(-20,95),(-40,20),(-90,-30)],d=17,b=14),dict(l=[(60,190),(130,130),(170,70)],d=14,b=13),
       dict(l=[(600,-60),(480,-34),(400,4),(310,-26),(235,-10),(150,-56),(60,-60)],d=22,b=8),       # oosten: smal dal, later verdronken
       dict(l=[(350,-30),(300,30),(220,60)],d=10,b=10),dict(l=[(250,-16),(200,-90)],d=8,b=10),
       dict(l=[(40,-310),(30,-215),(-30,-160),(-60,-110),(-150,-90)],d=24,b=17),
       dict(l=[(320,-290),(280,-190),(210,-140)],d=17,b=12),
       dict(l=[(440,280),(385,180),(310,130)],d=17,b=12),
       dict(l=[(-560,30),(-462,48),(-405,30),(-340,56)],d=24,b=13),               # westen: de bres
       dict(l=[(-300,-270),(-280,-190),(-230,-130)],d=12,b=13)]
def binnenrand(P,x,z):
    P=np.array(P,float);D,_=lijnstuk(np.vstack([P,P[:1]]),x,z);s=np.zeros(x.shape,bool);n=len(P)
    for a in range(n):
        x1,z1=P[a];x2,z2=P[(a+1)%n];m=(z1>z)!=(z2>z);s^=m&(x<(x2-x1)*(z-z1)/(z2-z1+1e-12)+x1)
    return np.where(s,D,-D)
def maak(zaad=121):
    ax=X0+np.arange(nx)*C;az=Z0+np.arange(nz)*C;X,Z=np.meshgrid(ax,az);V=vlak(X,Z);r=lambda q,s,n=4:ruis(zaad+q,s,n,X,Z)
    Xw=X+(r(1,190)-.5)*150+(r(2,60,3)-.5)*46;Zw=Z+(r(3,190)-.5)*150+(r(4,60,3)-.5)*46;g=binnenrand(BLOK,Xw,Zw)
    LAAG=-17.                                                  # zeespiegel in de ijstijd
    u1=r(8,150,3);bank=2.6*glad(.47,.50,u1)+2.2*glad(.58,.605,r(9,120,3));zacht_=3.5*glad(.35,.7,r(10,210,2))   # de bovenste banken zijn al deels weg, in zachte laagten ligt rode aarde
    h=np.where(g>0,V-bank-zacht_-3.4*r(5,46,4),LAAG-3);h=h-9*glad(60,0,g)*(g>0)*(1-glad(-250,-420,X))
    for q in DALEN:
        d,t=lijnstuk(q['l'],Xw,Zw);h=np.where(g>0,np.maximum(LAAG,h-q['d']*(1-.8*t**1.5)*np.exp(-(d/q['b'])**2)),h)
    vast=(g<=-6);vast[[0,-1]]=True;vast[:,[0,-1]]=True;h[vast]=LAAG-3
    wx,wz=X+(r(13,45,3)-.5)*90,Z+(r(14,45,3)-.5)*90;rng=np.random.default_rng(zaad);wijk=.5*glad(.32,.70,.55*ruis(zaad+11,105,4,wx,wz)+.45*ruis(zaad+12,37,3,wx*.8+wz*.6,wz*.8-wx*.6))*(.25+.75*glad(150,-420,X))*(1-.8*glad(150,260,X))
    for t in range(44):
        kronkel=np.where(vast,0,7*(ruis(zaad+40,30,3,X,Z)-.5)+5*(ruis(zaad+41,75,2,X,Z)-.5));hv,rec,o,A=stroom(h+kronkel,vast,C);hv=hv-kronkel;K=.012*HARD[laagvan(h-V)]*(.35+1.3*r(6,30,3));h=snij(np.maximum(h,np.minimum(hv-1.,h+.6)),rec,o,A,K,C);h=h+.035*nd.laplace(h)*(~vast);h=stort(h,V,C,5)
        # de kap wijkt terug waar de klei eronder bloot ligt: hier snel, daar traag
        for _ in range(2):
            L_=laagvan(h-V);kr=(L_==1)&nd.binary_dilation(L_==2,iterations=1);h=np.where(kr&(rng.random(h.shape)<wijk),V+GRENS[0]-.4,h)
        h=stort(h,V,C,3)
    # brede dalbodem waar het dal in de klei ligt
    hv,rec,o,A=stroom(h,vast,C);A=A.reshape(h.shape);bek=A>7000;D,ix=nd.distance_transform_edt(~bek,return_indices=True);D*=C*(.55+.9*r(19,38,3));Ab=A[tuple(ix)];hb=h[tuple(ix)];kl=laagvan(hb-V)==2;br=np.clip(.06*np.sqrt(Ab)*np.where(kl,1.5,.7),1.5,24)
    doel=hb+.4+np.maximum(0,D-br)*.3+.004*np.maximum(0,D-br)**2;h=np.where(h-doel<4.5,np.minimum(h,doel),h);h=stort(h,V,C,6)
    # het verdronken dal in het oosten blijft smal: harde kalk tot aan het water
    d,t=lijnstuk([(620,-80),(500,-46),(430,-6),(360,8),(300,-22)],X+(r(15,40,3)-.5)*26,Z+(r(16,40,3)-.5)*26);bre=11+17*(1-t)**1.3+5*(r(17,28,2)-.5);kop=glad(255,330,X)*glad(140,105,d);wand_=np.where(g>4,V-3.2+1.5*(r(18,50,3)-.5),-20.)
    h=h+kop*(np.maximum(h,wand_*1.)-h);h=np.where(kop>0,np.minimum(h,np.maximum(-6.+9*t**3,-6+np.maximum(0,d-bre)*1.7+9*t**3)),h)
    # de zee staat nu op 0: golven vreten sneller in klei en mergel, het meest aan de open kant (westzuidwest)
    b_=np.hypot((X-88+(r(31,60,3)-.5)*40)/74,(Z-268+(r(32,60,3)-.5)*40)/72);h=np.where(b_<1,np.minimum(h,-1.5),h);h=np.where(laagvan(h-V)!=1,np.minimum(h,np.maximum(1.,(b_-1)*22+1)+60*glad(1.75,2.3,b_)),h);h=stort(h,V,C,10)   # zandbaai waar de klei aan zee ligt
    wind=math.radians(170)
    for t in range(34):
        zee=h<0;L,_=nd.label(zee);zee=L==L[0,0];q=nd.gaussian_filter(zee.astype(float),14);gz,gx=np.gradient(q);n=np.hypot(gx,gz)+1e-9;open_=np.clip(.5+.5*(gx*math.cos(wind)+gz*math.sin(wind))/n,0,1)
        open_zee=nd.gaussian_filter(zee.astype(float),11);kr=KUST[laagvan(1.5-V)]*(.25+.9*open_)*glad(.12,.45,open_zee)*(.15+1.7*glad(.3,.72,r(7,80,3)))
        rand=nd.binary_dilation(zee)&~zee;af=rand&(np.random.default_rng(zaad*100+t).random(h.shape)<kr*.62);h=np.where(af,-1.2,h);h=np.where(zee,np.minimum(h,-1.),h);h=stort(h,V,C,5)
    return X,Z,V,h
if __name__=='__main__':
    X,Z,V,h=maak();np.savez_compressed('ruw.npz',X=X,Z=Z,V=V,h=h);l=h>0;s=np.hypot(*np.gradient(h,C));print('ha',l.sum()*4/1e4,'top',h.max(),'helling',np.percentile(s[l],[10,25,50,75,90,97]).round(2),[round(100*(laagvan(h-V)[l]==k).mean()) for k in(1,2,3,4)])
