from vorm import *
"""Geit van het kamp: Corsicaans type (Capgenes, Corse; Wikipedia, Corsican goat): klein tot middelgroot, lang haar, smalle kop, kleine oren, evenwijdige gebogen hoorns, sik.
Geraamte gelijk aan BOUWPLAN.geit in viervoeter.js; de beweging blijft en de uier van het melken past eraan. De kleur is hier enkel licht en donker: de vacht zelf (zwart, ros, vaal, bont) komt per dier uit beest.js."""
S,E,C,F,H=[(.24,.47),(.17,.375),(.19,.215),(.182,.075),(.21,0)]; ZV=.075
P_,K,T,FA,HA=[(-.24,.535),(-.165,.39),(-.305,.265),(-.288,.08),(-.262,0)]; ZA=.08
O=A(.366,.826); U=nrm(A(.75,-.66)); V=A(-U[1],U[0])          # kop: U van achterhoofd naar neus, V van kaak naar voorhoofd; v = 0 op de lijn van het voorhoofd
kp=lambda u,v,z=0:(O[0]+U[0]*u+V[0]*v,O[1]+U[1]*u+V[1]*v,z); KU=(U[0],U[1],0); KV=(V[0],V[1],0)
OG=(.0880,-.0265,.0325); OR=.0134
OOR=dict(a=kp(.018,-.034,.030),d=nrm(A(-.52,.03,1)),l=.108,b=.0225,kij=nrm(A(.80,-.42,.45)),breed=[.55,.70,.98,1.0,.76,.40,.05],hoek=[2.6,1.9,1.25,.9],boog=-.006,dik=.0028)
DOOS=(A(-.47,-.012,-.02),A(.62,.95,.17))
_h0=A(*kp(.034,-.012,.0165)); HOORN=[_h0,_h0+A(.006,.085,.006),_h0+A(-.060,.165,.020),_h0+A(-.175,.185,.044)]      # Bezierlijn van de hoorn
def hoornlijn(t):
    t=np.asarray(t,float)[...,None]; a,b,c,d=HOORN; return a*(1-t)**3+b*3*t*(1-t)**2+c*3*t*t*(1-t)+d*t**3
def hoornblad(ns,na):      # [rij, hoek]: ovale doorsnede met een kiel vooraan en jaarringen
    t=np.linspace(0,1,ns)**.92; c=hoornlijn(t); T=nrm(hoornlijn(np.minimum(t+.01,1))-hoornlijn(np.minimum(t+.01,1)-.02)); Z=np.tile(A(.12,0,1),(ns,1)); Z=nrm(Z-T*(Z*T).sum(1)[:,None]); N=nrm(np.cross(Z,T)); h=np.linspace(0,2*np.pi,na); r=.0175*(1-t**1.6*.86)*(1+.028*np.sin(t**.8*88.)*(1-t)); kiel=1+.16*np.exp(-((((h+np.pi)%(2*np.pi))-np.pi)/.5)**2)
    dr=t[:,None]*1.1; return c[:,None]+N[:,None]*(np.cos(h+dr)*r[:,None]*kiel)[...,None]+Z[:,None]*(np.sin(h+dr)*r[:,None]*.72)[...,None],t
def klauw(P,x,z,l=.0290,h=.038):      # gespleten hoef: twee smalle teenschoenen en twee bijklauwtjes
    y=P[...,1]; d=1e3
    for s in(-1,1):
        t=np.clip(y/h,0,1); cx=x-.004-.013*t; rx=l-.008*t; cz=z+s*.0108; rz=.0100-.0012*t; q=((np.abs((P[...,0]-cx)/rx)**2.4+np.abs((P[...,2]-cz)/rz)**2.4)**(1/2.4)-1)*np.minimum(rx,rz); q=smax(q,-y,.004); d=np.minimum(d,smax(q,y-h+.30*np.clip((x+l-.006)-P[...,0],0,.05),.004))
    return d
def been(P,rij,k0=.01):
    d=None
    for a,b,ra,rb,k in rij: q=lid(P,a,b,ra,rb) if b is not None else ei(P,a,ra); d=q if d is None else smin(d,q,k)
    return d
def veld(P):
    R=Ruis(3)
    d=ei(P,(.045,.505,0),(.230,.132,.094)); d=smin(d,ei(P,(-.07,.480,0),(.195,.122,.112)),.06); d=smin(d,ei(P,(-.13,.572,0),(.17,.064,.066)),.05); d=smin(d,ei(P,(-.24,.565,0),(.112,.080,.070),(1,.42,0)),.045)
    d=smin(d,ei(P,(-.165,.612,.058),(.034,.012,.014)),.04); d=smin(d,ei(P,(-.325,.553,.034),(.024,.020,.018)),.035); d=smin(d,ei(P,(.150,.643,0),(.080,.034,.021)),.05); d=smin(d,lid(P,(.14,.634,0),(-.20,.628,0),(.012,.012),(.012,.014)),.04)
    d=smin(d,ei(P,(.235,.480,0),(.054,.082,.050)),.045); d=smin(d,ei(P,(.195,.408,0),(.070,.036,.032)),.05)
    h=lid(P,(.200,.568,0),(.340,.766,0),(.084,.042),(.043,.029)); h=smin(h,lid(P,(.15,.622,0),(.318,.798,0),(.024,.020),(.018,.019)),.04); d=smin(d,h,.055); d=smin(d,lid(P,(.258,.490,.018),(.364,.706,.012),(.032,.022),(.018,.014)),.04)
    d=smin(d,lid(P,(.140,.618,.044),(.252,.478,.078),(.044,.024),(.040,.031)),.024); d=smin(d,lid(P,(.248,.468,.077),(.168,.388,.078),(.038,.028),(.034,.024)),.028)
    d=smin(d,lid(P,(-.235,.552,.052),(-.180,.410,.082),(.092,.038),(.050,.031)),.035); d=smin(d,lid(P,(-.298,.535,.042),(-.262,.385,.070),(.040,.030),(.028,.021)),.030); d=smin(d,ei(P,(-.166,.405,.085),(.028,.034,.021)),.025)
    # kop: smal en droog, vlak voorhoofd, hoge zijwaartse oogkas, fijne snuit
    k=ei(P,kp(.046,-.042),(.054,.041,.0375),KU); k=smin(k,ei(P,kp(.048,-.016),(.040,.020,.0300),KU),.020); k=smin(k,ei(P,kp(.012,-.026),(.022,.024,.024),KU),.020); k=smin(k,ei(P,kp(.074,-.066,.0150),(.044,.034,.0185),KU),.018)
    k=smin(k,ei(P,kp(.086,-.0190,.0265),(.026,.0125,.0150),KU),.012); k=smin(k,lid(P,kp(.095,-.044),kp(.192,-.040),(.040,.0310),(.0295,.0250)),.022); k=smin(k,lid(P,kp(.100,-.0130),kp(.196,-.0165),(.0120,.0170),(.0110,.0150)),.016)
    k=smin(k,lid(P,kp(.058,-.093),kp(.182,-.0685),(.0195,.0185),(.0145,.0155)),.018); k=smin(k,ei(P,kp(.2000,-.0360),(.0200,.0265,.0265),KU),.012); k=smin(k,ei(P,kp(.1905,-.0675),(.0205,.0125,.0185),KU),.010); k=smin(k,lid(P,kp(.082,-.049,.0325),kp(.158,-.047,.0225),(.0070,.0052),(.0050,.0036)),.010)      # kaak, lippen, kin, jukbeen
    for zz in(1,): k=smin(k,ei(P,kp(.033,-.010,.0175),(.022,.012,.017),KU),.012)      # hoornpit
    oc=kp(*OG); bol=np.linalg.norm(P-A(*oc),axis=-1); k=smin(k,bol-OR-.0018,.012); q=(P-A(*oc))@np.stack([A(.985,-.17,0),A(.17,.985,0),A(0,0,1)]).T; am=(np.abs(q[...,1]-.0004)/(.0074)+(q[...,0]/.0138)**2-1)*.0062; k=smax(k,-np.maximum(am,.002-q[...,2]),.0022)
    k=smin(k,ei(P,kp(.2130,-.0290),(.0100,.0110,.0135),KU),.005); ng=ei(P,kp(.2165,-.0265,.0098),(.0092,.0034,.0056),(U[0]*.75-V[0]*.6,U[1]*.75-V[1]*.6,.35)); k=smax(k,-ng,.0025)
    pu=(P[...,:2]-O)@U; pv=(P[...,:2]-O)@V; ml=np.abs(pv+.0545-.10*(pu-.195)+.0018*np.sin((pu-.15)*60)); k=k+.0021*np.exp(-(ml/.0030)**2)*glad(.146,.168,pu)-.0009*np.exp(-((ml-.0062)/.0035)**2)*glad(.155,.180,pu); mid=np.maximum(P[...,2]-.0005,np.maximum(.206-pu,np.abs(pv+.040)-.014)); mid=np.maximum(mid,0*pu-1); k=smax(k,-mid+.0006,.003); d=smin(d,k,.030)
    z=ZV; p=been(P,[((.172,.385,z),(.190,.235,z),(.040,.029),(.0205,.0180),0),((.148,.380,z),None,(.021,.018,.014),0,.018),((.1945,.218,z),None,(.0250,.0300,.0240),0,.010),((.191,.205,z),(.187,.085,z),(.0112,.0118),(.0110,.0120),.012),((.178,.205,z),(.173,.088,z),(.0078,.0080),(.0082,.0085),.009),((.1835,.078,z),None,(.0190,.0180,.0190),0,.010),((.187,.072,z),(.203,.036,z),(.0145,.0165),(.0170,.0190),.012)])
    p=np.minimum(p,smin(p,smin(ei(P,(.1660,.0640,z-.010),(.0065,.0095,.0055)),ei(P,(.1660,.0640,z+.010),(.0065,.0095,.0055)),.001),.003)); d=smin(d,p,.026)
    z=ZA; q=been(P,[((-.180,.400,z),(-.288,.288,z),(.054,.033),(.0230,.0175),0),((-.250,.375,z),(-.324,.297,z),(.0180,.0140),(.0085,.0075),.016),((-.300,.268,z),None,(.0245,.0330,.0205),0,.013),((-.323,.288,z),None,(.0125,.0200,.0118),0,.007),((-.302,.250,z),(-.293,.095,z),(.0128,.0120),(.0114,.0120),.012),((-.317,.262,z),(-.306,.095,z),(.0085,.0080),(.0080,.0082),.009),((-.291,.083,z),None,(.0190,.0185,.0187),0,.010),((-.287,.076,z),(-.268,.036,z),(.0145,.0165),(.0165,.0185),.012)])
    q=smin(q,smin(ei(P,(-.3080,.0660,z-.010),(.0065,.0095,.0055)),ei(P,(-.3080,.0660,z+.010),(.0065,.0095,.0055)),.001),.003); d=smin(d,q,.026)
    d=smin(d,lid(P,(-.318,.600,0),(-.366,.644,0),(.011,.012),(.007,.008)),.020); d=smin(d,lid(P,(-.366,.644,0),(-.392,.654,0),(.007,.008),(.003,.003)),.010)
    op=glad(.33,.42,P[...,1])*(1-glad(.36,.42,P[...,0])); d=d+op*(.0011*R(P,16.)+.0006*R(P+3.1,45.))
    d=smin(d,klauw(P,H[0]+.002,ZV),.003); d=smin(d,klauw(P,HA[0]+.002,ZA),.003); return smin(d,bol-OR,.0008)
def botten():
    L=[('romp',(.14,.505,0),(-.08,.485,0),.130,.135),('borst',(.20,.54,0),(.06,.54,0),.105,.115),('bekken',(-.08,.52,0),(-.23,.55,0),.120,.105),('bekken',(-.24,.55,0),(-.29,.51,0),.10,.075),('borst',(.18,.635,0),(.05,.62,0),.035,.035),('borst',(.255,.50,0),(.22,.42,0),.065,.055),
       ('nek',(.215,.57,0),(.300,.675,0),.086,.058),('nek2',(.300,.675,0),(.344,.768,0),.058,.050),('kop',kp(.045,-.040),kp(.20,-.040),.046,.024),('kop',kp(.010,-.025),kp(.07,-.075),.028,.034),('staart1',(-.325,.605,0),(-.375,.65,0),.018,.014),('staart2',(-.375,.65,0),(-.41,.66,0),.014,.010)]
    for s,k in((-1,'L'),(1,'R')):
        for n,J,z,D in(('voor',(S,E,C,F,H),ZV,(.062,.036,.021,.018,.021)),('achter',(P_,K,T,FA,HA),ZA,(.090,.050,.023,.018,.021))):
            Z=[z*.8*s]+[z*s]*4
            for i in range(4): L.append((n+k+str(i+1),(*J[i],Z[i]),(*J[i+1],Z[i+1]),D[i]*(.8 if i==0 else 1),D[i+1]))
    return L
_poot=lambda w,c='234': sum(w[k] for k in w if k[:4] in('voor','acht')and k[-1] in c)
def stroom(P,n,w):
    a=np.abs(P[...,2:3]); g=lambda *q: A(*q)
    f=(w['romp']+w['bekken'])[...,None]*(g(-.42,-.55,0)+a*g(0,-9.,0))+w['borst'][...,None]*g(-.35,-1,0)+(w['nek']+w['nek2'])[...,None]*g(-.55,-.85,0)+w['kop'][...,None]*(-g(U[0],U[1],0)+a*g(0,-6.,0))+_poot(w)[...,None]*g(-.12,-1,0)+_poot(w,'1')[...,None]*g(-.25,-1,0)+(w['staart1']+w['staart2'])[...,None]*g(-1,.15,0)
    f=f-n*(f*n).sum(-1,keepdims=True); return nrm(f)
def _lok(P): q=P[...,:2]-O; return q@U,q@V,np.abs(P[...,2])
def kleur(P,w,deel,F1,F2):      # grijs = vacht (wordt in het spel gekleurd), kleur = hoef, neus, lid
    x,y=P[...,0],P[...,1]; u,v,z=_lok(P); mx=lambda a,b,t:a+(b-a)*t[...,None]; kop=w['kop']; been=_poot(w)
    k=np.full(P.shape,.52)*(1+.13*F1+.08*F2)[...,None]; k=mx(k,k*.80,glad(.44,.36,y)*(1-been)*(1-kop)*.6); k=mx(k,k*1.12,glad(.58,.66,y)*(1-kop)*(1-been)*.6); k=mx(k,k*.72,kop*glad(-.050,-.085,v)*.5)
    _,vs=vastdeel(P,w,deel); k=np.where((vs>0)[...,None],mx(k,A(.052,.040,.034)*(1+.3*F2)[...,None],vs),k)
    k=np.where((deel==1)[...,None],A(.050,.041,.034)*(1+.35*F2+.35*np.sin(y*520+4*F1)*.4)[...,None]*(1+.6*glad(.012,.034,y))[...,None],k); return np.where((deel==2)[...,None],A(.25,.15,.05),k)
def vastdeel(P,w,deel):      # hoeveel van dit punt zijn eigen kleur houdt: hoef, oog, neus, ooglid, mondrand
    u,v,z=_lok(P); kop=w['kop']; ngk=glad(.0085,.0060,np.hypot((u-.2165)*.8,(v+.0265)*1.6))*glad(.0040,.0060,z); neus=glad(.2085,.2150,u+.0010*np.sin(z*900))*glad(-.050,-.043,v); e=np.hypot(P[...,0]-kp(*OG)[0],(P[...,1]-kp(*OG)[1])*1.35); lid_=glad(.0190,.0160,e)*glad(.026,.031,z); ml=np.abs(v+.0545-.10*(u-.195)+.0018*np.sin((u-.15)*60)); mnd=glad(.0036,.0010,ml)*glad(.146,.165,u); vs=kop*np.maximum(np.maximum(neus,lid_),np.maximum(mnd*.9,ngk))
    return np.where((deel==1)|(deel==2),1,vs),vs
def deel(P):
    r=np.zeros(P.shape[:-1]); x,y=P[...,0],P[...,1]; Q=np.concatenate([P[...,:2],np.abs(P[...,2:])],-1); hx=np.where(x>0,H[0],HA[0])+.002; r[(y<.036-.30*np.clip(hx+.0215-x,0,.05)-.002)]=1
    for bx in(.1660,-.3080): r[(np.abs(x-bx+.002)<.0065)&(np.abs(y-.0625)<.0085)&(np.abs(np.abs(Q[...,2]-(ZV if bx>0 else ZA))-.0105)<.006)]=1
    r[(np.abs(np.linalg.norm(Q-A(*kp(*OG)),axis=-1)-OR)<.0007)&(Q[...,2]>OG[2]+.0015)]=2; return r
def vol(P,w): u,v,z=_lok(P); return 1-w['kop']*(.84+.08*glad(.16,.20,u))-.35*np.clip(_poot(w),0,1)
def oorkleur(u,d,F1,F2):
    b=np.full((len(u),3),.46)*(1+.15*F1+.08*F2)[:,None]; i=A(.25,.165,.135)*(1+.10*F1)[:,None]*(.55+.45*glad(.0,.35,u))[:,None]; return np.where((d==6)[...,None],i,b)
def hoornkleur(t,F1,F2):      # grijsbruin hoorn, donkere groeven tussen de ringen, lichtere versleten punt
    k=A(.225,.190,.150)*(1+.18*F1+.12*F2)[:,None]; g=glad(.1,-.8,np.sin(t**.8*88.))*(1-t); k=k*(1-.45*g)[:,None]; k=k*(.62+.38*glad(0,.10,t))[:,None]; return k+(A(.12,.10,.085)-k)*(glad(.55,1.,t)*.55)[:,None]
def plukken(P,n,w,dk,rng):
    N=len(P); u,v,z=_lok(P); y=P[:,1]; been=_poot(w); kop=w['kop']>.5; hals=w['nek']+w['nek2']; st=w['staart1']+w['staart2']; bov=_poot(w,'1')
    lang=np.full(N,.118); lang+=.042*glad(.54,.42,y); lang-=.045*w['nek2']; lang*=1-.60*glad(-.32,-.25,P[:,0])*glad(-.03,-.10,P[:,0])*glad(.50,.43,y); lang=np.where(st>.5,.034,lang); lang=np.where(been>.5,.0085+.030*glad(.30,.40,y)+.006*glad(.2,.8,-n[:,0]),lang); kr=glad(.075,.055,y)*glad(.036,.046,y); lang=np.where(kr>.3,.014,lang); ov=glad(.050,.020,u); lang=np.where(kop,.008+.030*ov*glad(-.05,-.03,v)+.012*glad(-.072,-.092,v),lang)
    kans=np.full(N,.110); kans+=.02*hals+.03*bov; kans=np.where(st>.5,.20,kans); kans=np.where(been>.5,.075,kans); kans=np.where(kop,.035+.17*ov,kans); kans[(dk>0)|(kop&(u>.185))]=0; kans[kop&(np.hypot(P[:,0]-kp(*OG)[0],P[:,1]-kp(*OG)[1])<.021)]=0; kans[y<.034]=0; kans[kop&(np.hypot(P[:,0]-_h0[0],P[:,1]-_h0[1])<.017)&(z<.034)]*=.6
    br=np.where(kop,.0030,np.where(been>.5,.0034,.0080)); return lang*rng.uniform(.75,1.2,N),br,np.where(kop,.09,np.where(been>.5,.12,.04))*rng.uniform(.4,1.5,N),kans
def extra(rng,helling):
    L=[]; n=210; t=rng.random(n); s=rng.normal(0,.0060,n); c=np.array([kp(.160+.034*q,-.0705-.003*q) for q in t]); P=np.stack([c[:,0],c[:,1]+.004,s],-1); f=nrm(np.stack([-.16+rng.normal(0,.07,n),-np.ones(n),s*9],-1)); L.append(dict(p=P,n=nrm(np.stack([rng.normal(.25,.5,n),0*s,np.sign(s)+.001],-1)),f=f,l=(.035+.095*(1-np.abs(t-.5)*1.7)*np.exp(-(s/.009)**2))*rng.uniform(.45,1.1,n),b=.0050,o=.0,z=np.tile(A(*kp(.12,-.085,.012)),(n,1)),bot='kop',t=rng.uniform(.8,1.25,n)))      # sik
    n=130; t=rng.random(n); s=rng.normal(0,.012,n); c=np.array([kp(.012+.034*q,.002) for q in t]); P=np.stack([c[:,0],c[:,1]-.002,s],-1); f=nrm(np.stack([.42+rng.normal(0,.2,n),-.25+0*t,s*26],-1)); L.append(dict(p=P,n=np.tile(A(*KV),(n,1)),f=f,l=rng.uniform(.022,.040,n),b=.0042,o=.10,z=np.tile(A(*kp(.05,-.005,.01)),(n,1)),bot='kop',t=rng.uniform(.8,1.2,n)))      # kuif tussen de hoorns
    n=230; t=rng.random(n); x=-.30+.50*t; s=rng.choice([-1,1],n); P=np.stack([x,.632+.006*np.sin(t*9)+0*t,s*.004],-1); f=nrm(np.stack([-.55+0*t,.10+0*t,s*(1.1+.3*rng.random(n))],-1)); L.append(dict(p=P,n=nrm(np.stack([0*t,1+0*t,s*.25],-1)),f=f,l=rng.uniform(.07,.11,n),b=.0088,o=.02,z=np.stack([x,.62+0*t,s*.03],-1),t=rng.uniform(.6,1.1,n),kort=1))      # scheiding op de rug
    return L
INST=dict(n0=11500,kopfijn=1.7,kopr=.24,soepel=.027,lokver=.14,oor=(11,9),hoorn=(20,9),lod=(.26,.07),draad=.0022,haar=.045,relief=.0016,strooi=70000,pluktint=(.86,1.15),seg=3,krul=.20,stalen=34,warrig=.07,haarkleur=.32,haarkleur2=.13,plukverloop=[.70,.70,.90,.90,1.,1.,1.06]); KC=kp(.09,-.045)
