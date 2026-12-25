"""Een eiland uit de grove reeks (4 m) naar het spel (1 m). Gebruik: python3 land.py <id> <uitmap>; leest /home/user/reeks/uit/<id>.npz (gemaakt met ../maak.py).
   Per gesteente andere verfijning: graniet = ronde koppen en blokken langs barsten, lei = schuine platen, kalk = banken, klei = zacht en duinen, tuf en lava = lagen en stromen.
   Uitvoer: <uitmap>/land.npz met hoogte, land, strand en afwatering. Daarna plek.py (water, landingen, kampen)."""
import sys,os,math,numpy as np
from scipy import ndimage as nd
sys.path[:0]=[os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'),'/home/user/reeks',os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','schuin')]
from schuin import glad,ruis,stroom,snij,lijnstuk
from reeks import REEKS
from ontwerp import ONTWERP
TALUD=dict(graniet=1.5,leisteen=1.05,kalk=2.4,klei=.5,tuf=1.5,lava=1.1)
def stort(h,T,n,deel=.2):
    for _ in range(n):
        d=np.zeros_like(h)
        for s,a in((1,0),(-1,0),(1,1),(-1,1)):
            o=np.roll(h,s,a);t=np.maximum(0,h-o-T)*deel;d-=t;d+=np.roll(t,-s,a)
        h=h+d
    return h
def kaart(M):
    """kleinste kaart met minstens 26 m zee rondom, lengte en breedte een veelvoud van 84 m"""
    J,I=np.nonzero(M);u=[]
    for a in(I,J):
        x0,x1=a.min()*4-720,a.max()*4-720;n=math.ceil((x1-x0+52)/84)*84;u+=[int(round((x0+x1-n)/2/2)*2),n+1]
    return u[0],u[2],u[1],u[3]
def maak(id):
    e=next(q for q in REEKS if q['id']==id);O=ONTWERP.get(id,dict(strand=[]));steen=e['steen'];q=np.load(f'/home/user/reeks/uit/{id}.npz');h4=q['h'].astype(float);M4=q['M'];X0,Z0,NX,NZ=kaart(M4);zaad=e['zaad']
    X,Z=np.meshgrid(X0+np.arange(NX)*1.,Z0+np.arange(NZ)*1.);r=lambda k,s,n=4:ruis(zaad+300+k,s,n,X,Z);T=TALUD.get(steen,1.5)
    # de kust en de hellingen kronkelen fijner dan een cel van 4 m
    w=O.get('kronkel',9);wx=X+(r(1,34)-.5)*w*2+(r(2,11,3)-.5)*w*.6;wz=Z+(r(3,34)-.5)*w*2+(r(4,11,3)-.5)*w*.6;pak=lambda a,o:nd.map_coordinates(a,[(wz+720)/4,(wx+720)/4],order=o,mode='nearest')
    M=pak(nd.gaussian_filter(M4.astype(float),.9),1)>.5;
    for v in O.get('stromen',[]): d,t=lijnstuk(v['l'],X+(r(40,24,3)-.5)*22,Z+(r(41,24,3)-.5)*22);M|=d<(v['b'][0]+(v['b'][1]-v['b'][0])*t)*(.75+.5*r(42,17,2))   # een lavastroom die in zee liep, maakt nieuw land
    L,k=nd.label(M);gr=nd.sum(M,L,range(1,k+1));M=nd.binary_fill_holes(np.isin(L,[i+1 for i in range(k) if gr[i]==gr.max() or gr[i]>60]))
    land=np.where(M4,h4,0);ix=nd.distance_transform_edt(~M4,return_indices=True)[1];land=h4[tuple(ix)];h=np.maximum(pak(nd.gaussian_filter(land,.55),3),.4);D=nd.distance_transform_edt(M);Dz=nd.distance_transform_edt(~M);zee=~M
    for v in O.get('vlak',[]): d=np.hypot((X-v[0]),(Z-v[1]))+(r(5,40,3)-.5)*v[2]*.5;h=h+(np.minimum(h,v[3]+d*.05)-h)*glad(v[2],v[2]*.45,d)
    st0=np.hypot(*np.gradient(nd.gaussian_filter(h,3)))
    if steen=='graniet':   # koppen: het graniet is langs barsten verweerd, wat overblijft is rond; op de ruggen het meest, in de dalen ligt gruis
        rug=h-nd.gaussian_filter(h,30);op=glad(-1.5,3.5,rug)*glad(3,9,h);k1=glad(.45,.66,r(6,120,3));bol=lambda k,s:np.sqrt(np.clip(1-(np.abs(2*r(k,s,2)-1)/.42)**2,0,1))
        h+=op*k1*(4.2*bol(7,34)*glad(.45,.62,r(8,52,2))+1.9*bol(9,13)*glad(.48,.6,r(10,24,2)));h+=(r(11,5.5,3)-.5)*1.1*op*k1
        # platen en richels in de steile kust: verticale barsten in twee richtingen
        a=math.radians(O.get('barst',35));u=(X*math.cos(a)+Z*math.sin(a))+(r(12,40,3)-.5)*18;v=(-X*math.sin(a)+Z*math.cos(a))+(r(13,40,3)-.5)*18;bk=np.random.default_rng(zaad).random((512,512));cel=bk[(u//7.5).astype(int)&511,(v//5.5).astype(int)&511]
        h+=(nd.gaussian_filter(cel,.8)-.5)*4.2*glad(.4,.9,st0)*glad(1,4,h)
        for l in O.get('breuk',[]):   # een breuk: smalle rechte geul waar het gesteente verbrijzeld is
            d,t=lijnstuk(l['l'],X+(r(14,26,3)-.5)*7,Z+(r(15,26,3)-.5)*7);h=np.minimum(h,h-l['d']*glad(l['b']*1.6,l['b']*.35,d)*glad(0,.12,t)*glad(1,.8,t)+0)
    if steen in('lava','tuf'):   # lagen: harde stromen en zachte as om beurten, hellend van de krater weg; in een steile wand springen de harde banken vooruit
        cx,cz=O.get('kern',(0,0));s_=(h+.32*np.hypot(X-cx,Z-cz)+(r(6,60,3)-.5)*9)/6.5;f=s_-np.floor(s_);h+=(glad(.3,.62,f)-f)*6.5*.62*glad(.5,.85,st0)*glad(2,6,h);h+=(r(7,7,3)-.5)*1.5*glad(.35,.8,st0)*glad(2,5,h)
    for x,z,R,dp in O.get('krater',[]):   # de rand is nooit even hoog: de wind legt meer as aan de lijzijde, en aan een kant is hij doorgezakt
        dx,dz=X-x+(r(8,22,3)-.5)*12,Z-z+(r(9,22,3)-.5)*12;d=np.hypot(dx,dz);rl=(np.abs(d-R)<3)&M;rh=np.percentile(h[rl],30);h=np.where(d<R*1.25,np.minimum(h,rh-dp*(1-np.clip(d/R,0,1.3)**2)+np.maximum(0,d-R)*1.2),h)
    h=np.where(M,np.maximum(h,.4),h)
    jong=np.zeros_like(h)
    # beken snijden zich in, en vlakken hun dalbodem af
    for t in range(6):
        hv,rec,o,A=stroom(np.where(M,h,-1.),zee,1.);K=O.get('snij',.006)*(.4+1.2*r(21,30,3));h2=snij(np.maximum(h,hv-.3),rec,o,A,K,1.);h=np.where(M,np.maximum(h2,h-.8),h);h=h+.03*nd.laplace(h)*M;h=stort(h,T,3)
    for x,z,R,H_,R2,ri in O.get('slak',[]):   # een slakkenkegel, jonger dan de dalen: losse slakken op hun natuurlijke helling, krater open naar de kant waar de lava wegliep
        dx,dz=X-x+(r(26,20,3)-.5)*9,Z-z+(r(27,20,3)-.5)*9;d=np.hypot(dx,dz);bs=nd.gaussian_filter(h,14);a=np.abs(np.angle(np.exp(1j*(np.arctan2(dz,dx)-ri))));op_=glad(1.,.35,a)*glad(2,R2*.8,d);kg=bs+H_*(1-np.clip((d-R2)/(R-R2),0,99))+(r(28,30,2)-.5)*3;b0=float(bs[int(z-Z0),int(x-X0)]);kr=b0+1.5+(H_-1.5)*np.clip(d/R2,0,1.3)**1.6;t=np.where(d<R2*1.1,np.minimum(kg,kr),kg);h=np.where(M&(d<R*1.3),np.maximum(h,t-(t-h)*op_),h)
    for v in O.get('stromen',[]):   # jonge lava: een dikke tong met steile, brokkelige rand, hogere oevers en golvende ribbels dwars op de stroom; ze volgt het dal en vult het
        P=np.array(v['l'],float);n_=80;L_=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];u=np.linspace(0,L_[-1],n_+1);px=np.interp(u,L_,P[:,0]);pz=np.interp(u,L_,P[:,1]);gl=nd.gaussian_filter(np.where(M,h,0.),7);v0=nd.map_coordinates(gl,[pz-Z0,px-X0],order=1,mode='nearest');v0=np.minimum.accumulate(v0)
        d,t=lijnstuk(v['l'],X+(r(40,24,3)-.5)*22,Z+(r(41,24,3)-.5)*22);b=(v['b'][0]+(v['b'][1]-v['b'][0])*t)*(.75+.5*r(42,17,2));dk=v['d'][0]+(v['d'][1]-v['d'][0])*t;top=np.maximum(np.interp(t,np.linspace(0,1,n_+1),v0),.6)+dk*glad(0,.08,t+.03);w=d/b
        top+=1.1*glad(.45,.75,w)*glad(1.,.8,w)+(.55*np.sin((t*L_[-1]+(r(43,18,3)-.5)*14)/1.75)*(r(44,26,2))+(r(45,4.5,3)-.5)*1.7)*glad(1.,.7,w)
        lg=top-np.maximum(0,d-b)*1.05-dk*.5*glad(.8,1.05,w);h=np.where(M&(w<2.2),np.maximum(h,lg),h);jong=np.maximum(jong,glad(1.12,.92,w))
    # strand: waar de grove kaart er een heeft, en waar het ontwerp er een vraagt (dal dat aan zee uitkomt)
    s4=q['strand'].astype(float);strand=pak(nd.gaussian_filter(s4,1.),1)*glad(12,5,nd.gaussian_filter(h,4))*O.get('zand',.6)*glad(48,26,D)
    for x,z,R in O['strand']: strand=np.maximum(strand,glad(R,R*.62,np.hypot(X-x,Z-z))*glad(50,28,D))
    for x,z,R in O.get('rots',[]): strand=strand*glad(R*.6,R,np.hypot(X-x,Z-z))
    strand=nd.gaussian_filter(strand,4)*M*(1-glad(.3,.7,nd.gaussian_filter(jong,2)));lim=.3+D*.07+.0016*D*D;h=np.where(M,np.minimum(h,h*(1-strand)+np.minimum(h,lim)*strand),h)
    # zeebodem: zacht voor een strand, snel diep voor rots
    sk=nd.gaussian_filter(strand[tuple(nd.distance_transform_edt(zee,return_indices=True)[1])],6);bod=-(.15+(1-sk)*.8+Dz*(.062+.07*(1-sk)));bod-=.0011*np.maximum(0,Dz-25)**2;bod-=26*glad(64,10,np.minimum(np.minimum(X-X0,X0+NX-1-X),np.minimum(Z-Z0,Z0+NZ-1-Z)))*glad(10,48,Dz);h=np.where(M,np.maximum(h,.25),np.maximum(bod,-12.-14*glad(6,24,np.minimum(np.minimum(X-X0,X0+NX-1-X),np.minimum(Z-Z0,Z0+NZ-1-Z))))-(r(25,30,3)-.5)*1.2*glad(4,20,Dz))
    # over een strand loopt het land zonder drempel het water in
    zn=nd.gaussian_filter(strand,5);zs=zn[tuple(nd.distance_transform_edt(zee,return_indices=True)[1])];w_=np.clip(zs*2.2-.35,0,1);b=np.where(M,D-.5,-(Dz-.5));prof=np.where(b>0,.12+.075*b+.0022*b*b,.12+np.where(b>-10,.085*b,-.85+.066*(b+10)));t=np.clip(1-np.abs(b)/np.where(b>0,14.,60.),0,1);t=t*t*(3-2*t);h=h+(np.where(M,np.minimum(h,prof),np.maximum(prof,-9.))-h)*t*w_
    hv,rec,o,A=stroom(np.where(M,h,-1.),zee,1.);np.savez_compressed(UIT+'/land.npz',X0=X0,Z0=Z0,h=h.astype(np.float32),M=M,strand=strand.astype(np.float32),D=D.astype(np.float32),jong=jong.astype(np.float32),A=A.reshape(h.shape).astype(np.float32),rec=rec);g=np.hypot(*np.gradient(h))
    print(id,'kaart',X0,Z0,NX,NZ,'ha',round(M.sum()/1e4,1),'top',h.max().round(1),'helling',np.percentile(g[M],[10,25,50,75,90,97]).round(2),'grootste beken ha',[(int(k%NX)+X0,int(k//NX)+Z0,round(float(a)/1e4,1)) for a,k in uitlaten(A,M,D,NX)])
def uitlaten(A,M,D,NX):
    a=np.where(M.ravel()&(D.ravel()<2),A,0).copy();u=[];J,I=np.indices(M.shape);
    for _ in range(7):
        k=int(np.argmax(a));u.append((a[k],k));a[(np.hypot(I-k%NX,J-k//NX)<60).ravel()]=0
    return u
if __name__=='__main__': UIT=sys.argv[2];os.makedirs(UIT,exist_ok=True);maak(sys.argv[1])
