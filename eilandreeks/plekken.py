"""Zoekt op elk eiland aanlegplaatsen, kampplaatsen en dorpsplaatsen, en gaat na of alles te voet of klimmend bereikbaar is.
   Regels (helling = hoogte per meter, over 4 m): tot 0,55 stappen, tot 0,9 klimmen, steiler niet. Onbereikbare stukken krijgen een opgang: een geul langs de minst steile weg."""
import heapq,sys,json,math,os,numpy as np
from numba import njit
from scipy import ndimage as nd
from reeks import REEKS
C=4.;N=361;HALF=720.;STAP=.55;KLIM=.9;ax=np.arange(N)*C-HALF;X,Z=np.meshgrid(ax,ax)
def glad(a,b,v): t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
@njit(cache=True)
def loop(h,ok,bron,maxh,straf):
    """kortste weg in meter vanaf de bron; klimmen telt vijf keer. straf: ook steiler mag, maar kost veel (om een opgang te zoeken)"""
    n=h.shape[0];d=np.full(n*n,1e9);van=np.full(n*n,-1);H=h.ravel();O=ok.ravel();q=[(0.,0)];q.pop()
    for k in range(n*n):
        if bron.ravel()[k]: d[k]=0.;heapq.heappush(q,(0.,k))
    while q:
        a,k=heapq.heappop(q)
        if a>d[k]: continue
        i=k%n;j=k//n
        for dj in(-1,0,1):
            for di in(-1,0,1):
                x=i+di;y=j+dj
                if(di==0 and dj==0) or x<0 or y<0 or x>=n or y>=n: continue
                m=y*n+x
                if not O[m]: continue
                L=4.*(1.4142 if di and dj else 1.);s=abs(H[m]-H[k])/L
                if s>maxh and not straf: continue
                c=L*(1+s*2) if s<=.55 else L*5
                if straf and s>.5: c=L*(5+60*(s-.5))
                if a+c<d[m]: d[m]=a+c;van[m]=k;heapq.heappush(q,(a+c,m))
    return d.reshape(n,n),van
def zones(h,land,steil):
    """vlakke of zacht hellende stukken van minstens 0,35 ha: plateaus en valleien"""
    v=nd.binary_opening(land&(steil<.3)&(h>2),iterations=2);L,k=nd.label(v);g=nd.sum(np.ones_like(h),L,range(1,k+1))*C*C/1e4;return L,[i+1 for i in range(k) if g[i]>=.2],g
def opgang(h,land,start,doel):
    d,van=loop(h,land,start,9.,True);dd=np.where(doel,d,1e9);k=int(np.argmin(dd));
    if dd.ravel()[k]>=1e9: return h,False
    P=[]
    while k>=0: P.append(k);k=van[k]
    P=np.array(P[::-1]);y=h.ravel()[P].copy();j,i=P//N,P%N;L=np.r_[0,np.cumsum(np.hypot(np.diff(i),np.diff(j))*C)]
    # vlak het lengteprofiel af tot hoogstens 0,45: gemiddelde van de hoogste en laagste toegelaten lijn
    bo=np.array([np.min(y+.45*abs(L-l)) for l in L]);on=np.array([np.max(y-.45*abs(L-l)) for l in L]);p=(bo+on)/2
    lijn=np.zeros(N*N,bool);lijn[P]=True;hp=np.zeros(N*N);hp[P]=p;af,ix=nd.distance_transform_edt(~lijn.reshape(N,N),return_indices=True);af*=C;T=hp.reshape(N,N)[tuple(ix)];w=1-glad(3,16,af);diff=abs(T-h)
    return np.where(land&(w>0),h*(1-w)+T*w,h),True
def rand_eig(q,h,steil):
    """kenmerken van elk punt van de kust"""
    zee,M=q['zee'],q['M'];kust=M&nd.binary_dilation(zee);js,is_=np.nonzero(kust);R=[]
    hoeken=np.arange(24)*math.pi/12;af=np.arange(3,75)
    for j,i in zip(js,is_):
        o=0;ver=[]
        for a in hoeken:
            x=np.clip((i+af*math.cos(a)).astype(int),0,N-1);y=np.clip((j+af*math.sin(a)).astype(int),0,N-1);t=~zee[y,x];o+=t.any()
        a_,b_=slice(max(0,j-3),j+4),slice(max(0,i-3),i+4);A_,B_=slice(max(0,j-12),j+13),slice(max(0,i-12),i+13);m=M[a_,b_]
        R.append((i,j,o/24,float(q['strand'][a_,b_][m].mean()),float(steil[a_,b_][m].mean()),float(np.percentile(h[a_,b_][m],85)),float(h[A_,B_][M[A_,B_]].max()),float(q['A'][a_,b_][m].max())))
    return np.array(R)
SOORT=dict(kreek=('Beschutte kreek','de boot ligt er rustig, ook bij veel wind'),monding=('Beekmonding','zoet water vlak bij de boot'),zand=('Zandstrand','makkelijk aan land met zware last'),kiezel=('Kiezelstrand onder de klif','herkenbaar vanaf zee, weinig vlakke grond aan het water'),rots=('Rotsinham','diep water tot aan de kant, daarna steil omhoog'),plaat=('Vlakke rotskust','open en winderig, met ruim zicht'),baai=('Open baai','breed en makkelijk te vinden, matig beschut'))
def soort(r,drem):
    i,j,lu,st,he,laag,top,A=r;u={}
    u['kreek']=glad(.74,.9,lu)*glad(.5,.2,he)
    u['monding']=glad(drem*.45,drem*.9,A)*glad(.35,.12,he)
    u['zand']=glad(.35,.75,st)*glad(.2,.08,he)
    u['kiezel']=glad(14,26,top-laag)*glad(8,3,laag)*glad(.5,.25,he)*.95
    u['rots']=glad(.28,.5,he)*glad(1.1,.75,he)*glad(.42,.56,lu)*.9
    u['plaat']=glad(.5,.33,lu)*glad(.35,.15,he)*.85
    u['baai']=glad(.54,.62,lu)*glad(.8,.72,lu)*glad(.25,.1,he)*.72
    return u
BOOM=dict(graniet=['kurkeik','steeneik','zeeden'],leisteen=['kastanje','kurkeik','zeeden'],kalk=['steeneik','olijf','aleppoden'],kalkklei=['donzige eik','olijf','aleppoden'],zandsteen=['parasolden','steeneik','zeeden'],klei=['parasolden','eik','olijf'],tuf=['steeneik','olijf','parasolden'],lava=['steeneik','olijf','zeeden'])
def doe(e):
    q=dict(np.load(f"uit/{e['id']}.npz"));h=q['h'].astype(float);land=~q['zee'];M=q['M'];drem=float(q['drem']);nop=0;eig=lambda:np.hypot(*np.gradient(nd.gaussian_filter(h,1.),C))
    laag=land&(q['D']<6)&(h<4)   # aan land komen kan waar de kust laag is
    for ronde in range(14):
        steil=eig();L,z,g=zones(h,land,steil)
        # vertrek: het grootste te voet verbonden stuk per eilanddeel
        d,_=loop(h,land,laag,KLIM,False);mis=[i for i in z if d[L==i].min()>=1e9]
        if not mis: break
        h,ok=opgang(h,land,laag,L==mis[0]);nop+=1
    steil=eig();R=rand_eig(q,h,steil);U=[soort(r,drem) for r in R]
    # aanlegplaatsen: verschillend van soort, ver uit elkaar, met een weg landinwaarts en drie kampplaatsen
    zw=nd.uniform_filter((steil<.24).astype(float),7);Dw=nd.distance_transform_edt(q['A']<drem*.4)*C;bosw=nd.uniform_filter(q['vocht'],9);hg=nd.gaussian_filter(h,14);uitz=h-hg
    basis=M&(zw>.72)&(h>3)&(q['D']>22)&(q['rots']<.55)&(Dw>9)
    def kampen(i,j,bezet):
        br=np.zeros((N,N),bool);br[j,i]=True;d,_=loop(h,land,br,KLIM,False);w=1.1*zw+.5*glad(130,20,Dw)+.35*glad(.3,.6,bosw)-0;w=np.where(basis&(d>70)&(d<560),w,-9);dv,_=loop(h,land,br,STAP,False);uit=[];X_=X;gebr=set()
        for b in bezet: w[np.hypot(X-b[0],Z-b[1])<95]=-9
        for wens in(130,240,370):
            # verkies een plek met een ander karakter dan de vorige
            kar=np.full((N,N),'open',dtype='<U6');kar[bosw>.52]='bos';kar[uitz>5]='rug';kar[nd.maximum_filter(steil,9)>.62]='wand';kar[(h>12)&(zw>.95)&(uitz>1)&(uitz<=5)]='tafel';kar[Dw<34]='beek';kar[(q['D']<55)&(Dw>=34)]='zee';w2=w-.6*np.isin(kar,list(gebr))-abs(d-wens)/260;k=np.unravel_index(np.argmax(w2),w2.shape)
            if w2[k]<-2: break
            gebr.add(str(kar[k]));uit.append((float(X[k]),float(Z[k]),float(h[k]),str(kar[k]),round(float(d[k])/10)*10,round(float(Dw[k])/10)*10,bool(dv[k]>=1e9)));w[np.hypot(X-X[k],Z-Z[k])<85]=-9
        return uit
    kies=[];bezet=[];gebr={};af=np.ones(len(R));omtrek=len(R)*C;minaf=max(150,min(330,.17*omtrek/1.3))
    voet,_=loop(h,land,laag,STAP,False);delen,nd_=nd.label(land);gr=nd.sum(land,delen,range(1,nd_+1))
    for t in range(40):
        if len(kies)==3: break
        best=None
        for k,(r,u) in enumerate(zip(R,U)):
            if af[k]<=0: continue
            for s_,v in u.items():
                p=v*(.32 if s_ in gebr else 1)*af[k]
                if e['id']=='b5' and len(kies)==2 and len({delen[int(c[1]),int(c[0])] for c in kies})==1 and delen[int(r[1]),int(r[0])]==delen[int(kies[0][1]),int(kies[0][0])]: p*=.05
                if p>.12 and (best is None or p>best[0]): best=(p,k,s_)
        if best is None: break
        p,k,s_=best;i,j=int(R[k][0]),int(R[k][1]);K=kampen(i,j,bezet);dd=np.hypot(R[:,0]-i,R[:,1]-j)*C
        if len(K)<3: af[dd<(28 if t<25 else 50)]=0;continue
        gebr[s_]=1;bezet+=K;kies.append((i,j,s_,R[k],K));af[dd<minaf]=0
    # bereikbaarheid vanaf de gekozen aanlegplaatsen, niet vanaf eender welk punt van de kust
    va=np.zeros((N,N),bool)
    for c in kies: va[c[1],c[0]]=True
    voet,_=loop(h,land,va,STAP,False);vol,_=loop(h,land,va,KLIM,False);L,z,g=zones(h,land,steil);tv=[i for i in z if voet[L==i].min()<1e9]
    # vanaf de aanlegplaatsen gezien
    # dorpsplaatsen: samenhangend bebouwbaar stuk (ook helling), water binnen 170 m of een bron onder de rots
    bw=land&M&(steil<.42)&(h>3)&(q['D']>16)&(q['rots']<.6);sc=nd.uniform_filter(bw.astype(float),23)*1.5+nd.uniform_filter((land&(steil<.2)&(q['rots']<.5)).astype(float),45)*.9-np.minimum(Dw,300)/600;sc[~bw|(vol>=1e9)]=-9;dorp=[];hm=nd.uniform_filter(steil,23)
    while len(dorp)<9:
        if len(dorp)>=6 and sum(d[3]=='helling' for d in dorp)<3: sc[hm<=.19]=-9   # minstens drie kansen om tegen de flank te bouwen, waar die er zijn
        k=np.unravel_index(np.argmax(sc),sc.shape)
        if sc[k]<(.8 if len(dorp)>=6 else 1.02): break
        hs=float(nd.uniform_filter(steil,23)[k]);dorp.append([round(float(X[k])),round(float(Z[k])),round(float(h[k]),1),'helling' if hs>.19 else 'vlak']);sc[np.hypot(X-X[k],Z-Z[k])<135]=-9
    b=BOOM[e['steen']];A=[]
    for a,(i,j,s_,r,K) in enumerate(kies):
        lu='goed beschut' if r[2]>.72 else 'matig beschut' if r[2]>.5 else 'open voor de wind'
        A.append(dict(x=round(float(X[j,i])),z=round(float(Z[j,i])),h=round(float(h[j,i]),1),soort=s_,naam=SOORT[s_][0],eigen=SOORT[s_][1],luwte=lu,kamp=[dict(x=round(k[0]),z=round(k[1]),h=round(k[2],1),kar=k[3],weg=k[4],water=k[5],klim=k[6],boom=b[(n+a)%3]) for n,k in enumerate(K)]))
    os.makedirs('paden',exist_ok=True)
    if nop: np.savez_compressed(f"paden/{e['id']}.npz",h=h)
    return e['id'],dict(aanleg=A,dorp=dorp,vlakken=len(z),voet=len(tv),klim=sum(vol[L==i].min()<1e9 for i in z)-len(tv),mis=sum(vol[L==i].min()>=1e9 for i in z),landvoet=round(100*float((voet<1e9)[land].mean())),landklim=round(100*float((vol<1e9)[land].mean())),ver=round(float(np.percentile(vol[land&(vol<1e9)],98))),opgang=nop)
if __name__=='__main__':
    from multiprocessing import Pool
    L=[e for e in REEKS if not sys.argv[1:] or e['id'] in sys.argv[1:]];doe(L[0]) 
    with Pool(4) as p: U=p.map(doe,L,chunksize=1)
    c=json.load(open('uit/plekken.json')) if os.path.exists('uit/plekken.json') else {};c.update(U);json.dump(c,open('uit/plekken.json','w'),default=int)
    for i,u in U: print(i,'vlakken',u['vlakken'],'voet',u['voet'],'klim',u['klim'],'mis',u['mis'],'opgang',u['opgang'],'land% voet/klim',u['landvoet'],u['landklim'],'ver',u['ver'],'dorp',len(u['dorp']),[d[3][0] for d in u['dorp']],'|',*[f"{a['naam']}({a['luwte'][:4]}):"+','.join(f"{k['kar']}{k['weg']}" for k in a['kamp']) for a in u['aanleg']])
