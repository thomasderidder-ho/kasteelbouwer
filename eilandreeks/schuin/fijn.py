"""van 2 m naar 1 m: zachte kustlijn, stranden, zeebodem, geulen in de klei, banken in de kalk, gevallen blokken. Daarna de gegevens per punt: laag, vocht, bronafstand, strand, rots."""
from schuin import *
def golven(h,V,zaad,ruw):
    zee=h<0;L,_=nd.label(zee);return L==L[0,0]
def fijn(zaad=121):
    q=np.load('ruw.npz');h2=q['h'];m=nd.median_filter((h2>0).astype(np.uint8),5)>0;m=nd.gaussian_filter(m.astype(float),1.6)>.5
    L,k=nd.label(m);gr=nd.sum(m,L,range(1,k+1));m=(L==1+int(np.argmax(gr)))|np.isin(L,[i+1 for i in range(k) if gr[i]>40]);h2=np.where(m,np.maximum(nd.median_filter(h2,3)*(~m|(nd.distance_transform_edt(m)<3))+h2*(nd.distance_transform_edt(m)>=3),.9),np.minimum(h2,-1.2))
    ax=X0+np.arange(NX)*1.;az=Z0+np.arange(NZ)*1.;X,Z=np.meshgrid(ax,az);V=vlak(X,Z);J,I=np.meshgrid(np.arange(NZ)/2,np.arange(NX)/2,indexing='ij');h=nd.map_coordinates(nd.gaussian_filter(h2,.6),[J,I],order=1,mode='nearest');r=lambda q_,s,n=4:ruis(zaad+q_,s,n,X,Z)
    M=nd.map_coordinates(nd.gaussian_filter(m.astype(float),1.),[J,I],order=1,mode='nearest')+(r(20,14,3)-.5)*.5>.5;L,k=nd.label(M);gr=nd.sum(M,L,range(1,k+1));M=np.isin(L,[i+1 for i in range(k) if gr[i]>30]);M=nd.binary_fill_holes(M);hoofd=1+int(np.argmax(gr))
    h=np.where(M,np.maximum(h,.5),h);zee=~M;D=nd.distance_transform_edt(M);Dz=nd.distance_transform_edt(zee);s=h-V
    # geulen in klei en mergel: het water zoekt zelf zijn weg
    for t in range(5):
        hv,rec,o,A=stroom(h,zee,1.);La=laagvan(h-V);K=.016*np.where((La==2)|(La==4),1.,.0)*(.4+1.2*r(21,30,3));h2_=snij(np.maximum(h,hv-.3),rec,o,A,K,1.);h=np.maximum(h2_,h-1.1);h=h+.04*nd.laplace(h)*M;h=stort(h,V,1.,3)
    # stranden: in de luwte en waar klei of mergel aan zee ligt
    fr=nd.gaussian_filter(M.astype(float),22);ix=nd.distance_transform_edt(M,return_indices=True)[1];kust=fr[tuple(ix)];Lk=laagvan(1.-V);zacht=np.where((Lk==2)|(Lk==4),1.,.0)[tuple(ix)];zacht=nd.gaussian_filter(zacht,5)
    strand=np.clip(glad(.52,.62,kust)*(.35+.65*zacht)+.45*zacht*glad(-200,-420,X)*glad(.40,.52,kust),0,1);strand=np.maximum(strand,glad(115,92,np.hypot(X-88,Z-262))*glad(0,30,X-18)*(h<14));strand=np.maximum(strand,glad(70,40,abs(Z-62))*(X<-440)*.9);strand=nd.gaussian_filter(strand,4)*M
    lim=.35+D*.085+.0016*D*D;h=np.where(M,np.minimum(h,h*(1-strand)+np.minimum(h,lim)*strand),h)
    # de bres in het westen: een geul met puin waarlangs mens en ezel naar boven kunnen, 1 op 3
    P=[(-508,60),(-488,58),(-470,72),(-452,56),(-432,64),(-412,48),(-388,50),(-360,56),(-330,60)];d,t=lijnstuk(P,X+(r(26,18,2)-.5)*7,Z+(r(27,18,2)-.5)*7);j=((np.array([p[1] for p in P])-Z0)).astype(int);i=((np.array([p[0] for p in P])-X0)).astype(int)
    dt=np.linspace(0,1,240);PP=np.array(P,float);Lp=np.r_[0,np.cumsum(np.hypot(*np.diff(PP,axis=0).T))];px=np.interp(dt*Lp[-1],Lp,PP[:,0]);pz=np.interp(dt*Lp[-1],Lp,PP[:,1]);pr=nd.gaussian_filter1d(h[np.clip(pz-Z0,0,NZ-1).astype(int),np.clip(px-X0,0,NX-1).astype(int)],3);l=dt*Lp[-1]
    pr=np.array([np.max(pr-.31*abs(l-a)) for a in l])*.5+np.array([np.min(pr+.31*abs(l-a)) for a in l])*.5;bod=np.interp(t.ravel(),dt,pr).reshape(t.shape);wg=glad(15,2.6,d);nab=h+(bod-h)*wg;h=np.where(M&(D>3),np.maximum(nab,.5),h)
    # banken in de kalk: harde lagen steken uit, zachte liggen terug
    s=h-V;st=np.hypot(*np.gradient(nd.gaussian_filter(h,1.5)));La=laagvan(s);kalk=(La==1)|(La==3);p=np.where(La==3,2.4,2.9);w=(r(22,70,2)-.5)*.9;f=(s/p+w);i=np.floor(f);f=f-i;har=.5+.5*np.sin(i*2.4+1.3)   # niet elke bank is even hard
    trap=(glad(.25,.75,f)-f)*p*(.55+.45*har);h=np.where(M,h+trap*kalk*glad(.30,.75,st)*glad(.8,3,h)*glad(4,14,d),h)
    h+=M*kalk*glad(.4,.9,st)*(r(23,7,3)-.5)*1.5*glad(1,3,h)   # brokkelige wand
    # vlakke kap: lage richels waar een dunne bank ophoudt, en ondiepe putten
    # gevallen blokken op de klei onder de kap en aan de westelijke voet
    La=laagvan(h-V);kapD=nd.distance_transform_edt(~((La==1)&M));rng=np.random.default_rng(zaad+9);P=((La==2)|(La==4)|((La==3)&(X<-300)))&M&(st<.62)&(kapD<75)&(kapD>3);P&=d>5;kans=P*np.exp(-kapD/26.)*(.25+.75*glad(.42,.62,r(24,60,2)))*(1+1.2*glad(-150,-400,X));kans=np.where(P&(D<14)&(X<-250),.55,kans);kk=np.nonzero(kans.ravel()>0)[0];w_=kans.ravel()[kk];keus=rng.choice(kk,360,replace=False,p=w_/w_.sum());blok=np.zeros_like(h)
    for k in keus:
        j,i=divmod(int(k),NX);a=min(5.2,1.3+rng.pareto(2.3)*1.2);b=a*rng.uniform(.55,.95);H=a*rng.uniform(.55,1.);t=rng.uniform(0,3.14);R=int(a)+3;y0,y1,x0,x1=max(0,j-R),min(NZ,j+R+1),max(0,i-R),min(NX,i+R+1);v,u=np.mgrid[y0-j:y1-j,x0-i:x1-i]*1.;p_=u*math.cos(t)+v*math.sin(t);q_=-u*math.sin(t)+v*math.cos(t);e=(np.abs(p_/a+.25*q_/b)**2.6+np.abs(q_/b-.2*p_/a)**2.6);k1,k2=rng.uniform(-.45,.45,2);top=H*(1+k1*p_/a+k2*q_/b)*glad(1.2,.55,e);blok[y0:y1,x0:x1]=np.maximum(blok[y0:y1,x0:x1],top)
    hz=nd.gaussian_filter(h,2.);h=np.where((blok>.1)&M,np.maximum(h,hz+blok-.25),h);h=np.where(M,np.maximum(h,.25),h)
    # zeebodem: zacht voor een strand, sneller diep voor rots
    sk=strand[tuple(nd.distance_transform_edt(zee,return_indices=True)[1])];sk=nd.gaussian_filter(sk,6);bod=-(.15+(1-sk)*.9+Dz*(.06+.05*(1-sk)));h=np.where(M,h,np.maximum(bod,-13.)-(r(25,30,3)-.5)*1.2*glad(4,20,Dz))
    # gegevens per punt
    hv,rec,o,A=stroom(h,zee,1.);A=A.reshape(h.shape);La=laagvan(h-V);kap_rand=(La==2)&nd.binary_dilation(La==1,iterations=2)&M
    np.savez_compressed('schuin.npz',X0=X0,Z0=Z0,h=h.astype(np.float32),V=V.astype(np.float32),laag=La.astype(np.uint8),M=M,strand=strand.astype(np.float32),A=A.astype(np.float32),D=D.astype(np.float32),blok=(blok>.1)&M,rec=rec)
    g=np.hypot(*np.gradient(h));print('ha',M.sum()/1e4,'top',h.max().round(1),'helling',np.percentile(g[M],[10,25,50,75,90,97]).round(2),'lagen',[round(100*(La[M]==k).mean()) for k in(1,2,3,4)])
if __name__=='__main__': fijn()
