"""Schildert de huid van een ontworpen hoofd: kleur (kop-<naam>.webp) en reliëf + plooischaduw (kopr-<naam>.webp: R,G helling langs u en v, B schaduw).
Vertrekt van de vrije huid van MakeHuman (fijne tekening) en legt daar zelf bloed, sproeten, lippen, oogranden, wenkbrauwen en poriën op."""
import numpy as np, sys
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from ontwerp import *
R=np.load('rooster.npz');I3,W3=R['I3'],R['W3'];m=I3[...,0]>=0;AH,AB=m.shape;F,Mn=Z['F'],Z['M']
_v2,_mv,_ov,_jv,_jv3=['%s_lightskinned_female_diffuse%s'%q for q in(('young','2'),('middleage','2'),('old','2'),('young',''),('young','3'))];_jm,_jm2,_jm3,_mm,_om=['%s_lightskinned_male_diffuse%s'%q for q in(('young',''),('young','2'),('young','3'),('middleage','2'),('old','2'))]
# wal: donker onder het oog; stoppel: baardschaduw; oud: getekende plooien, vlekken en doffe huid
KL={'vrouw':dict(bron=[(_v2,.5),(_mv,.5)],bloed=.8,sproet=.25,lip=.75,rimpel=.9,brauw=(.10,.065,.045),brauwdik=.36,por=1.,wal=.75),
    'vrouw2':dict(bron=[(_v2,1.)],bloed=1.,sproet=.5,lip=.8,rimpel=.4,brauw=(.09,.06,.042),brauwdik=.33,por=.8,wal=.55,laag=.40),
    'oudvrouw':dict(bron=[(_ov,1.)],bloed=.85,sproet=.3,lip=.45,rimpel=1.7,brauw=(.22,.18,.145),brauwdik=.27,por=1.1,wal=.9,oud=1.),
    'man':dict(bron=[(_mm,1.)],bloed=1.05,sproet=.1,lip=.42,rimpel=1.3,brauw=(.075,.052,.040),brauwdik=.50,por=1.5,wal=.75,stoppel=.8,laag=.62,oud=.30),
    'man2':dict(bron=[(_jm2,.6),(_mm,.4)],bloed=.9,sproet=.15,lip=.45,rimpel=.7,brauw=(.085,.058,.042),brauwdik=.47,por=1.3,wal=.6,stoppel=.6,laag=.62),
    'man3':dict(bron=[(_jm2,1.)],bloed=1.1,sproet=.3,lip=.48,rimpel=.5,brauw=(.10,.066,.045),brauwdik=.44,por=1.2,wal=.5,stoppel=.45,laag=.62),
    'oudman':dict(bron=[(_om,1.)],bloed=1.1,sproet=.2,lip=.32,rimpel=1.8,brauw=(.27,.23,.19),brauwdik=.56,por=1.6,wal=.95,stoppel=.35,grijs=1,laag=.62,oud=1.),
    'oudman2':dict(bron=[(_om,.7),(_mm,.3)],bloed=.95,sproet=.15,lip=.35,rimpel=1.6,brauw=(.18,.15,.12),brauwdik=.50,por=1.5,wal=.85,stoppel=.45,grijs=1,laag=.62,oud=.85),
    'kind':dict(bron=[(_jv,1.)],bloed=1.15,sproet=.55,lip=.6,rimpel=.0,brauw=(.13,.085,.055),brauwdik=.30,por=.45,wal=.4),
    'kind2':dict(bron=[(_jv3,1.)],bloed=1.25,sproet=.2,lip=.55,rimpel=.0,brauw=(.10,.068,.048),brauwdik=.31,por=.45,wal=.4),
    'meisje':dict(bron=[(_jv,1.)],bloed=1.1,sproet=.8,lip=.65,rimpel=.0,brauw=(.13,.088,.058),brauwdik=.26,por=.4,wal=.35),
    'meisje2':dict(bron=[(_jv3,1.)],bloed=1.0,sproet=.15,lip=.65,rimpel=.0,brauw=(.10,.068,.048),brauwdik=.26,por=.4,wal=.4)}
def maak(n):
    k=KL[n];P=KOPPEN[n]();V=np.zeros((AH,AB,3),np.float32);V[m]=(P[I3[m]]*W3[m][...,None]).sum(1);X=V[m];rng=np.random.RandomState(7)
    lin=lambda a:(a/255.)**2.2;s=sum(lin(np.asarray(Image.open(f'ruw-{b}.png')).astype(np.float32))*w for b,w in k['bron'])
    # randen van ogen en mond: open randen van het huidnet
    f=F[Mn=='M_Face'];e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,3]],f[:,[3,0]]]),1);e=e[e[:,0]!=e[:,1]];u,c=np.unique(e,axis=0,return_counts=True);r=np.unique(u[c==1])
    q=P[r];lm=lambda i:P[LM[i]];oogR=(lm(36)+lm(39))/2;oogL=(lm(42)+lm(45))/2;rond=lambda c,a:r[np.linalg.norm(q-c,axis=1)<a]
    loog=np.concatenate([rond(oogR,2.4),rond(oogL,2.4)]);mond=(lm(60)+lm(64))/2;lm_=rond(mond,3.2)
    dO=cKDTree(P[loog]).query(X)[0];dMbin=cKDTree(P[lm_]).query(X)[0] if len(lm_) else np.full(len(X),9)
    naar=lambda a:(lambda o:(o.__setitem__(m,a),o)[1])(np.zeros((AH,AB)+a.shape[1:],np.float32))
    def blur(a,g): w=nd.gaussian_filter(m.astype(np.float32),g);return np.stack([nd.gaussian_filter(np.where(m,a[...,i],0),g)/np.maximum(w,1e-3) for i in range(3)],-1)
    g=lambda c,s:np.exp(-((X-np.array(c))**2/np.array(s)**2).sum(1))
    gl=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
    wang=np.median(s[m][g([4.5,-1,8.5],[1.2,1.2,2])>.4],axis=0);doel=np.array([.50,.285,.205]);wang=wang*.35+doel*wang.mean()/doel.mean()*.65 if n not in('vrouw','kind') else wang;print(n,'wang',wang)
    # fijn deel van de oude huid; grof deel wordt opnieuw geschilderd
    fijn=(s+.01)/(blur(s,14)+.01);lum=fijn.mean(-1);fijn=fijn*.6+lum[...,None]*.4
    slecht=np.zeros_like(m,float);slecht[m]=np.maximum(gl(1.0,.6,dO),gl(-5.5,-6.5,X[:,1]+.35*np.maximum(0,np.abs(X[:,0])-3)));slecht=np.maximum(slecht,nd.gaussian_filter((np.abs(lum-1)>.45).astype(float),3)>.25)
    oren=gl(6.4,7.0,np.abs(X[:,0]))*gl(-5,-4,X[:,1])*gl(6,5,X[:,1]);kaal=oren+gl(6.5,8.5,X[:,1]-.25*np.abs(X[:,0]))+gl(1.,-1.5,X[:,2])+(gl(5.0,5.9,np.abs(X[:,0]))*gl(2.2,3.4,X[:,1]) if n not in('vrouw','kind') else 0);slecht[m]=np.maximum(slecht[m],np.clip(kaal,0,1));fijn=1+(np.clip(fijn,.72,1.25)-1)*(1-slecht[...,None])
    basis=np.array([1,1,1.])*wang;K=np.ones((len(X),3))*basis
    ruis=lambda fr,z:(lambda A:nd.map_coordinates(A,(X*fr%64).T,order=1,mode='wrap'))(np.random.RandomState(z).rand(64,64,64).astype(np.float32))
    vl=(ruis(1.1,1)*.6+ruis(2.7,2)*.4-.5);v2=ruis(6.,3)-.5
    meng=lambda K,k2,w:K*(1-w[:,None])+K*np.array(k2)*w[:,None]
    b=k['bloed'];sx=np.abs(X[:,0]);Y=np.stack([sx,X[:,1],X[:,2]],1);G=lambda c,s:np.exp(-((Y-np.array(c))**2/np.array(s)**2).sum(1))
    nt=lm(30);jk=[4.7,(lm(36)[1]+lm(48)[1])/2+.9,lm(33)[2]-4.]
    rood=np.clip(.85*G(jk,[2.0,1.7,3.2])+.75*G([0,nt[1]+.2,nt[2]],[1.25,1.1,1.8])+.35*G([0,lm(8)[1]+1,lm(8)[2]],[1.5,1.,2])+.8*gl(6.6,7.8,sx)*(X[:,1]>-4)+.45*gl(.9,.2,dO),0,1)*(1+1.1*vl)
    K=meng(K,[1.06,.70,.62],np.clip(rood*b*.62,0,1))
    K=meng(K,[.93,.90,.84],np.clip(.8*gl(4.2,7,X[:,1])*gl(-1,4,X[:,2]),0,1))                      # voorhoofd is geler en meer verweerd
    K=meng(K,[.86,.80,.86],np.clip(G([3.1,lm(41)[1]-.75,lm(41)[2]],[1.4,.55,1.6])*k['wal'],0,1))   # onder de ogen
    K=meng(K,[.93,.86,.80],gl(-6.5,-9.5,X[:,1])*.7)                                                   # hals: minder zon, warmer
    K*=(1+.13*vl+.05*v2)[:,None]
    sp=np.random.RandomState(11);keus=np.where((G([3.6,.3,8.5],[3.6,2.2,4])>sp.rand(len(X))*1.)&(sp.rand(len(X))<.0035))[0];d,i=cKDTree(X[keus]).query(X);st=sp.rand(len(keus))[i];K=meng(K,[.70,.52,.40],np.clip(gl(.055+.05*st,.02,d)*(.35+.65*st)*k['sproet'],0,1))
    # lippen: het lippenrood uit de landmerken
    from matplotlib.path import Path
    b0=np.array([LM[i] for i in range(48,60)]);xy=P[b0][:,:2];in_=Path(xy).contains_points(X[:,:2])&(X[:,2]>lm(48)[2]-1.2);lip=np.zeros((AH,AB),np.float32);lip[m]=in_;lip=nd.gaussian_filter(lip,3.0)[m];binnen=gl(.5,.0,dMbin)
    K=meng(K,[.86,.50,.48],np.clip(lip*k['lip'],0,1));K=meng(K,[.60,.36,.36],np.clip(binnen*lip,0,1)*.6)
    # ooglidrand: roze randje, daarboven warme schaduw
    K=meng(K,[.72,.46,.42],gl(.17,.05,dO)*.75);K=meng(K,[.84,.68,.60],gl(.7,.15,dO)*.45)
    for q0,q1 in((36,39),(45,42)):   # donkere aanzet van de wimpers op het bovenste ooglid
        a_,b_=lm(q0),lm(q1);on=X[:,1]-(a_[1]+(b_[1]-a_[1])*(X[:,0]-a_[0])/(b_[0]-a_[0]));K=meng(K,[.16,.11,.09],gl(.11,.03,dO)*gl(.02,.12,on)*(np.abs(X[:,0]-(a_[0]+b_[0])/2)<2.0)*.85)
    O_=k.get('oud',0.)
    if O_:   # ouderdomsvlekken en een doffere, gevlektere huid
        kz=np.where((G([4.,4.,8.],[4.5,5.,5.])>sp.rand(len(X)))&(sp.rand(len(X))<.00016))[0];d,i=cKDTree(X[kz]).query(X);st=.10+.20*sp.rand(len(kz))[i];K=meng(K,[.74,.60,.48],np.clip(gl(1.,.55,d/st+.5*v2),0,1)*.55*O_);K=meng(K,[1.02,.86,.80],np.clip(vl*2.2,0,1)*.5*O_)
    if k.get('stoppel'):   # baardschaduw: kaak, kin, bovenlip en hals; losse haartjes, geen egale vlek
        mk=lm(54);bb=np.maximum(gl(mk[1]+1.0+.0,mk[1]-.6,X[:,1]-.42*np.maximum(0,sx-mk[0]-.6))*gl(-9.8,-7.6,X[:,1])*gl(6.9,6.2,sx),G([.9,(lm(33)[1]+lm(51)[1])/2-.05,lm(51)[2]],[1.5,.55,1.6]))*(X[:,2]>-1.5);bb*=1-np.clip(lip*1.4,0,1);bb*=1-.75*G([1.5,mk[1]-.9,mk[2]],[.55,.5,1.2])
        d,_=cKDTree(X[sp.rand(len(X))<.16]).query(X);pt=gl(.030,.012,d);s0=k['stoppel'];g_=k.get('grijs',0);K=meng(K,[.80,.80,.84] if not g_ else [.92,.93,.97],np.clip(bb*s0*(.75+.8*vl),0,1));K=meng(K,[.34,.31,.32] if not g_ else [1.5,1.6,1.75],np.clip(bb*pt*s0*.75,0,1))
    # wenkbrauwen: haartjes langs de boog van de landmerken
    H=np.zeros((AH,AB),np.float32);ph=nd.gaussian_filter
    for z,(a0,rij) in((1,(0,[17,18,19,20,21])),(-1,(0,[26,25,24,23,22]))):
        boog=P[[LM[i] for i in rij]]-np.array([0,k.get('laag',.45),0])*np.array([.6,.9,1,1.05,1.05])[:,None];t=np.linspace(0,1,160);bx=np.stack([np.interp(t,np.linspace(0,1,5),boog[:,c]) for c in range(3)],1);bx=nd.gaussian_filter1d(bx,9,axis=0,mode='nearest')
        d,i=cKDTree(bx).query(X);u=t[i];rel=X-bx[i];boven=rel[:,1];dik=k['brauwdik']*(.55+.75*np.sin(np.pi*np.clip(u*.8+.15,0,1)))*gl(0,.12,u)*(.6+.4*gl(1,.9,u))+.02;dek=gl(1.15,.35,np.abs(boven)/dik)*gl(0,.06,u)*gl(1.02,.93,u)*(d<.9)
        s_=u*np.linalg.norm(np.diff(bx,axis=0),axis=1).sum();sch=(s_*(1 if 1 else 1)+boven*(.9-.5*(1-u)));hk=(.35+.95*u) if not k.get('stoppel') else (1.15-1.05*np.clip(u*1.5,0,1));al=s_*np.cos(hk)+boven*np.sin(hk);dw=-s_*np.sin(hk)+boven*np.cos(hk);A2=np.random.RandomState(21+z).rand(256,256);h2=nd.map_coordinates(A2,[dw*30%256,al*2.6%256],order=1,mode='wrap');h3=nd.map_coordinates(A2,[dw*17%256+40,al*1.7%256+9],order=1,mode='wrap');haar=np.clip((h2*.6+h3*.4-.36)*4.2,0,1);H[m]=np.maximum(H[m],dek*((.38+.62*haar) if not k.get('stoppel') else (.66+.34*haar)))
    hb=H[m];eigen=n not in('vrouw','kind');K=K*(1-hb[:,None]*(0 if eigen else .92))+np.array(k['brauw'])*wang.mean()/.45*hb[:,None]*(0 if eigen else .92)
    kl=naar(K.astype(np.float32))*fijn;kl[~m]=0
    # reliëf (cm): fijne tekening van de huid + poriën + lipgroefjes; helling langs u en v
    pr=np.random.RandomState(5);n_=int(m.sum());zaad=X[pr.rand(n_)<.055];kd=cKDTree(zaad);d2,_=kd.query(X,k=2);cel=np.clip((d2[:,1]-d2[:,0])/.05,0,1);por=G([2.2,-1,10.5],[3.2,3.4,4.])*.9+.35;por*=1-.8*lip
    h=naar((.0042*k['por']*por*cel).astype(np.float32));lg=nd.gaussian_filter(np.where(m,lum,1),.8)-nd.gaussian_filter(np.where(m,lum,1),7);h+=np.clip(lg,-.16,.16)*.055*(1-slecht)*(.35+k['rimpel'])
    h[m]+=lip*.010*(np.sin(X[:,0]*26+5*vl+3*v2)*.5+v2)-hb*.006
    if k['rimpel']: # enkele echte plooien: lachrimpels naast het oog en twee lijnen op het voorhoofd
        ex=lm(45);h[m]-=k['rimpel']*(.012*G([ex[0]+1.1,ex[1],ex[2]-.7],[.9,1.0,1.4])*np.clip(np.sin(np.arctan2(X[:,1]-ex[1],np.maximum(sx-ex[0]+.5,.05))*7.5+1.5*vl)*2-1,0,1)+.010*G([0,8.3,10],[4,1.4,5])*np.clip(np.sin(X[:,1]*4.4+.35*sx+1.3*vl)*3-2.0,0,1))
    if O_:   # diepe plooien: elke lijn is een groef met een zachte rand
        gf=np.zeros(len(X));wieg=.10*vl+.05*v2
        def groef(rij,diep,br):
            q=np.array(rij,float);t=np.linspace(0,1,90);b_=nd.gaussian_filter1d(np.stack([np.interp(t,np.linspace(0,1,len(q)),q[:,c]) for c in range(3)],1),6,axis=0,mode='nearest');d,i=cKDTree(b_).query(Y+wieg[:,None]*np.array([1,1,0]));u=t[i];np.maximum(gf,diep*np.sin(np.pi*np.clip(u*.9+.05,0,1))**.6*np.exp(-(d/br)**2),out=gf)
        op=lambda x,y:(lambda c:[x,y,c])(X[np.argmin((sx-x)**2+(X[:,1]-y)**2+np.where(X[:,2]>2,0,99)),2]);ow,mw,nw=lm(45),lm(54),lm(35);wy=max(lm(24)[1],lm(25)[1])
        for q,dp in((1.0,.8),(1.75,1.),(2.5,.9),(3.3,.6)): groef([op(x,wy+q+.22*np.sin(x*.9)-.05*x) for x in(0,1,2,3,4.2)],.034*dp,.10)
        for q in(-.55,-.2,.15,.5): groef([op(ow[0]+.45+1.5*t,ow[1]-.05+q*(.35+1.5*t)-.35*t) for t in(0,.33,.66,1.)],.030,.075)
        groef([op(nw[0]+.55,nw[1]+.35),op(nw[0]+1.15,nw[1]-.55),op(mw[0]+.75,mw[1]+.35),op(mw[0]+.75,mw[1]-.35)],.055,.13);groef([op(mw[0]+.25,mw[1]-.15),op(mw[0]+.42,mw[1]-.8),op(mw[0]+.35,mw[1]-1.5)],.036,.10)
        groef([op(.45,lm(24)[1]*.0+lm(27)[1]+1.1),op(.52,lm(27)[1]+.3)],.034,.09)
        for x in(.35,.95,1.5,2.05): groef([op(x*1.02,lm(51)[1]+.55),op(x,lm(51)[1]+.05)],.016,.055)
        for y in(-7.9,-9.0,-10.2): groef([op(x,y+.10*x) for x in(0,1.2,2.4,3.6)],.030,.13)
        gf*=1-np.clip(gl(.35,.1,dO),0,1);h[m]-=gf*O_;gd=np.zeros((AH,AB),np.float32);gd[m]=np.clip(gf*O_/.055,0,1);kl*=1-.34*gd[...,None]*np.array([.75,1.,1.1])
    dV=np.stack([np.gradient(V[...,c],axis=1) for c in range(3)],-1);dU=np.linalg.norm(dV,axis=-1);dV=np.stack([np.gradient(V[...,c],axis=0) for c in range(3)],-1);dW=np.linalg.norm(dV,axis=-1);h=np.where(m,h,0)
    hu=np.gradient(h,axis=1)/np.clip(dU,.004,1);hv=-np.gradient(h,axis=0)/np.clip(dW,.004,1);rand=nd.binary_erosion(m,iterations=2);hu*=rand;hv*=rand
    ao=(np.asarray(Image.open(f'ao-{n}.png').convert('L'))/255.);ao=np.where(ao<=.0031308*12.92,ao/12.92,((ao+.055)/1.055)**2.4);ao=nd.gaussian_filter(ao,.8);ao0=ao.copy();mb=np.zeros((AH,AB),np.float32);mb[m]=np.maximum(gl(1.1,.5,dMbin)*(X[:,2]>4),0);ao=np.maximum(ao,mb*.42);ao=np.maximum(ao,.12);ao=ao*(1-.40*gd) if O_ else ao;ng=np.zeros((AH,AB),np.float32);ng[m]=G([.75,lm(33)[1]+.25,lm(33)[2]-.3],[.75,.55,1.4]);dief=np.clip((.62-ao0)/.35,0,1)*np.clip(ng*2.2,0,1);dief=nd.gaussian_filter(dief,1.2);kl*=1-.88*dief[...,None]*np.array([.9,1,1]);ao*=1-.8*dief
    # buiten de vlakken: dichtste kleur, zodat verkleinde beelden geen zwarte rand krijgen
    ix=nd.distance_transform_edt(~m,return_indices=True)[1];kl=kl[ix[0],ix[1]];ao=ao[ix[0],ix[1]]
    kl8=(np.clip(kl,0,1)**(1/2.2)*255).astype(np.uint8);kl9=np.dstack([kl8,(255-H[ix[0],ix[1]]*120).astype(np.uint8)]) if eigen else kl8;Image.fromarray(kl9).save(f'kop-{n}.webp',quality=88,exact=True)   # wenkbrauwen in de doorzichtigheid: het spel geeft ze de haarkleur van de bewoner
    Image.fromarray(kl8).save(f'kop-{n}.png')
    re=np.stack([np.clip(.5+hu*.5/.45,0,1),np.clip(.5+hv*.5/.45,0,1),np.clip(ao,0,1)],-1);Image.fromarray((re*255+.5).astype(np.uint8)).save(f'kopr-{n}.webp',quality=90);Image.fromarray((re*255+.5).astype(np.uint8)).save(f'kopr-{n}.png');print('gem',(K[g(jk,[1,1,3])>.3]).mean(0),'helling',np.percentile(np.abs(hu[m]),[50,95,99]))
for n in sys.argv[1:] or KL: maak(n)
