from vorm import *
"""Hond van het kamp: het Corsicaanse hondentype (Cursinu: 46-58 cm schofthoogte, getijgerd of reekleurig, korte tot halflange vacht, wat wit aan borst en poten; Wikipedia, Corsican Dog).
Geraamte gelijk aan BOUWPLAN.hond in viervoeter.js; de beweging blijft."""
S,E,C,F,H=[(.18,.355),(.12,.27),(.135,.125),(.128,.038),(.165,0)]; ZV=.062
P_,K,T,FA,HA=[(-.2,.39),(-.115,.265),(-.255,.15),(-.232,.038),(-.195,0)]; ZA=.062
O=A(0.263,0.548); U=nrm(A(.965,-.262)); V=A(.262,.965)          # kop: U van achterhoofd naar neus, V omhoog
kp=lambda u,v,z=0:(O[0]+U[0]*u+V[0]*v,O[1]+U[1]*u+V[1]*v,z); KU=(U[0],U[1],0); KV=(V[0],V[1],0)
OG=(.0930,.0050,.0222); OR=.0124
# hangoor: zet aan op een smalle plooi, komt eerst wat omhoog en valt dan langs de wang
_k3=lambda u,v,z: A(*kp(u,v,z)); _as=[_k3(*q) for q in((.016,.004,.016),(.016,.0255,.0350),(.019,.0245,.0480),(.024,.008,.0545),(.032,-.020,.0555),(.041,-.054,.0500))]
OOR=dict(a=_as[1],d=nrm(_as[-1]-_as[1]),l=float(np.linalg.norm(_as[-1]-_as[1])))
def oorblad(ns,na,veld,helling):
    from scipy.interpolate import make_interp_spline
    t=np.linspace(0,1,ns); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(_as,axis=0),axis=1))]; sp=make_interp_spline(L/L[-1],np.array(_as),k=2); c=sp(t); T=nrm(sp(np.minimum(t+.01,1))-sp(np.minimum(t+.01,1)-.02))
    h=np.linspace(-1,1,na); b=np.interp(t,[0,.12,.3,.5,.7,.86,.95,1],[.0070,.0155,.0235,.0285,.0270,.0195,.0105,.0020]); vr=A(*KU)+A(*KV)*.15; W=nrm(vr-T*(T@vr)[:,None]); N=np.cross(W,T); N*=np.sign((N*A(0,.5,1)).sum(1))[:,None]      # N wijst van de kop weg
    hh=h[None]; tt=t[:,None]; bol=-.0075*hh**2*np.interp(tt,[0,.2,.6,1],[1.6,1.1,.55,.2])+.0032*np.exp(-((hh-.42)/.20)**2)*np.interp(tt,[0,.25,.8],[1.2,.9,0])-.0022*np.exp(-((hh-.05)/.22)**2)*np.interp(tt,[.05,.3,.75],[0,1,0])
    golf=.0022*np.sin(tt*7+1.)*hh*glad(.3,.7,tt); X=c[:,None]+W[:,None]*(h[None,:,None]*b[:,None,None])+N[:,None]*(bol+golf)[...,None]
    los=np.interp(t,[0,.2,.35,.6,1],[.014,.010,.0075,.0060,.0045])[:,None]; vast=glad(.16,.34,t)[:,None]
    for _ in range(14):      # het blad legt zich tegen de wang zonder erin te zakken
        d=veld(X); g=helling(X); st=np.clip(.0022-d,0,.01)-np.clip(d-los*(.55+.45*(1-hh**2)),0,.01)*.35; X=X+g*(st*vast)[...,None]; M_=X.copy(); M_[1:-1,1:-1]=(X[:-2,1:-1]+X[2:,1:-1]+X[1:-1,:-2]+X[1:-1,2:])/4; X=X+(M_-X)*.35*vast[...,None]
    zak=np.interp(tt,[0,.13,.20,.32],[-.006,-.0045,.0,.02])+.02*glad(.75,.35,np.abs(hh))*glad(.10,.17,tt)      # de aanzet zit in de schedel, enkel de plooi komt eruit
    for _ in range(4): X=X-helling(X)*np.maximum(veld(X)-zak,0)[...,None]
    n=nrm(np.cross(np.gradient(X,axis=1),np.gradient(X,axis=0))); n*=np.sign((n*N[:,None]).sum(-1,keepdims=True)); dik=.0036*glad(-.05,.2,tt)*(1-.55*tt)*(1-np.abs(hh)**5*.9); return np.stack([X+n*dik[...,None],X],1)      # [rij, 0 = buiten / 1 = binnen, kolom]
DOOS=(A(-.45,-.012,-.02),A(.53,.72,.15))
def poot(P,x,z):
    d=ei(P,(x-.010,.0175,z),(.029,.0165,.0205)); 
    for dx,dz in((.008,-.0068),(.008,.0068),(-.001,-.0175),(-.001,.0175)): d=smin(d,ei(P,(x+dx,.0125,z+dz),(.0150,.0118,.0072)),.0045); d=smin(d,lid(P,(x+dx-.012,.026,z+dz*.8),(x+dx+.004,.018,z+dz),(.006,.005),(.006,.0055)),.006)
    for dx,dz in((.0225,-.0068),(.0225,.0068),(.0125,-.0180),(.0125,.0180)): d=smin(d,lid(P,(x+dx-.003,.0110,z+dz),(x+dx+.0055,.0050,z+dz),(.0030,.0026),(.0014,.0012)),.0015)
    return smax(d,-P[...,1],.003)
def veld(P):
    R=Ruis(3)
    # romp: diepe borst, opgetrokken buik, gespierde lendenen
    d=ei(P,(.095,.362,0),(.165,.104,.076),(1,.06,0)); d=smin(d,ei(P,(.03,.352,0),(.13,.092,.073),(1,.16,0)),.05); d=smin(d,lid(P,(.02,.392,0),(-.16,.404,0),(.062,.060),(.050,.050)),.045)
    d=smin(d,ei(P,(-.185,.397,0),(.080,.062,.058),(1,-.10,0)),.04); d=smin(d,ei(P,(.100,.449,0),(.098,.023,.024),(1,.05,0)),.045); d=smin(d,ei(P,(.203,.356,0),(.040,.062,.040)),.045); d=smin(d,ei(P,(.15,.290,0),(.08,.026,.028)),.06)
    d=smin(d,ei(P,(-.165,.428,.022),(.07,.016,.022)),.05)
    # hals
    h=lid(P,(.165,.405,0),(.270,.518,0),(.062,.044),(.0325,.0305)); h=smin(h,lid(P,(.11,.442,0),(.252,.540,0),(.020,.022),(.014,.018)),.022); d=smin(d,h,.038); d=smin(d,lid(P,(.205,.365,.024),(.267,.511,.018),(.023,.017),(.015,.012)),.035)
    # schouder en opperarm, dij en bil
    d=smin(d,lid(P,(.108,.432,.036),(.194,.342,.061),(.040,.024),(.035,.0275)),.032); d=smin(d,lid(P,(.186,.340,.063),(.114,.276,.065),(.033,.0275),(.028,.0235)),.011)
    d=smin(d,lid(P,(-.195,.385,.036),(-.142,.285,.060),(.083,.050),(.054,.040)),.020); d=smin(d,lid(P,(-.245,.375,.030),(-.205,.245,.056),(.033,.031),(.021,.019)),.011); d=smin(d,ei(P,(-.120,.270,.062),(.024,.026,.021)),.02)
    # hoofd
    k=ei(P,kp(.043,-.006),(.057,.043,.0435),KU); k=smin(k,ei(P,kp(.004,.011),(.026,.020,.026),KU),.018); k=smin(k,ei(P,kp(.056,-.026,.0265),(.036,.025,.0200),KU),.014)       # schedel, achterhoofd, wang
    k=smin(k,ei(P,kp(.072,.0125,.0140),(.026,.0145,.0165),KU),.020); k=smin(k,lid(P,kp(.082,-.022),kp(.1665,-.0225),(.0280,.0270),(.0185,.0150)),.022)      # wenkbrauw, snuit
    k=smin(k,lid(P,kp(.104,-.0050),kp(.1765,-.0080),(.0100,.0115),(.0095,.0105)),.011); k=smin(k,lid(P,kp(.070,-.051),kp(.158,-.0425),(.0150,.0205),(.0092,.0112)),.014); k=smin(k,ei(P,kp(.143,-.0320,.0112),(.033,.0125,.0100),KU),.012)       # neusrug, onderkaak, lippen
    oc=kp(*OG); k=smin(k,np.linalg.norm(P-A(*oc),axis=-1)-.0136,.010); q=(P-A(*oc))@np.stack([nrm(KU+A(0,0,-.62)),KV,nrm(A(.62*U[0],.62*U[1],1))]).T; am=(np.abs(q[...,1]-.0006-.16*q[...,0])/(.0082+.0010*glad(-.004,.008,-q[...,0]))+((q[...,0]-.0006)/.0126)**2-1)*.0048; k=smax(k,-np.maximum(am,.001-q[...,2]),.0025)
    k=smin(k,ei(P,kp(.1805,-.0085),(.0088,.0080,.0094),KU),.0035); k=smax(k,-ei(P,kp(.1880,-.0082,.0056),(.0052,.0024,.0027),(U[0],U[1],.5)),.002)      # neus en neusgat
    pu=(P[...,:2]-O)@U; pv=(P[...,:2]-O)@V; ml=np.abs(pv+.0405-.05*(pu-.15)+.004*np.sin((pu-.10)*32))-.0003-.0006*glad(.12,.17,pu); k=smax(k,-np.maximum(ml,.108-pu),.0028); mid=np.maximum(P[...,2]-.0006,np.maximum(.171-pu,np.abs(pv+.026)-.011)); k=smax(k,-mid,.002)      # mond en gleuf onder de neus
    d=smin(d,ei(P,(.262,.490,0),(.034,.024,.024),(.6,-.8,0)),.03); d=smin(d,k,.026)
    # voorpoot
    z=ZV; p=lid(P,(E[0],E[1]+.012,z),(.135,.13,z),(.0345,.0275),(.0165,.0155)); p=smin(p,ei(P,(.099,.279,z+.002),(.0185,.0175,.0150)),.006); p=smin(p,ei(P,(.137,.122,z),(.0168,.0190,.0162)),.012); p=smin(p,lid(P,(.135,.115,z),(.142,.036,z),(.0142,.0152),(.0158,.0180)),.012); p=smin(p,ei(P,(.119,.112,z),(.0075,.0095,.0085)),.007); p=smin(p,poot(P,H[0]-.002,z),.012); d=smin(d,p,.022)
    # achterpoot
    z=ZA; q=lid(P,(-.122,.268,z),(-.243,.165,z),(.039,.0265),(.0155,.0138)); q=smin(q,lid(P,(-.185,.262,z-.003),(-.266,.172,z),(.0150,.0125),(.0065,.0060)),.014); q=smin(q,ei(P,(-.253,.152,z),(.0170,.0200,.0142)),.012); q=smin(q,ei(P,(-.270,.166,z),(.0085,.0110,.0082)),.009); q=smin(q,lid(P,(-.254,.145,z),(-.222,.040,z),(.0150,.0132),(.0150,.0172)),.014); q=smin(q,poot(P,HA[0]+.004,z),.012); d=smin(d,q,.024)
    # staart: sabelvormig, hoog gedragen
    st=[(-.235,.425),(-.285,.448),(-.335,.492),(-.370,.550),(-.384,.610),(-.372,.660)]; rs=[.026,.0205,.0175,.0155,.0125,.0065]
    for a,b,ra,rb in zip(st,st[1:],rs,rs[1:]): d=smin(d,lid(P,(*a,0),(*b,0),(ra,ra*.92),(rb,rb*.92)),.012)
    op=glad(.20,.30,P[...,1])*(1-glad(.27,.31,P[...,0])); d=d+op*(.0009*R(P,20.)+.0005*R(P+3.1,55.)); return smin(d,np.linalg.norm(P-A(*oc),axis=-1)-OR,.0008)
def botten():
    L=[('romp',(.15,.365,0),(-.05,.375,0),.095,.085),('borst',(.19,.375,0),(.07,.39,0),.080,.085),('bekken',(-.05,.385,0),(-.19,.40,0),.080,.068),('bekken',(-.19,.40,0),(-.225,.38,0),.068,.05),('borst',(.15,.44,0),(.06,.45,0),.03,.03),('borst',(.21,.36,0),(.18,.30,0),.052,.045),
       ('nek',(.18,.42,0),(.242,.482,0),.074,.058),('nek2',(.242,.482,0),(.275,.522,0),.058,.050),('kop',kp(.040,-.010),kp(.17,-.02),.046,.022),('kop',kp(.010,.008),kp(.06,-.035),.028,.034),('staart1',(-.255,.432,0),(-.335,.492,0),.024,.018),('staart2',(-.335,.492,0),(-.384,.60,0),.018,.014),('staart2',(-.384,.60,0),(-.372,.66,0),.014,.007)]
    for s,k in((-1,'L'),(1,'R')):
        for n,J,z,D in(('voor',(S,E,C,F,H),ZV,(.046,.029,.016,.016,.018)),('achter',(P_,K,T,FA,HA),ZA,(.068,.036,.017,.016,.018))):
            Z=[z*.8*s]+[z*s]*4
            for i in range(4): L.append((n+k+str(i+1),(*J[i],Z[i]),(*J[i+1],Z[i+1]),D[i]*(.8 if i==0 else 1),D[i+1]))
    return L
_poot=lambda w,c='234': sum(w[k] for k in w if k[:4] in('voor','acht')and k[-1] in c)
def stroom(P,n,w):
    a=np.abs(P[...,2:3]); g=lambda *q: A(*q); st=(w['staart1'])[...,None]*g(-.8,.6,0)+w['staart2'][...,None]*g(-.3,1,0)
    f=(w['romp']+w['bekken'])[...,None]*(g(-1,-.15,0)+a*g(0,-6.,0))+w['borst'][...,None]*g(-.8,-.7,0)+(w['nek']+w['nek2'])[...,None]*g(-.7,-.7,0)+w['kop'][...,None]*(-g(U[0],U[1],0)+a*g(0,-3.,0))+_poot(w)[...,None]*g(-.15,-1,0)+_poot(w,'1')[...,None]*g(-.4,-1,0)+st
    f=f-n*(f*n).sum(-1,keepdims=True); return nrm(f)
def _lok(P): q=P[...,:2]-O; return q@U,q@V,np.abs(P[...,2])
def _iris(u,v,z,F2):      # pupil en iris rond de kijkrichting: schuin naar voren
    q=np.stack([u-OG[0],v-OG[1],z-OG[2]],-1)/OR; h=np.arccos(np.clip(q@nrm(A(.66,.02,.75)),-1,1)); r=glad(.44,.50,h)[...,None]; b=(glad(.92,.74,h))[...,None]; return A(.006,.005,.005)*(1-r)+r*(A(.120,.056,.018)*b+A(.016,.010,.007)*(1-b))
def kleur(P,w,deel,F1,F2):
    x,y=P[...,0],P[...,1]; u,v,z=_lok(P); mx=lambda a,b,t:a+(b-a)*t[...,None]; kop=w['kop']; been=_poot(w); hals=w['nek']+w['nek2']; st=w['staart1']+w['staart2']
    ree,licht,donker,wit=A(.355,.195,.092),A(.56,.40,.245),A(.058,.044,.035),A(.72,.66,.57)
    k=np.broadcast_to(ree,P.shape).copy()*(1+.14*F1+.08*F2)[...,None]; kz=glad(-.075,.055,u+.6*v+.012*F1)*np.maximum(kop,w['nek2']); k=mx(k,k*A(.70,.64,.60),glad(.40,.455,y+.012*F1)*(1-been)*(1-kz)*.75)       # donkerder zadel
    onder=glad(.33,.27,y+.012*F1)*(1-been)*(1-kz); k=mx(k,licht,onder*.7); k=mx(k,licht,been*glad(.27,.12,y+.02*F1)*.55); k=mx(k,licht,glad(.052,.036,z)*been*.45)
    # tijgering: dwarse, gebroken strepen die de ribben volgen
    warp=.020*F1+.006*F2; a1=x+warp+.16*(y-.38)*np.where(x<-.1,-1.6,.5); vr=lambda f,p: glad(.35,.80,np.sin(a1*f+p+2.2*np.sin(y*38+F1*2)))    # fijne, gebroken dwarsstrepen van wisselende breedte over het hele lijf
    br=glad(-.55,.25,np.sin(y*62+x*41+3*F1)+.35*F2); s=np.maximum(vr(255.,0)*br,.75*vr(171.,2.)*glad(.5,-.3,np.sin(y*47-x*29))); ps=glad(.45,.9,np.sin(y*230+5*F1+x*60))*glad(.03,.10,y); s=np.where(been+hals>.6,.6*ps,s)*glad(.08,.30,np.abs(been-.5)+.06)*glad(.08,.30,np.abs(hals+kop*0-.5)+.06); k=mx(k,donker,s*(1-kz)*(1-.45*been)*(1-.5*onder)*.55)
    # borstvlek en sokken
    bv=glad(.205,.225,x+.010*F1)*glad(.030,.018,z+.006*F1)*glad(.26,.28,y)*glad(.455,.42,y)*(1-kop); k=mx(k,wit,bv*.92); sok=been*glad(.056,.040,y+.010*F1); k=mx(k,wit,sok*.88)
    # kop: donker masker, lichte wangen en wenkbrauwvlek
    k=mx(k,licht,kop*glad(-.010,-.034,v+.004*F1)*.6); mas=kop*glad(.118,.160,u+.010*F1); k=mx(k,donker*1.5,mas*.86); br=np.sqrt(((u-.098)/1.2)**2+((z-.0165)/1.0)**2); k=mx(k,licht,kop*glad(.0095,.004,br)*glad(.008,.014,v)*.05); k=mx(k,k*.62,kop*glad(.02,.0,z)*glad(.0,.03,v)*glad(.12,.06,u)*.7)
    e=np.hypot((u-OG[0]),(v-OG[1])*1.35); k=mx(k,A(.018,.014,.012),kop*glad(.0165,.0142,e)*glad(.015,.021,z)*.88); ml=np.abs(v+.0405-.05*(u-.15)+.004*np.sin((u-.10)*32)); k=mx(k,A(.02,.014,.012),kop*glad(.0032,.0012,ml)*glad(.104,.112,u)*.9)
    k=mx(k,donker*1.6,w['staart2']*glad(.56,.65,y)*.75); k=np.where((deel==1)[...,None],A(.022,.019,.018)*(1+.4*F2)[...,None],k); k=np.where((deel==2)[...,None],_iris(u,v,z,F2),k); return k
def deel(P):   # 1 = neusleer en nagels, 2 = oog
    r=np.zeros(P.shape[:-1]); u,v,z=_lok(P); r[ei(np.stack([P[...,0],P[...,1],np.abs(P[...,2])],-1),kp(.1815,-.0080),(.0098,.0082,.0100),KU)<.0004]=1; Q=np.concatenate([P[...,:2],np.abs(P[...,2:])],-1)
    for hx in(H[0]-.002,HA[0]+.004): r[(P[...,1]<.0135)&(P[...,0]>hx+np.where(np.abs(Q[...,2]-ZV)<.0125,.0235,.0135))&(P[...,0]<hx+.04)]=1
    r[(np.abs(np.linalg.norm(Q-A(*kp(*OG)),axis=-1)-OR)<.0006)&(Q[...,2]>OG[2]+.001)]=2; return r
def vol(P,w): u,v,z=_lok(P); return 1-w['kop']*(.10*glad(.02,.09,u)+.3*glad(.13,.17,u))
def oorkleur(u,d,F1,F2):
    b=np.broadcast_to(A(.165,.090,.048),(len(u),3))*(1+.15*F1)[:,None]; b=b*(1-.28*glad(.25,1.05,u+.10*F1)+.10*F2)[:,None]; i=np.broadcast_to(A(.36,.22,.17),(len(u),3))*.7; return np.where((d==6)[...,None],i+(b-i)*glad(.42,.22,u)[:,None],b)
def plukken(P,n,w,dk,rng):
    N=len(P); u,v,z=_lok(P); y=P[:,1]; been=_poot(w); kop=w['kop']>.5; hals=w['nek']+w['nek2']; st=w['staart1']+w['staart2']
    lang=np.full(N,.0145); lang+=.004*hals+.004*w['borst']-.004*w['nek2']; lang+=-.004*st+.012*st*glad(.0,-.7,n[:,1]-.6*n[:,0]); lang+=.007*glad(.0,.6,-n[:,0])*(y>.24)*(been<.5)*(P[:,0]<-.15); lang=np.where(been>.5,.0075+.006*glad(.2,.8,-n[:,0]),lang); ov=glad(.085,-.05,u+.6*v); lang=np.where(kop,.0065+.0115*ov,lang)
    kans=np.full(N,.155); kans+=.10*hals+.22*st; kans=np.where(been>.5,.11,kans); kans=np.where(kop,.20,kans); kans[(dk>0)|(kop&(u>.150))]=0; kans[kop&(np.hypot(u-OG[0],v-OG[1])<.019)]=0; kans[y<.018]=0
    return lang*rng.uniform(.7,1.25,N),np.where(kop,.0024+.0010*ov,.0032),np.where(kop,.09+.07*ov,.16)*rng.uniform(.5,1.4,N),kans
def extra(rng,helling):
    n=260; t=rng.random(n); st=np.array([[-.300,.440],[-.348,.488],[-.384,.548],[-.398,.608],[-.384,.655]]); s=np.linspace(0,1,5); c=np.stack([np.interp(t,s,st[:,0]),np.interp(t,s,st[:,1])],-1); z=rng.normal(0,.006,n); P=np.stack([c[:,0]+.006,c[:,1]+.004,z],-1); f=nrm(np.stack([-.75+.5*t,.10+1.1*t-.5*(1-t),z*20],-1))
    return [dict(p=P,n=nrm(np.stack([-.5+0*z,0*z,np.sign(z)+.001],-1)),f=f,l=rng.uniform(.010,.020,n)*np.interp(t,[0,.5,1],[.8,1.05,.75]),b=.0045,o=.05,z=np.tile(A(-.375,.585,.0),(n,1)),t=rng.uniform(.75,1.15,n))]
INST=dict(n0=14000,kopfijn=1.9,kopr=.20,soepel=.018,oor=(17,11),lod=(.24,.065),draad=.0020,haar=.016,relief=.0007,strooi=70000,pluktint=(.98,1.22),plukverloop=[1.,1.,1.06,1.06,1.15]); KC=kp(.080,-.035)
