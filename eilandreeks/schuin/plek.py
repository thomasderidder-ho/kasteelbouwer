"""bronnen, beek, aanlegplaatsen en kampplaatsen op Schuine lagen; bereikbaarheid op 1 m met de grenzen van het spel"""
import json
from fijn import *
from beeld import kleuren
@njit(cache=True)
def loop(h,ok,bk,bv,maxh,klim):
    m,n=h.shape;d=np.full(n*m,1e9);H=h.ravel();O=ok.ravel();van=np.full(n*m,-1);q=[(0.,0)];q.pop()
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
                if a+c<d[e]: d[e]=a+c;van[e]=k;heapq.heappush(q,(a+c,e))
    return d.reshape(m,n),van
q=dict(np.load('schuin.npz'));h1=q['h'].astype(float);M1=q['M'];h=h1[::2,::2];M=M1[::2,::2];La=q['laag'][::2,::2];D=q['D'][::2,::2];A=q['A'][::2,::2];m,n=h.shape;X,Z=np.meshgrid(X0+np.arange(n)*2.,Z0+np.arange(m)*2.)
gr=np.hypot(*np.gradient(h1));grond=nd.uniform_filter(gr,3)[::2,::2];voet=M&(grond<=.78);klim=M&(grond<=.85);kl=lambda x,z:int(round((z-Z0)/2))*n+int(round((x-X0)/2))
def weg(p,ok=None): return loop(h,voet if ok is None else ok,np.array([kl(*p)]),0,.78 if ok is None else .85,0)
def maak_water():
    # beek: van de bovenste bron tot de zandbaai, langs het laagste pad
    A1=q['A'];rec=q['rec'];kust=[(j,i) for j in range(NZ) for i in range(NX) if 0]
    # monding = natste punt aan zee in de zuidbaai
    vak=(q['M'])&(q['D']<2.5);J,I=np.nonzero(vak);x=J*0+I+X0;z=J+Z0;ok=(x>0)&(x<190)&(z>120);k=np.argmax(np.where(ok,A1[J,I],0));mond=(J[k],I[k])
    # stroomop: telkens het grootste gebied
    van={};R=rec
    kind={}
    for a in np.nonzero(q['M'].ravel())[0]: kind.setdefault(int(R[a]),[]).append(int(a))
    a=mond[0]*NX+mond[1];P=[a];Af=A1.ravel()
    while True:
        K=[b for b in kind.get(a,[]) if b!=a]
        if not K: break
        b=max(K,key=lambda c:Af[c])
        if Af[b]<1400: break
        P.append(b);a=b
    return [(int(p%NX)+X0,int(p//NX)+Z0,float(h1.ravel()[p]),float(Af[p])) for p in P][::-1]
beek=maak_water()
# bronnen: waar de kap op de klei ligt, het liefst in een holte; de beek begint aan een bron
kr=nd.binary_dilation(La==1,iterations=2)&(La==2)&M&(D>14);hol=nd.gaussian_filter(h,12)-h;S=np.where(kr,hol+.002*np.sqrt(A)+ruis(77,40,3,X,Z)*1.5,-99);S[grond>.75]=-99;bron=[]
b0=[p for p in beek if La[int((p[1]-Z0)/2),int((p[0]-X0)/2)]==2];b0=b0[0] if b0 else beek[0]
while len(bron)<11:
    k=np.unravel_index(np.argmax(S),S.shape)
    if S[k]<-3: break
    bron.append((float(X[k]),float(Z[k])));S[np.hypot(X-X[k],Z-Z[k])<85]=-99
if __name__=='__main__':
    print('beek',len(beek),beek[0],beek[-1],'begin klei',b0);print('bronnen',bron)
    zones=nd.label(nd.binary_opening(M&(grond<.3)&(h>2),iterations=3));g=nd.sum(M,zones[0],range(1,zones[1]+1))*4/1e4;Zs=[i+1 for i in range(zones[1]) if g[i]>.12];print('vlakke stukken ha',[round(float(g[i-1]),2) for i in Zs])
    nat=np.zeros_like(M);
    for x,z,y,a in beek:
        if a>9000 and y<30: nat[int(round((z-Z0)/2)),int(round((x-X0)/2))]=True
    AP=dict(A=(-500,60,'kiezel','matig beschut'),B=(345,6,'kreek','goed beschut'),C=(80,200,'zand','matig beschut'));uit={}
    extra=dict(B=[(300,-34)],A=[(-398,60)],C=[(232,120)]).items()
    for a,l in extra: bron.extend(l)
    zw=nd.uniform_filter((grond<.22).astype(float),9);hel=nd.gaussian_filter(grond,3);wl=nd.distance_transform_edt(~nat)*2
    for x,z in bron: wl=np.minimum(wl,np.hypot(X-x,Z-z))
    bz=[]
    for a,(x,z,so,lu) in AP.items():
        dd=np.hypot(X-x,Z-z)+1e3*~((D>1)&(D<4.5)&voet);k=np.unravel_index(np.argmin(dd),dd.shape);p=(float(X[k]),float(Z[k]));dv,_=weg(p)
        ber=[round(float((dv[zones[0]==i]<1e8).mean()),2) for i in Zs];K=[]
        kar=np.full(M.shape,'open',dtype='<U6');uz=h-nd.gaussian_filter(h,18);kar[(La==1)&(uz>1.2)]='rug';kar[nd.maximum_filter(grond,21)>1.1]='wand';kar[(La==2)&(wl<40)]='beek';kar[(D<60)&(h<9)]='zee';kar[(La==1)&(h>28)&(uz<=1.2)]='tafel'
        basis=(zw>.72)&(hel<.24)&(D>22)&(h>2.6)&(wl>9)&(dv<390)&(dv>55);gebr=set()
        for wens,mw in((120,46),(230,75),(330,108)):
            eigen=np.min([np.hypot(X-v[0],Z-v[1]) for b_,v in AP.items() if b_!=a],axis=0)>np.hypot(X-x,Z-z)*1.15
            ba=basis&eigen if not(a=='C' and wens==120) else (La==2)&(zw>.35)&(hel<.30)&(D>28)&(h>3)&(wl>9)&(dv<210)&(dv>45)&eigen&(X>20)
            w=np.where(ba&(wl<mw),zw-abs(dv-wens)/170-.5*np.isin(kar,list(gebr))-hel*1.2,-9)
            for b in bz: w[np.hypot(X-b[0],Z-b[1])<80]=-9
            j=np.unravel_index(np.argmax(w),w.shape)
            if w[j]<-5: print(a,'geen kamp',wens);continue
            gebr.add(str(kar[j]));bz.append((X[j],Z[j]));K.append(dict(x=float(X[j]),z=float(Z[j]),h=round(float(h[j]),1),kar=str(kar[j]),weg=round(float(dv[j])),water=round(float(wl[j])),klim=False,laag=int(La[j]),helling=round(float(hel[j]),2)))
        uit[a]=dict(x=p[0],z=p[1],soort=so,luwte=lu,kamp=K);print(a,p,'land te voet %',round(100*(dv[M]<1e8).mean()),'vlakke stukken',ber);[print('   ',k) for k in K]
    json.dump(dict(c1=dict(aanleg=[dict(naam=a,**v) for a,v in uit.items()])),open('plekken.json','w'),indent=1);json.dump(dict(beek=beek,bron=bron,aanleg=uit),open('schuin.json','w'))
