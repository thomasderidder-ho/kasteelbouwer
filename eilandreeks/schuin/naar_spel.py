"""geeft het land van 1 m door aan het spel: spel.bin (hoogte, float32) en spel.json (beek, bronnen, aanlegplaatsen, lagen). Daarna: node kern/hulp/eiland-groot.mjs schuin <deze map>"""
import json,numpy as np
from scipy import ndimage as nd
import schuin as S
q=np.load('schuin.npz');h=q['h'].astype(float);M=q['M'];st=q['strand'];D=nd.distance_transform_edt(M);Dz=nd.distance_transform_edt(~M);La=q['laag']
# aan een strand loopt het land zonder drempel het water in
kop=np.hypot(*np.meshgrid(np.arange(S.NX)+S.X0-338,np.arange(S.NZ)+S.Z0+1));st=np.maximum(st,np.clip((22-kop)/9,0,1)*M*(h<4))  # aan de kop van de kreek ligt een strandje van aangespoeld slib en grind
zn=nd.gaussian_filter(st,5);ix=nd.distance_transform_edt(~M,return_indices=True)[1];zs=zn[tuple(ix)];w=np.clip(zs*2.2-.35,0,1);b=np.where(M,D-.5,-(Dz-.5));prof=np.where(b>0,.12+.075*b+.0022*b*b,.12+np.where(b>-10,.085*b,-.85+.066*(b+10)));t=np.clip(1-np.abs(b)/np.where(b>0,14.,60.),0,1);t=t*t*(3-2*t);h=h+(np.where(M,np.minimum(h,prof),np.maximum(prof,-9.))-h)*t*w
# de kreek is een verdronken dal: rotswanden die onder water even steil doorgaan, naar de kop toe opgevuld met slib
XX,ZZ=np.meshgrid(np.arange(S.NX)+S.X0,np.arange(S.NZ)+S.Z0);kr=np.clip((XX-342)/34.,0,1)*np.clip((520-XX)/40.,0,1)*np.clip((95-np.abs(ZZ-20))/20.,0,1)*(1-w);h=np.where(M,h,np.minimum(h,h*(1-kr)+(-.7-.34*Dz)*kr));h=np.where(M,h,np.maximum(h,-14.))
d=json.load(open('schuin.json'));B=d['beek'];lg=[int(La[int(p[1])-S.Z0,int(p[0])-S.X0]) for p in B];i0=max(0,next(i for i,l in enumerate(lg) if l==2 and i>100)-2);B=B[i0:]
P=np.array(B,float);xs=nd.gaussian_filter1d(P[:,0],7,mode='nearest');zs_=nd.gaussian_filter1d(P[:,1],7,mode='nearest');L=np.r_[0,np.cumsum(np.hypot(np.diff(xs),np.diff(zs_)))];n=int(L[-1]//13);u=np.linspace(0,L[-1],n+1);x=np.interp(u,L,xs);z=np.interp(u,L,zs_);y=np.minimum.accumulate(np.array([h[max(0,int(c)-S.Z0-2):int(c)-S.Z0+3,int(a)-S.X0-2:int(a)-S.X0+3].min() for a,c in zip(x,z)]));A=np.interp(u,L,P[:,3])
riv=[[round(a,1),round(c,1),round(max(e-.1,.62),2),round(.45+1.3*(k/7e4)**.5,2),round(1.1 if e>19 else .6 if e>6 else .3,2)] for a,c,e,k in zip(x,z,y,A)]
dx,dz=x[-1]-x[-3],z[-1]-z[-3];l=np.hypot(dx,dz);
# de laatste meters over het strand tot in zee
e=[x[-1],z[-1]]
for k in range(1,5): e=[e[0]+dx/l*6,e[1]+dz/l*6];riv.append([round(e[0],1),round(e[1],1),[.58,.5,.42,.3][k-1],round(1.8+.25*k,2),.2])
b=nd.gaussian_filter(np.where(M,D,-Dz),5);aan={}
d['aanleg']['B'].update(x=341,z=-1);VAST=dict(A=dict(naar=[1,0]),B=dict(naar=[-1,0],schip=[384,1],vaart=[[560,-70],[510,-34],[462,-12],[424,-3]]),C=dict(naar=[.18,-.98]))
for a,p in d['aanleg'].items():
    # het punt op de waterlijn het dichtst bij de gekozen plaats, en de lijn 42 m naar beide kanten
    g=(h>.12);rand=g&~nd.binary_erosion(g);J,I=np.nonzero(rand);X=I+S.X0;Z=J+S.Z0;k=np.argmin(np.hypot(X-p['x'],Z-p['z']));px,pz=float(X[k]),float(Z[k]);R=np.hypot(X-px,Z-pz)<48;j,i=int(pz-S.Z0),int(px-S.X0);gz,gx=np.gradient(nd.gaussian_filter(b,4));v=np.array([gx[j,i],gz[j,i]]);v/=np.hypot(*v);v=np.array(VAST[a]['naar'],float)
    # links naar rechts gezien van zee naar land: rechts = naar gedraaid over 90 graden (x oost, z zuid)
    rx=np.array([-v[1],v[0]]);tak={}
    for X_,Z_ in zip(X[R],Z[R]):
        s=(X_-px)*rx[0]+(Z_-pz)*rx[1];o=(X_-px)*v[0]+(Z_-pz)*v[1];e_=int(round(s/5))
        if abs(s)<=42 and (e_ not in tak or abs(o)<abs(tak[e_][1])): tak[e_]=(s,o,float(X_),float(Z_))
    lijn=[[tak[t][2],tak[t][3]] for t in sorted(tak)];
    diep=[(r,round(float(h[int(np.clip(round(pz-v[1]*r)-S.Z0,0,S.NZ-1)),int(np.clip(round(px-v[0]*r)-S.X0,0,S.NX-1))]),1)) for r in(2,6,12,20,30,40,50,60,70,85)]
    print(a,(px,pz),v.round(2),len(lijn),'diepte',diep);aan[a]=dict(x=px,z=pz,naar=v.round(3).tolist(),soort=p['soort'],lijn=lijn,**{k:w_ for k,w_ in VAST[a].items() if k!='naar'},kamp=[[c['x'],c['z'],c['kar']] for c in p['kamp']])
json.dump(dict(rivier=riv,bron=d['bron'],aanleg=aan,lagen=dict(top=S.TOP,west=S.WEST,zuid=60,dip=S.DIP,richt=S.RICHT,grens=S.GRENS),kaart=dict(x0=S.X0,z0=S.Z0,nx=S.NX,nz=S.NZ)),open('spel.json','w'));h.astype('<f4').tofile('spel.bin');print(len(riv),riv[0],riv[-6:])
