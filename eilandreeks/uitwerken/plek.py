"""Water, aanlegplaatsen en kampplaatsen, en de gegevens voor het spel. Gebruik: python3 plek.py <id> <map>; leest land.npz, schrijft plek.json, spel.bin en spel.json. Loopregels van het spel: 0,78 te voet."""
import sys,os,json,math,heapq,numpy as np
from scipy import ndimage as nd
from numba import njit
sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','schuin'),'/home/user/reeks']
from schuin import glad,ruis,lijnstuk
from reeks import REEKS
from ontwerp import ONTWERP
@njit(cache=True)
def loop(h,ok,bk,maxh):
    m,n=h.shape;d=np.full(n*m,1e9);H=h.ravel();O=ok.ravel();q=[(0.,0)];q.pop()
    for k in bk: d[k]=0.;heapq.heappush(q,(0.,k))
    while q:
        a,k=heapq.heappop(q)
        if a>d[k]: continue
        i=k%n;j=k//n
        for dj in(-1,0,1):
            for di in(-1,0,1):
                x=i+di;y=j+dj
                if(di==0 and dj==0) or x<0 or y<0 or x>=n or y>=m: continue
                e=y*n+x
                if not O[e]: continue
                L=2.*(1.4142 if di and dj else 1.);s=abs(H[e]-H[k])/L
                if s>maxh: continue
                c=L*(1+s)
                if s>.6: c+=L*5
                if a+c<d[e]: d[e]=a+c;heapq.heappush(q,(a+c,e))
    return d.reshape(m,n)
id,map_=sys.argv[1:3];O=ONTWERP[id];e=next(q for q in REEKS if q['id']==id);q=dict(np.load(map_+'/land.npz'));X0,Z0=int(q['X0']),int(q['Z0']);h1=q['h'].astype(float);M1=q['M'];NZ,NX=h1.shape
h=h1[::2,::2];M=M1[::2,::2];D=q['D'][::2,::2];m,n=h.shape;X,Z=np.meshgrid(X0+np.arange(n)*2.,Z0+np.arange(m)*2.);grond=nd.uniform_filter(np.hypot(*np.gradient(h1)),3)[::2,::2];voet=M&(grond<=.78)
kl=lambda x,z:int(round((z-Z0)/2))*n+int(round((x-X0)/2))
def dichtst(mask,x,z): d=np.hypot(X-x,Z-z)+1e4*~mask;k=np.unravel_index(np.argmin(d),d.shape);return float(X[k]),float(Z[k])
weg=lambda p:loop(h,voet,np.array([kl(*p)]),.78)
# de beek: van de monding telkens het grootste gebied stroomop
A1=q['A'];rec=q['rec'];kind={}
for a in np.nonzero(M1.ravel())[0]: kind.setdefault(int(rec[a]),[]).append(int(a))
J,I=np.nonzero(M1&(q['D']<2.5)&(np.hypot(*np.meshgrid(np.arange(NX)+X0-O['mond'][0],np.arange(NZ)+Z0-O['mond'][1]))<40));k=np.argmax(A1[J,I]);a=J[k]*NX+I[k];P=[a];Af=A1.ravel();grens=O.get('bron',3500)
while True:
    K=[b for b in kind.get(a,[]) if b!=a]
    if not K: break
    b=max(K,key=lambda c:Af[c])
    if 'stop' in O and np.hypot(b%NX+X0-O['stop'][0],b//NX+Z0-O['stop'][1])<O['stop'][2]: break   # hier komt de beek uit een meer
    if Af[b]<grens: break
    P.append(b);a=b
beek=[(int(p%NX)+X0,int(p//NX)+Z0,float(h1.ravel()[p]),float(Af[p])) for p in P][::-1]
# bronnen: waar het land een holte vormt en de beek nog niet is; in graniet en lei komt water uit de barsten aan het begin van een dal, in kalk laag aan de rand
hol=nd.gaussian_filter(h,9)-h;S=np.where(M&(D>26)&(grond<.6)&(h>2),hol*1.2+.5*np.log(A1[::2,::2]+1)-(h-h.min())*O.get('laag',.0)+ruis(77,40,3,X,Z)*1.5,-99);
for x,z,R in O.get('droog',[]): S[np.hypot(X-x,Z-z)<R]=-99
bp=np.array([b[:2] for b in beek[::6]],float)
for x,z in bp: S[np.hypot(X-x,Z-z)<30]=-99
bron=[list(v) for v in O.get('bronnen',[])]
while len(bron)<O.get('aantal',10):
    k=np.unravel_index(np.argmax(S),S.shape)
    if S[k]<-3: break
    bron.append((float(X[k]),float(Z[k])));S[np.hypot(X-X[k],Z-Z[k])<95]=-99
nat=np.zeros_like(M)
for x,z,y,a in beek: nat[int(round((z-Z0)/2)),int(round((x-X0)/2))]=True
wl=nd.distance_transform_edt(~nat)*2
for x,z in bron: wl=np.minimum(wl,np.hypot(X-x,Z-z))
zones,nz=nd.label(nd.binary_opening(M&(grond<.3)&(h>2),iterations=3));g=nd.sum(M,zones,range(1,nz+1))*4/1e4;Zs=[i+1 for i in range(nz) if g[i]>.12];zw=nd.uniform_filter((grond<.24).astype(float),9);hel=nd.gaussian_filter(grond,3);bz=[];aan={}
b_=nd.gaussian_filter(np.where(M1,q['D'],-nd.distance_transform_edt(~M1)),5);uz=h-nd.gaussian_filter(h,18);kar=np.full(M.shape,'open',dtype='<U6');kar[uz>1.4]='rug';kar[nd.maximum_filter(grond,21)>1.1]='wand';kar[(wl<30)]='beek';kar[(D<60)&(h<9)]='zee'
for a,v in O['aanleg'].items():
    g1=h1>.12;rand=g1&~nd.binary_erosion(g1)&M1;J,I=np.nonzero(rand);x=I+X0;z=J+Z0;k=np.argmin(np.hypot(x-v['x'],z-v['z']));px,pz=float(x[k]),float(z[k]);N=np.array(v['naar'],float);N/=np.hypot(*N);R=np.hypot(x-px,z-pz)<48;rx=np.array([-N[1],N[0]]);tak={}
    for x_,z_ in zip(x[R],z[R]):
        s=(x_-px)*rx[0]+(z_-pz)*rx[1];o=(x_-px)*N[0]+(z_-pz)*N[1];t=int(round(s/5))
        if abs(s)<=42 and (t not in tak or abs(o)<abs(tak[t][0])): tak[t]=(o,float(x_),float(z_))
    lijn=[list(tak[t][1:]) for t in sorted(tak)];op=lambda x,z:float(h1[int(np.clip(round(z)-Z0,0,NZ-1)),int(np.clip(round(x)-X0,0,NX-1))]);print(a,(px,pz),'lijn',len(lijn),'diepte',[(r,round(op(px-N[0]*r,pz-N[1]*r),1)) for r in(2,6,12,20,30,40,50,60,70,85)])
    p=dichtst((D>3)&(D<8)&voet,px+N[0]*5,pz+N[1]*5);dv=weg(p);K=[];gebr=set();ander=np.min([np.hypot(X-w['x'],Z-w['z']) for b,w in O['aanleg'].items() if b!=a],axis=0)>np.hypot(X-px,Z-pz)*1.1;basis=(zw>.7)&(hel<.25)&(D>22)&(h>2.6)&(wl>9)&(dv<390)&(dv>50)&ander
    for x,z,R in O.get('nietkamp',[]): basis&=np.hypot(X-x,Z-z)>R
    for wens,mw in((120,46),(230,85),(330,108)):
        for mw_ in(mw,200):   # geen water in de buurt: dan legt eiland-groot.mjs er een kleine bron bij
            w=np.where(basis&(wl<mw_),zw-abs(dv-wens)/170-.5*np.isin(kar,list(gebr))-hel*1.2,-9)
            for b in bz: w[np.hypot(X-b[0],Z-b[1])<80]=-9
            j=np.unravel_index(np.argmax(w),w.shape)
            if w[j]>-5: break
        if w[j]<-5: print(a,'GEEN KAMP',wens);continue
        gebr.add(str(kar[j]));bz.append((X[j],Z[j]));K.append(dict(x=float(X[j]),z=float(Z[j]),h=round(float(h[j]),1),kar=str(kar[j]),weg=round(float(dv[j])),water=round(float(wl[j])),helling=round(float(hel[j]),2)))
    print('  land te voet %',round(100*(dv[M]<1e8).mean()),'vlakke stukken',[round(float((dv[zones==i]<1e8).mean()),1) for i in Zs]);[print('   ',c) for c in K];aan[a]=dict(x=px,z=pz,naar=N.round(3).tolist(),soort=v['soort'],lijn=lijn,**{c:v[c] for c in('vaart','schip') if c in v},kamp=K)
json.dump(dict(beek=beek,bron=bron,aanleg=aan),open(map_+'/plek.json','w'))
# de beek in het spel: om de 13 m een punt, gelijkmatig dalend, tot in zee
B=np.array(beek,float);xs=nd.gaussian_filter1d(B[:,0],7,mode='nearest');zs=nd.gaussian_filter1d(B[:,1],7,mode='nearest');L=np.r_[0,np.cumsum(np.hypot(np.diff(xs),np.diff(zs)))];u=np.linspace(0,L[-1],int(L[-1]//13)+1);x=np.interp(u,L,xs);z=np.interp(u,L,zs);y=np.minimum.accumulate(np.array([h1[max(0,int(c)-Z0-2):int(c)-Z0+3,int(a)-X0-2:int(a)-X0+3].min() for a,c in zip(x,z)]));A=np.interp(u,L,B[:,3])
riv=[[round(a,1),round(c,1),round(max(f-.1,.62),2),round(.45+1.3*(k/7e4)**.5,2),round(1.1 if f>19 else .6 if f>6 else .3,2)] for a,c,f,k in zip(x,z,y,A)];dx,dz=x[-1]-x[-3],z[-1]-z[-3];l=np.hypot(dx,dz);f=[x[-1],z[-1]]
for k in range(1,5): f=[f[0]+dx/l*6,f[1]+dz/l*6];riv.append([round(f[0],1),round(f[1],1),[.58,.5,.42,.3][k-1],round(1.8+.25*k,2),.2])
for v in aan.values(): v['kamp']=[[c['x'],c['z'],c['kar']] for c in v['kamp']]
json.dump(dict(rivier=riv,bron=bron,aanleg=aan,kaart=dict(x0=X0,z0=Z0,nx=NX,nz=NZ),**({'lagen':O['lagen']} if 'lagen' in O else {})),open(map_+'/spel.json','w'));h1.astype('<f4').tofile(map_+'/spel.bin');print('beek',len(riv),riv[0],riv[-5],'bronnen',bron)
