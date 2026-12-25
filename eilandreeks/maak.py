"""Grove reeks eilanden. Elk eiland: beginvorm per gesteente, dan slijtage door beken (stroomkracht), hellingen en zee, dan water en begroeiing.
   Maten in meter, cel 4 m, domein 1440 m. Uitvoer: uit/<id>.json (hoogte, bomen, huizen, cijfers) en uit/<id>.jpg (kleur van de grond)."""
import heapq,sys,json,base64,math,os,numpy as np
from numba import njit
from scipy import ndimage as nd
from PIL import Image
from reeks import REEKS,STEEN
C=4.;N=361;HALF=720.;ax=np.arange(N)*C-HALF;X,Z=np.meshgrid(ax,ax)
def glad(a,b,v): t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def ruis(seed,s,n=4,x=X,z=Z):
    r=np.random.default_rng(seed);G=r.random((256,256));u=0;w=0;a=1.;x=x/s+r.random()*90;z=z/s+r.random()*90
    for k in range(n):
        i=np.floor(x).astype(int);j=np.floor(z).astype(int);f=x-i;g=z-j;f=f*f*(3-2*f);g=g*g*(3-2*g);q=lambda a_,b_:G[b_&255,a_&255]
        u=u+a*((q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g);w+=a;a*=.5;x,z=x*1.6-z*1.2+17.3,x*1.2+z*1.6+5.1
    return u/w
@njit(cache=True)
def stroom(h,vast,cel):
    """vult kuilen (prioriteitsvloed) en geeft per cel de ontvanger, de volgorde en het afstromend gebied"""
    n=h.shape[0];NN=n*n;H=h.ravel().copy();v=vast.ravel();rec=np.arange(NN);order=np.empty(NN,np.int64);c=0;dicht=np.zeros(NN,np.bool_);q=[(0.,0)];q.pop()
    for k in range(NN):
        if v[k]: heapq.heappush(q,(H[k],k));dicht[k]=True
    while q:
        y,k=heapq.heappop(q);order[c]=k;c+=1;i=k%n;j=k//n
        for dj in(-1,0,1):
            for di in(-1,0,1):
                a=i+di;b=j+dj
                if(di or dj) and 0<=a<n and 0<=b<n:
                    m=b*n+a
                    if not dicht[m]:
                        dicht[m]=True
                        if H[m]<=y: H[m]=y+1e-4
                        heapq.heappush(q,(H[m],m))
    for k in range(NN):
        if v[k]: continue
        i=k%n;j=k//n;best=0.
        for dj in(-1,0,1):
            for di in(-1,0,1):
                a=i+di;b=j+dj
                if(di or dj) and 0<=a<n and 0<=b<n:
                    m=b*n+a;s=(H[k]-H[m])/(1.4142 if di and dj else 1.)
                    if s>best: best=s;rec[k]=m
    A=np.full(NN,cel*cel)
    for t in range(c-1,-1,-1):
        k=order[t]
        if rec[k]!=k: A[rec[k]]+=A[k]
    return H.reshape(n,n),rec,order[:c],A
@njit(cache=True)
def snij(h,rec,order,A,K,dt,cel):
    n=h.shape[0];H=h.ravel().copy();k_=K.ravel()
    for k in order:
        r=rec[k]
        if r==k: continue
        L=cel*(1. if abs(k-r)==1 or abs(k-r)==n else 1.4142);f=k_[k]*dt*A[k]**.45/L
        if H[k]>H[r]: H[k]=(H[k]+f*H[r])/(1+f)
    return H.reshape(n,n)
def glij(h,talud,n=6):
    """hellingen steiler dan het talud schuiven af"""
    for _ in range(n):
        d=np.zeros_like(h)
        for s,a in((1,0),(-1,0),(1,1),(-1,1)):
            o=np.roll(h,s,a);t=np.maximum(0,h-o-talud*C)*.2;d-=t;d+=np.roll(t,-s,a)
        h=h+d
    return h
def maak(e):
    S=STEEN[e['steen']];s=e['zaad'];rng=np.random.default_rng(s)
    w1=ruis(s+1,260,4)-.5;w2=ruis(s+2,260,4)-.5;f1=ruis(s+3,70,4)-.5;f2=ruis(s+4,70,4)-.5;gr=e.get('grillig',1.)
    m1=ruis(s+31,130,3)-.5;m2=ruis(s+32,130,3)-.5;Xw=X+w1*230*gr+m1*120*gr+f1*60*gr;Zw=Z+w2*230*gr+m2*120*gr+f2*60*gr
    def ell(v): x,z,a,b,r=v;r=math.radians(r);u=(Xw-x)*math.cos(r)+(Zw-z)*math.sin(r);w=-(Xw-x)*math.sin(r)+(Zw-z)*math.cos(r);return (1-np.hypot(u/a,w/b))*min(a,b)
    g=np.full_like(X,-1e3)
    for v in e['vorm']: q=ell(v);k=40.;m=np.clip(.5+.5*(q-g)/k,0,1);g=g*(1-m)+q*m+k*m*(1-m)
    for v in e.get('baai',[]): q=ell(v);g=np.minimum(g,-q*1.1+0)
    # echte eilanden hebben diepe inhammen en kapen: enkele happen uit de kust, verschillend van maat
    for q in range(e.get('happen',4)):
        a=(q+rng.uniform(.1,.8))*6.283/max(1,e.get('happen',4))+s;t=np.arange(0,900,8.);px=t*math.cos(a);pz=t*math.sin(a);gi=g[np.clip(((pz+HALF)/C).astype(int),0,N-1),np.clip(((px+HALF)/C).astype(int),0,N-1)];uit_=t[gi>0].max() if (gi>0).any() else 300
        di=rng.uniform(70,175);br_=rng.uniform(38,95);sch=rng.uniform(-.5,.5);cx,cz=(uit_+25)*math.cos(a),(uit_+25)*math.sin(a);d=ell([cx,cz,di,br_,math.degrees(a+sch)]);g=np.minimum(g,-d*1.6)
    # beginhoogte 0..1 per soort relief
    kant=math.radians(e.get('kant',200));u=X*math.cos(kant)+Z*math.sin(kant);n1=ruis(s+5,300,4);gg=np.clip(g/max(60,g.max()),0,1);R=e['relief']
    um=u[g>0];uu=(u-um.min())/(np.ptp(um));gs=nd.gaussian_filter(g,8);qz,qx=np.gradient(gs);ql=np.hypot(qx,qz)+1e-9;wd=math.radians(e.get('wind',235));open_z=.5+.5*(-(qx*math.cos(wd)+qz*math.sin(wd))/ql)
    zb=e.get('zoom',1)*(40+210*glad(.3,.68,ruis(s+33,230,2))+90*(1-open_z)-70*open_z*e.get('klif',.5));zb=np.clip(zb,22,300);land=glad(-10,zb,g)*.45+.55*np.clip(g/zb,0,1)**1.15
    if R=='rug': b=gg**.75*(.45+1.1*n1)
    elif R=='heuvels': b=gg**.5*(ruis(s+6,210,3)**1.6*2.1+.08)
    elif R=='laag': b=gg**.5*(.3+.9*n1)
    elif R=='tafel': b=glad(0,.16,gg)*(.72+.35*n1)
    elif R=='schuin': b=(uu*.95+.06)*(.88+.24*n1)
    elif R=='dubbel': b=(np.where(uu<.52,uu/.52*.62,(uu-.52)/.48*1.0+.1)+.05)*(.88+.24*n1);b=nd.gaussian_filter(b,1.5)
    elif R=='kegel': b=np.clip(1-np.hypot(Xw-e['top_xz'][0],Zw-e['top_xz'][1])/e['straal'],0,1)**1.45
    elif R=='kegels':
        b=.2+.2*gg
        for x,z,r,hh in e['kegels']: d=np.hypot(X-x+f1*30,Z-z+f2*30)/r;b=np.maximum(b,.24+(hh-.24)*np.clip(1-d,0,1)**.95-hh*.3*np.exp(-(d/.2)**2))
    elif R=='ring':
        x,z,r,br=e['ring'];d=np.hypot(Xw-x,Zw-z)-r;a=np.arctan2(Z-z,X-x);open_=np.cos(a-math.radians(e['open'])) if 'open' in e else -1+0*X
        b=np.where(d<0,np.clip(1+d/(br*.62),0,1)**1.1,np.clip(1-d/(br*2.1),0,1)**1.0)*(.3+1.4*n1)*(1-.8*glad(.2,.95,open_))
    elif R=='kam': b=gg*0
    if 'kam' in e:   # een duidelijke rug langs een lijn, met eigen hoogte
        P=np.array(e['kam'],float);b2=np.zeros_like(X)
        for p,q in zip(P[:-1],P[1:]):
            d=q[:2]-p[:2];t=np.clip(((Xw-p[0])*d[0]+(Zw-p[1])*d[1])/(d@d),0,1);dd=np.hypot(Xw-p[0]-t*d[0],Zw-p[1]-t*d[1]);b2=np.maximum(b2,(p[2]+(q[2]-p[2])*t)*np.exp(-(dd/e.get('kambreed',120))**1.5))
        b=np.maximum(b,b2) if R!='kam' else b2+.12*gg**.5
    if e.get('vlakte'): x,z,r=e['vlakte'];b=b*(1-.75*glad(r,r*.4,np.hypot(Xw-x,Zw-z)))
    T=e['top'];h=np.where(g>-60,T*1.12*b*land-e.get('diep',9)*(1-glad(-60,14,g)),-e.get('diep',9)).astype(float);vast=g<=-58;vast[[0,-1]]=True;vast[:,[0,-1]]=True
    h+=(ruis(s+7,34,3)-.5)*3*glad(0,40,g)
    # hardheid: strepen (leisteen), lagen (kalk op klei, tuf), of barsten (graniet)
    st=math.radians(e.get('strek',rng.random()*180));q=X*math.sin(st)-Z*math.cos(st)+60*(ruis(s+8,240,2)-.5)
    if S['hard']=='strepen': har=lambda h:.55+.9*(.5+.5*np.sin((q+h*.7)/19))**1.5
    elif S['hard']=='lagen': base=T*(uu*.95) if R in('schuin','dubbel') else 0*X;har=lambda h:np.where(((h-base*0.85+200)%(S['laag']))<S['laag']*.45,.5,1.5)
    elif S['hard']=='barsten': bb=np.abs(2*ruis(s+9,95,3)-1);bk=.45+2.6*np.exp(-(bb/.1)**2);har=lambda h:bk
    else: har=lambda h:1.
    for t in range(e.get('stap',S['stap'])):
        hv,rec,o,A=stroom(h,vast,C);h=snij(np.maximum(h,hv-1.5),rec,o,A,S['K']*2.4*e.get('slijt',1)*har(h)*np.ones_like(h),1.,C)
        if t%3==2: h=h+S['zacht']*nd.laplace(h)*(~vast);h=glij(h,S['talud'],2)
    # vlakke dalbodems: hoe meer water, hoe breder
    hv,rec,o,A=stroom(h,vast,C);A=A.reshape(N,N);bek=A>9000;D,ix=nd.distance_transform_edt(~bek,return_indices=True);D*=C;Ab=A[tuple(ix)];hb=h[tuple(ix)];br=np.clip(e.get('dal',1)*.085*np.sqrt(Ab),2,34)
    doel=hb+.6+np.maximum(0,D-br)*.35+.0035*np.maximum(0,D-br)**2;h=np.where(h>doel,h*.2+doel*.8,h)
    # vorm van de rots zelf
    steil=np.hypot(*np.gradient(nd.gaussian_filter(h,2),C))
    if S['hard']=='barsten': bol=1-np.abs(2*ruis(s+11,46,2)-1);k=ruis(s+12,170,2);h+=e.get('blok',1)*(9*np.maximum(0,bol-.52)*glad(.38,.68,k)+4*(1-np.abs(2*ruis(s+13,17,2)-1)-.6)*glad(.42,.7,k))*glad(2,14,h)
    if S['hard']=='strepen': h+=3.2*(np.abs(np.sin(q/21))-.6)*glad(.1,.35,steil)*glad(2,12,h)
    if S['hard']=='lagen' or e.get('bank'):
        L=S.get('laag',9);qq=(h+(ruis(s+14,190,2)-.5)*8)/L;f=qq-np.floor(qq);h=h+(glad(.2,.7,f)-f)*L*.75*glad(.25,.6,steil)*glad(3,10,h)*glad(.45,.75,ruis(s+16,90,3))
    if e.get('doline'):
        for _ in range(e['doline']):
            for _ in range(60):
                i,j=rng.integers(40,N-40,2)
                if g[j,i]>70 and steil[j,i]<.16: break
            d=np.hypot(X-X[j,i],Z-Z[j,i])/rng.uniform(16,34);h-=rng.uniform(3,7)*np.exp(-d**4)
    if e.get('kloof'):
        P=np.array(e['kloof'],float);dd=np.full_like(X,1e9);bo=0*X;s0=0;Lt=sum(np.hypot(*(b_-a_)[:2]) for a_,b_ in zip(P[:-1],P[1:]))
        for p,q_ in zip(P[:-1],P[1:]):
            d=q_[:2]-p[:2];l=np.hypot(*d);t=np.clip(((Xw-p[0])*d[0]+(Zw-p[1])*d[1])/(d@d),0,1);D_=np.hypot(Xw-p[0]-t*d[0],Zw-p[1]-t*d[1]);m=D_<dd;dd=np.where(m,D_,dd);bo=np.where(m,(s0+t*l)/Lt,bo);s0+=l
        h=np.minimum(h,.5+bo**1.6*T*.62+np.maximum(0,dd-(16-9*bo))*1.7)
    if e.get('torens'):
        for x,z,r,hh in e['torens']:
            d=np.hypot((X-x+m1*150+f1*50)*(1+.35*math.sin(x)),(Z-z+m2*150+f2*50)*(1+.35*math.cos(x)))/r;h=h+hh*((1-glad(.5,1.1,d))*(1-.3*d*d)+.16*np.exp(-(d/1.5)**2))*glad(-1,4,h)
    if e.get('steen2',[0])[0]=='graniet': m=glad(e['steen2'][2]+20,e['steen2'][2]-20,X);h=h+m*glad(3,14,h)*(11*np.maximum(0,1-np.abs(2*ruis(s+61,60,2)-1)-.45)+5*(.5-np.abs(2*ruis(s+62,22,2)-1)))
    # landtongen smaller dan ongeveer 35 m spoelen weg, punten worden rond
    if e['id'] not in('g3',):
        o_=nd.gaussian_filter((nd.distance_transform_edt(h>0)*C>(9 if e['id']=='b6' else 17)).astype(float),.1)>.5;o_=nd.distance_transform_edt(~o_)*C<(10 if e['id']=='b6' else 19);h=np.where((h>0)&~o_,-1.5,h)
    # de zee: klif aan de open kant, strand in de luwte
    zee=h<0;L,k=nd.label(zee);rand=L[0,0];zee=L==rand;h=np.where((h<0)&~zee,.8,h);D=nd.distance_transform_edt(~zee)*C;fr=nd.gaussian_filter((~zee).astype(float),11)
    wind=math.radians(e.get('wind',235));gz,gx=np.gradient(nd.gaussian_filter((~zee).astype(float),7));gl=np.hypot(gx,gz)+1e-9;exp=.5+.5*(-(gx*math.cos(wind)+gz*math.sin(wind))/gl)
    kl=e.get('klif',.5)*(.35+.9*exp)*glad(.7,.45,fr);ix=nd.distance_transform_edt(~zee,return_indices=True)[1];kust=nd.gaussian_filter(kl[tuple(ix)],4)
    cut=kust*34*(.6+.8*ruis(s+15,60,3));weg=(D<cut)&~zee;h=np.where(weg,-1.5,h);zee=h<0;L,k=nd.label(zee);zee=L==L[0,0]
    L,k=nd.label(~zee);gro=nd.sum(np.ones_like(h),L,range(1,k+1));hoofd=1+int(np.argmax(gro))
    for i in range(1,k+1):
        if i!=hoofd and gro[i-1]<(14 if not e.get('eilandjes') else 4): h[L==i]=-2;zee|=L==i
    Mh=L==hoofd;M_=~zee if e['id']=='b5' else Mh
    D=nd.distance_transform_edt(~zee)*C;fr=nd.gaussian_filter((~zee).astype(float),11);bk=fr[tuple(nd.distance_transform_edt(~zee,return_indices=True)[1])]
    str_=glad(.5,.61,bk)*e.get('strand',1)*glad(26,9,nd.gaussian_filter(np.maximum(h,0),4));lim=.5+D*.075+.0022*D*D;h=np.where(~zee,np.minimum(h,h*(1-str_)+np.minimum(h,lim)*str_),h)
    Dz=nd.distance_transform_edt(zee)*C;h=np.where(zee,-.6-np.minimum(26,Dz*.09*(1.6-bk)),np.maximum(h,.5))
    M=M_;p=np.percentile(h[M],99.97);sc=T/p;h=np.where(h>0,h*(1+(sc-1)*glad(2,22,h)),h);h=glij(h,S['talud']*(.75+.7*ruis(s+17,120,3)),7)
    f_=f"paden/{e['id']}.npz"   # opgangen die plekken.py nodig vond
    if os.path.exists(f_): h=np.where(zee,h,np.load(f_)['h'])
    return cijfers(e,S,h,zee,M,str_,D,s)
def cijfers(e,S,h,zee,M,str_,D,s):
    hv,rec,o,A=stroom(h,zee,C);A=A.reshape(N,N);hg=nd.gaussian_filter(h,1.);gz,gx=np.gradient(hg,C);steil=np.hypot(gx,gz);l=~zee
    P=np.stack([X[M],Z[M]]);w=[np.ptp(P[0]*math.cos(t)+P[1]*math.sin(t)) for t in np.arange(0,math.pi,.05)];opp=M.sum()*C*C
    nat=e.get('nat',S['nat']);drem=e.get('beek',S['beek']*1.)
    dalD=nd.distance_transform_edt(A<max(drem*.35,3500))*C
    # vocht: dal, schaduwkant, diepe grond, luwte
    m2=np.zeros_like(h)   # tweede gesteente: links van een lijn, of onder een hoogte
    if 'steen2' in e: S2=STEEN[e['steen2'][0]];w_,g_=e['steen2'][1:];m2=glad(g_+14,g_-14,X+(ruis(s+50,150,3)-.5)*150) if w_=='west' else glad(g_+3,g_-3,h+(ruis(s+50,150,3)-.5)*12)
    vocht=np.clip(nat*.75+.1+.55*np.exp(-(dalD/28)**2)*(.5+nat)+.22*np.clip(-gz,-.6,.6)*-1*0+.35*np.clip(gz*1.2,-.45,.45)-.5*glad(.5,1.,steil)+(ruis(s+20,120,4)-.5)*.75*(1-.7*(nat<.2))+(.75*np.exp(-(nd.distance_transform_edt(A<e.get('oase',1e9))*C/26)**2))-.35*glad(60,8,D)*(1-.6*str_),0,1)
    rots=np.clip(glad(S['kaal'],S['kaal']+.32,steil+(ruis(s+21,28,3)-.5)*.5)+(e.get('rots',S['rots'])*(1-m2)+m2*(STEEN[e['steen2'][0]]['rots'] if 'steen2' in e else 0))*glad(.5,.62,ruis(s+22,58,4)+.0),0,1)
    np.savez_compressed(f"uit/{e['id']}.npz",h=h,zee=zee,M=M,strand=str_,D=D,A=A,drem=drem,vocht=vocht,rots=rots)
    vlak=l&(steil<.14)&(h>2.5)&(D>18)&(rots<.4);bouw=l&(steil<.4)&(h>3)&(D>14)
    uit=dict(lengte=round(max(w)),breedte=round(min(w)),ha=round(opp/1e4),top=round(float(h[M].max())),gem=round(float(h[M].mean())),vlak=round(100*vlak.sum()/M.sum()),steil=round(100*(steil[M]>.5).mean()),verh=round(float(h[M].max())/math.sqrt(opp),3))
    # dorpen: beste plek(ken) bij water, matige helling, niet te ver van een strand
    strandD=nd.distance_transform_edt(~((str_>.6)&l&(D<8)))*C;akker=nd.uniform_filter((l&(steil<.22)&(rots<.5)).astype(float),41);lok=nd.uniform_filter(bouw.astype(float),19)
    hoek=e.get('dorp','helling');goed=lok*1.6+akker*1.4-abs(strandD-150)/420-dalD/200+(.35*glad(.08,.25,nd.gaussian_filter(steil,3)) if hoek=='helling' else 0)+(h>9)*.15;goed[~M|~bouw]=-9;rng=np.random.default_rng(s+77)
    if hoek=='rand': goed=lok*2-abs(D-60)/60;goed[~M|~bouw]=-9
    H=[];bezet=[];G=goed.copy();ng,per=e.get('dorpen',(1,26))
    for _ in range(ng):
        j,i=np.unravel_index(np.argmax(G),G.shape);cx,cz=X[j,i],Z[j,i];n=0
        G[np.hypot(X-cx,Z-cz)<(170 if ng>1 else 60)]=-9
        for t in range(1500):
            if n>=per: break
            r=(per**.5*7.5)*math.sqrt(rng.random())*1.15;a=rng.random()*6.283;x=cx+r*math.cos(a);z=cz+r*math.sin(a)*.8;i2=int(round((x+HALF)/C));j2=int(round((z+HALF)/C))
            if not bouw[j2,i2] or dalD[j2,i2]<8 and A[j2,i2]>drem*.35 or any((x-b[0])**2+(z-b[1])**2<72 for b in bezet): continue
            bezet.append((x,z));rot=math.atan2(gz[j2,i2],gx[j2,i2]) if steil[j2,i2]>.06 else a
            H+=[round(x,1),round(z,1),round(float(h[j2,i2]),1),round(rot+math.pi/2,2),int(rng.choice([1,2,2,3] if steil[j2,i2]>.15 else [1,1,2]))];n+=1
    # bomen
    hd=nd.distance_transform_edt(~np.isin(np.arange(N*N).reshape(N,N),[int(round((b[1]+HALF)/C))*N+int(round((b[0]+HALF)/C)) for b in bezet]))*C if bezet else 1e3+0*X
    dicht=glad(.42,.78,vocht)*(1-rots)*l*(h>2)*glad(14,30,hd)*glad(.95,.6,steil)*(A<drem);akk=vlak&(hd<70+130*ruis(s+34,90,3))&(ruis(s+30,60,2)>.42)&(vocht>.2);dicht*=~akk
    pr=dicht.ravel()*.62;kk=np.nonzero(rng.random(N*N)<pr)[0]
    if len(kk)>9000: kk=rng.choice(kk,9000,replace=False)
    B=np.empty((len(kk),4),np.int16);jx=rng.uniform(-2,2,(2,len(kk)));B[:,0]=(X.ravel()[kk]+jx[0])*10;B[:,1]=(Z.ravel()[kk]+jx[1])*10;B[:,2]=h.ravel()[kk]*10;B[:,3]=(26+46*vocht.ravel()[kk]*rng.uniform(.6,1.1,len(kk))).astype(int)
    kleur(e,S,h,zee,l,steil,vocht,rots,A,drem,str_,D,akk,s,hd,m2)
    uit['beek']=round(float(((A>drem)&l).sum()*C*1.15/10)*10);uit['bos']=round(100*dicht[M].sum()/M.sum())
    b64=lambda a:base64.b64encode(a.tobytes()).decode()
    json.dump(dict(id=e['id'],n=N,cel=C,h=b64((np.clip(h,-30,400)*20).astype('<i2')),bomen=b64(B.astype('<i2')),boomkleur=S['boom'],huizen=H,muur=S['muur'],dak=S['dak']),open(f"uit/{e['id']}.json",'w'))
    return uit
def kleur(e,S,h,zee,l,steil,vocht,rots,A,drem,str_,D,akk,s,hd,m2):
    z=3;up=lambda a,o=1:nd.zoom(a.astype(np.float32),z,order=o,grid_mode=False)[:N*z,:N*z];n=N*z;a2=np.linspace(-HALF,HALF,n);x,y=np.meshgrid(a2,a2);r1=ruis(s+40,22,4,x,y);r2=ruis(s+41,5,3,x,y);V=up(vocht)+(r1-.5)*.35;R=up(rots)+(r2-.5)*.35;c=lambda k:np.array(k,np.float32)
    mx=lambda p,q,t:p+(q-p)*np.clip(t,0,1)[...,None];K=np.broadcast_to(c(S['gras']),(n,n,3)).copy()
    K=mx(K,c(S['droog']),glad(.42,.12,V));K=mx(K,c(S['maquis']),glad(.3,.55,V)*.85);K=mx(K,c([62,80,46]),glad(.6,.85,V)*.8);K*=(.86+.28*r1)[...,None]
    kl=np.broadcast_to(c(S['kleur']),(n,n,3))
    if 'steen2' in e: kl=mx(kl,c(STEEN[e['steen2'][0]]['kleur']),up(m2))
    ro=kl*(.72+.5*r2+.12*(r1-.5))[...,None]
    if S['hard']=='lagen': hh=up(h);ro=ro*(.86+.28*glad(.3,.6,((hh+r1*3)%S['laag'])/S['laag']))[...,None]
    K=mx(K,ro,glad(.35,.65,R));K=mx(K,c([178,164,96]) if s%2 else c([150,156,84]),nd.gaussian_filter(up(akk),2)*.8*glad(-.1,.2,V));zd=c(S['zand']);K=mx(K,zd,glad(16,7,up(D)+r1*7)*up(str_)*1.);K=mx(K,ro,glad(14,6,up(D)+r1*5)*(1-up(str_))*.9)
    K=mx(K,c([190,172,140]),glad(12,4,up(hd))*.6);K=mx(K,c([74,104,108]),glad(drem*.5,drem*1.3,up(np.minimum(A,drem*3)))*.95)
    d=up(np.where(zee,-h,0));Zk=mx(np.broadcast_to(c([120,170,162]),(n,n,3)),c([52,98,112]),glad(.5,16,d));K=np.where(up(zee,0)[...,None]>.5,Zk,K)
    Image.fromarray(np.clip(K,0,255).astype(np.uint8)).save(f"uit/{e['id']}.jpg",quality=80)
if __name__=='__main__':
    from multiprocessing import Pool
    os.makedirs('uit',exist_ok=True);w=sys.argv[1:];L=[e for e in REEKS if not w or e['id'] in w];stroom(np.zeros((5,5)),np.ones((5,5),bool),4.);snij(np.zeros((5,5)),np.arange(25),np.arange(25),np.ones(25),np.ones((5,5)),1.,4.)
    with Pool(4) as p: U=p.map(maak,L)
    c=json.load(open('uit/cijfers.json')) if os.path.exists('uit/cijfers.json') else {}
    for e,u in zip(L,U): c[e['id']]=u;print(e['id'],e['naam'],u)
    json.dump(c,open('uit/cijfers.json','w'))
