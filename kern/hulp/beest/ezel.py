from vorm import *
# geraamte (gelijk aan BOUWPLAN.ezel in viervoeter.js; de beweging blijft)
S,E,C,F,H=[(.39,.74),(.29,.585),(.315,.345),(.305,.125),(.345,0)]; ZV=.115
P_,K,T,FA,HA=[(-.37,.84),(-.26,.625),(-.475,.425),(-.45,.13),(-.41,0)]; ZA=.12
KS=1.17; O=A(.640,1.318); U=A(.60,-.80); V=A(.80,.60)          # kop: U van nek naar snuit, V naar het voorhoofd
kp1=lambda u,v,z=0:(O[0]+(U[0]*u+V[0]*v)*KS,O[1]+(U[1]*u+V[1]*v)*KS,z*KS)   # echte plaats; kp = plaats in de maat waarin de kop getekend is
kp=lambda u,v,z=0:(O[0]+U[0]*u+V[0]*v,O[1]+U[1]*u+V[1]*v,z); KU=(U[0],U[1],0); KV=(V[0],V[1],0)
OOR=dict(a=kp1(.012,-.030,.050),d=nrm(A(.02,1,.24)),l=.275,b=.041)
def hoef(P,x,z,l=.052,b=.041,h=.074):   # hoornschoen: smal en steil bij een ezel, vlakke zool
    y=P[...,1]; t=np.clip(y/h,0,1); cx=x-.006-.030*t; rx=l-.012*t; rz=b-.007*t; k=np.sqrt(((P[...,0]-cx)/rx)**2+((P[...,2]-z)/rz)**2); d=(k-1)*np.minimum(rx,rz); rand=h-.34*np.clip((x+l-.006)-P[...,0],0,.1); d=smax(d,-y,.006); return smax(d,y-rand,.006)
def veld(P):
    R=Ruis(3); z=lambda a,q:(a[0],a[1],q)
    # romp: ribbenkast, buik, lendenen, kruis
    d=ei(P,(.12,.770,0),(.36,.240,.178)); d=smin(d,ei(P,(-.09,.732,0),(.35,.232,.208)),.07); d=smin(d,ei(P,(.31,.80,0),(.20,.225,.13),(.5,1,0)),.07)
    d=smin(d,ei(P,(-.2,.885,0),(.30,.115,.115)),.07); d=smin(d,ei(P,(-.36,.872,0),(.185,.148,.142),(1,-.12,0)),.06); d=smin(d,ei(P,(.225,.955,0),(.17,.07,.038)),.09)      # schoft
    d=smin(d,ei(P,(-.31,.985,.045),(.15,.045,.055)),.07); d=smin(d,ei(P,(-.27,.945,.112),(.05,.045,.03)),.07)      # heupknobbel
    d=smin(d,ei(P,(.425,.735,.045),(.07,.115,.06)),.06); d=smin(d,ei(P,(.33,.625,.02),(.12,.075,.06)),.07)          # borst
    # schouder: blad, opperarm
    d=smin(d,lid(P,(.235,.945,.088),(.40,.75,.120),(.062,.034),(.066,.046)),.05); d=smin(d,lid(P,(.41,.745,.118),(.27,.635,.118),(.060,.044),(.074,.044)),.045)
    # hals
    hals=lid(P,(.33,.905,0),(.645,1.195,0),(.180,.086),(.130,.070)); hals=smin(hals,lid(P,(.27,.985,0),(.625,1.275,0),(.055,.036),(.040,.030)),.06); d=smin(d,hals,.075); d=smin(d,lid(P,(.42,.80,.035),(.625,1.05,.03),(.05,.040),(.040,.032)),.05)
    # dij en bil
    d=smin(d,lid(P,(-.36,.86,.10),(-.29,.65,.128),(.155,.062),(.085,.05)),.06); d=smin(d,lid(P,(-.455,.83,.075),(-.40,.60,.108),(.066,.052),(.050,.034)),.05); d=smin(d,ei(P,(-.265,.665,.135),(.052,.06,.036)),.04); d=smin(d,lid(P,(-.16,.80,.135),(-.24,.68,.13),(.05,.02),(.04,.018)),.05)
    # hoofd
    PW=P; P=A(*O,0)+(P-A(*O,0))/KS
    kop=lid(P,kp(.098,-.088),kp(.22,-.078),(.082,.076),(.076,.062)); kop=smin(kop,lid(P,kp(.22,-.074),kp(.415,-.066),(.070,.055),(.055,.046)),.05); kop=smin(kop,ei(P,kp(.115,-.030),(.115,.032,.066),KU),.035)
    kop=smin(kop,ei(P,kp(.130,-.130,.043),(.094,.082,.030),KU),.03); kop=smin(kop,lid(P,kp(.11,-.185,.030),kp(.36,-.120,.018),(.030,.020),(.024,.020)),.04)      # kaak
    kop=smin(kop,ei(P,kp(.435,-.056),(.052,.054,.051),KU),.03); kop=smin(kop,ei(P,kp(.462,-.086),(.032,.028,.041),KU),.022); kop=smin(kop,ei(P,kp(.415,-.124),(.050,.024,.036),KU),.022)        # neus, bovenlip, onderlip
    kop=smin(kop,lid(P,kp(.115,-.030,.068),kp(.195,-.055,.062),(.012,.010),(.010,.008)),.025); kop=smin(kop,lid(P,kp(.195,-.085,.060),kp(.32,-.078,.045),(.009,.006),(.007,.005)),.03)     # wenkboog, jukbeenlijst
    oc=kp(.158,-.060,.0565); oog=np.linalg.norm(P-A(*oc),axis=-1)-.0245; bol=np.linalg.norm(P-A(*oc),axis=-1)-.0288; kop=smin(kop,bol,.012)
    q=(P-A(*oc))@np.stack([nrm(KU+A(0,0,-.12)),nrm(KV-A(0,0,0)),A(0,0,1)]).T; amandel=(np.abs(q[...,1]+.0010-.10*q[...,0])/.0122+(q[...,0]/.0222)**2-1)*.0085; kas=np.maximum(amandel,.004-q[...,2]); kop=smax(kop,-kas,.004)
    kop=smin(kop,lid(P,kp(.133,-.039,.073),kp(.186,-.046,.071),(.0050,.0045),(.0045,.004)),.008)      # plooi boven het oog
    ng=ei(P,kp(.440,-.046,.047),(.021,.0085,.017),(U[0]*.75+V[0]*.66,U[1]*.75+V[1]*.66,0)); kop=smin(kop,ei(P,kp(.440,-.044,.036),(.033,.023,.018),KU),.016); kop=smax(kop,-ng,.007)
    pu=(P[...,:2]-O)@U; pv=(P[...,:2]-O)@V; m=np.abs(pv+.108-.05*(pu-.42)-.004*np.sin((pu-.36)*40))-.0004-.0012*glad(.36,.47,pu); kop=smax(kop,-np.maximum(m,.372-pu),.006)      # mond
    P=PW; kop=kop*KS; d=smin(d,kop,.045)
    # voorpoot
    z1=ZV; p=lid(P,z(E,z1),(.312,.40,z1),(.066,.046),(.036,.031)); p=smin(p,ei(P,(.255,.590,z1),(.036,.028,.022)),.03); p=smin(p,ei(P,(.321,.352,z1),(.0385,.054,.0375)),.024); p=smin(p,lid(P,(.312,.33,z1),(.307,.15,z1),(.0190,.0190),(.0180,.0180)),.022); p=smin(p,lid(P,(.292,.33,z1),(.286,.145,z1),(.0125,.012),(.013,.0125)),.012); p=smin(p,ei(P,(.302,.128,z1),(.0305,.031,.0285)),.022); p=smin(p,lid(P,(.306,.118,z1),(.334,.055,z1),(.0225,.0225),(.028,.029)),.016)
    p=p-.0085*glad(.62,.40,P[...,1])*glad(.05,.10,P[...,1]); d=smin(d,p,.035)
    # achterpoot
    z2=ZA; q=lid(P,(-.285,.64,z2+.004),(-.445,.452,z2),(.094,.056),(.038,.029)); q=smin(q,lid(P,(-.40,.60,z2-.004),(-.505,.472,z2),(.032,.024),(.013,.011)),.03); q=smin(q,ei(P,(-.468,.428,z2),(.0400,.058,.0325)),.026); q=smin(q,ei(P,(-.505,.458,z2),(.0235,.034,.019)),.018); q=smin(q,lid(P,(-.468,.40,z2),(-.452,.155,z2),(.022,.0205),(.0195,.0195)),.022); q=smin(q,lid(P,(-.497,.42,z2),(-.473,.15,z2),(.014,.0125),(.013,.0125)),.014); q=smin(q,ei(P,(-.453,.133,z2),(.028,.033,.026)),.028); q=smin(q,lid(P,(-.449,.12,z2),(-.420,.055,z2),(.0225,.0225),(.027,.028)),.016)
    q=q-.0085*glad(.66,.42,P[...,1])*glad(.05,.10,P[...,1]); d=smin(d,q,.035)
    d=smin(d,lid(P,(-.505,.945,0),(-.575,.78,0),(.030,.026),(.020,.018)),.03); d=smin(d,lid(P,(-.575,.78,0),(-.592,.52,0),(.019,.018),(.011,.011)),.02)     # staartwortel en staart
    # spieren en huid: zachte oneffenheid op romp en hals, weinig op kop en poten
    op=glad(.50,.70,P[...,1])*(1-glad(.60,.72,P[...,0])); d=d+op*(.0011*R(P,11.)+.0007*R(P+3.1,30.))
    d=smin(d,hoef(P,H[0]+.004,z1),.004); d=smin(d,hoef(P,HA[0]+.004,z2,.050,.038),.004); d=smin(d,oog,.0015); return d

# ---------- botten waar de huid aan hangt: (bot, a, b, ra, rb) ----------
def botten():
    L=[('romp',(.26,.79,0),(-.1,.77,0),.205,.215),('borst',(.33,.85,0),(.12,.84,0),.165,.18),('bekken',(-.12,.8,0),(-.36,.85,0),.2,.185),('bekken',(-.36,.86,0),(-.45,.8,0),.17,.12),('borst',(.3,1.,0),(.1,.97,0),.05,.06),('borst',(.42,.8,0),(.36,.7,0),.11,.1),
       ('nek',(.36,.9,0),(.55,1.08,0),.165,.13),('nek2',(.55,1.08,0),(.645,1.19,0),.13,.12),('kop',kp1(.06,-.08),kp1(.42,-.07),.095,.06),('kop',kp1(.02,-.05),kp1(.13,-.16),.06,.06),('staart1',(-.52,.93,0),(-.585,.78,0),.026,.016),('staart2',(-.585,.78,0),(-.6,.5,0),.016,.03)]
    for s,k in((-1,'L'),(1,'R')):
        for n,J,z,D in(('voor',(S,E,C,F,H),ZV,(.105,.062,.036,.025,.03)),('achter',(P_,K,T,FA,HA),ZA,(.155,.1,.045,.028,.031))):
            Z=[z*.8*s]+[z*s]*4
            for i in range(4): L.append((n+k+str(i+1),(*J[i],Z[i]),(*J[i+1],Z[i+1]),D[i]*(.8 if i==0 else 1),D[i+1]))
    return L
# ---------- haarrichting en kleur in rust ----------
def stroom(P,n,w):   # w = gewicht per bot (naam -> rij)
    a=np.abs(P[...,2:3]); g=lambda *q: A(*q); poot=sum(w[k] for k in w if k[:4] in('voor','acht')and k[-1] in '234')[...,None]; bov=sum(w[k] for k in w if k[-1]=='1' and k[:4] in('voor','acht'))[...,None]
    f=(w['romp']+w['bekken'])[...,None]*(g(-1,-.25,0)+a*g(0,-3.0,0))+w['borst'][...,None]*(g(-.8,-.8,0))+(w['nek']+w['nek2'])[...,None]*g(-.55,-.85,0)+w['kop'][...,None]*g(U[0],U[1],0)+poot*g(-.12,-1,0)+bov*g(-.35,-1,0)+(w['staart1']+w['staart2'])[...,None]*g(-.1,-1,0)
    f=f-n*(f*n).sum(-1,keepdims=True); return nrm(f)
def kleur(P,w,deel,F1,F2):   # deel: 0 vacht, 1 hoef, 2 oog, 5 oor buiten, 6 oor binnen; F1/F2 = grove en fijne ruis
    x,y,z=P[...,0],P[...,1],np.abs(P[...,2]); mx=lambda a,b,t:a+(b-a)*t[...,None]; kopw=w['kop']; q=P[...,:2]-O; u=q@U/KS; v=q@V/KS; zk=z/KS
    grijs,donker,licht=A(.335,.300,.268),A(.075,.062,.055),A(.66,.61,.54)
    k=np.broadcast_to(grijs,P.shape).copy(); k*=(1+.16*F1)[...,None]; k=mx(k,k*A(1.10,.97,.86),np.clip(.5+.9*F2,0,1)*.45)
    romp=1-np.clip(sum(w[b] for b in w if b[:4] in('voor','acht')and b[-1] in '234')+kopw,0,1); buik=glad(.70,.575,y+.05*F1+.18*glad(.1,.35,np.abs(x+.05)))*romp; k=mx(k,licht,buik*.85)
    been=sum(w[b] for b in w if b[:4] in('voor','acht')and b[-1] in '234'); k=mx(k,licht*A(.96,.95,.94),been*glad(.66,.38,y+.05*F1)*.62); bin=glad(.125,.085,z)*glad(.80,.60,y)*glad(.3,.62,y); k=mx(k,licht,bin*.7)
    # dwarsstrepen op de poten, vaag
    st=glad(.35,.8,np.sin(y*78+3*F1+np.where(x>0,0,1.5)))*been*glad(.12,.2,y)*glad(.56,.42,y); k=mx(k,donker*2.0,st*.16); k=mx(k,donker*1.8,been*glad(.115,.07,y)*glad(.02,.05,y)*.45)
    # ezelskruis: lijn over de rug, streep over de schoft
    rug=glad(.024,.011,z+.004*F2)*glad(.86,.92,y)*(1-kopw)*glad(.62,.55,x); sch=glad(.026,.012,np.abs(x-.245+.10*(1.0-y)+.012*F1))*glad(.70,.86,y)*(1-w['nek']*.8); k=mx(k,donker,np.maximum(rug,sch*.95)*.92)
    k=mx(k,k*.72,(w['nek']+w['nek2'])*glad(.06,.0,z)*.5)
    # kop: lichte snuit, bril rond het oog, donkere neus
    kd=glad(-.5,.2,v*9+.2); k=mx(k,k*A(.80,.76,.72),kopw*glad(.05,.20,u)*(1-glad(.27,.33,u))*glad(-.12,-.03,v)*.6); snuit=glad(.285,.35,u+.02*F1)*kopw; k=mx(k,licht*1.04,snuit*.92); e=np.sqrt(((u-.158)/1.25)**2+((v+.060))**2); bril=glad(.072,.036,e+.008*F1)*glad(.02,.04,zk)*kopw; k=mx(k,licht*1.05,bril*.9)
    k=mx(k,licht*.9,kopw*glad(-.13,-.18,v)*.6); neus=np.maximum(glad(.415,.460,u+.010*F2)*glad(-.15,-.10,v),glad(.040,.020,np.hypot(u-.440,(v+.046)*1.5)))*kopw; k=mx(k,A(.13,.112,.105),neus*.88); lid_=glad(.031,.0255,np.hypot((u-.158)*.93,(v+.060)*1.5))*glad(.05,.06,zk)*kopw; k=mx(k,A(.03,.025,.022),lid_*.93)
    k=mx(k,A(.05,.035,.03),kopw*glad(.017,.009,np.hypot(u-.440,(v+.046)*2.0))*glad(.03,.036,zk)); mnd=kopw*glad(.0045,.0015,np.abs(v+.108-.05*(u-.42)))*glad(.365,.38,u); k=mx(k,A(.05,.04,.035),mnd*.9)
    st1=w['staart1']+w['staart2']; k=mx(k,donker*1.0,st1*glad(.70,.60,y)*.9)
    k=np.where((deel==1)[...,None],A(.105,.088,.072)*(1+.25*np.sin(y*330+4*F1)*.35+.25*F2)[...,None]*(1+.5*glad(.045,.075,y))[...,None],k); k=np.where((deel==2)[...,None],A(.018,.011,.008),k); return k
INST=dict(n0=11500,kopfijn=1.9,kopr=.42,soepel=.03,oor=(11,8),lod=(.27,.075),draad=.0030,haar=.030,relief=.0011,strooi=60000); KC=kp1(.22,-.08)
def deel(P):   # hoef, oog
    r=np.zeros(P.shape[:-1]); x,y=P[...,0],P[...,1]; h=np.minimum(np.abs(x-H[0]),np.abs(x-HA[0])); vx=np.where(x>0,H[0]+.004,HA[0]+.004); r[y<.074-.34*np.clip(vx+.045-x,0,.1)-.004]=1; Q=np.concatenate([P[...,:2],np.abs(P[...,2:])],-1); r[(np.linalg.norm(Q-A(*kp1(.158,-.060,.0565)),axis=-1)<.0252*KS)&(np.abs(np.linalg.norm(Q-A(*kp1(.158,-.060,.0565)),axis=-1)-.0245*KS)<.0010)&(Q[...,2]>.060*KS)]=2; return r
def vol(P,w):   # hoe harig: kale neus en snuit, elders vol
    u=(P[...,:2]-O)@U/KS; return 1-.75*w['kop']*glad(.40,.46,u)
def oorkleur(u,d,F1,F2):
    grijs,donker,licht=A(.30,.268,.238),A(.05,.042,.037),A(.60,.545,.48); mx=lambda a,b,t:a+(b-a)*t[...,None]
    b=mx(np.broadcast_to(grijs,(len(u),3)),donker,glad(.86,.99,u+.04*F1)*.8); i=mx(np.broadcast_to(licht,(len(u),3)),donker*1.6,glad(.82,1.0,u+.05*F1)*.8); i=i*(.72+.28*glad(.0,.4,u))[...,None]; return np.where((d==6)[...,None],i,b)
def plukken(P,n,w,dk,rng):
    x,y,z=P[:,0],P[:,1],np.abs(P[:,2]); poot=sum(w[b] for b in w if b[:4] in('voor','acht')and b[-1] in '234'); N=len(P); u=(P[:,:2]-O)@U/KS; v=(P[:,:2]-O)@V/KS; kop=w['kop']>.5
    lang=np.full(N,.020); lang+=.014*glad(.66,.56,y)*(1-poot); lang+=.010*poot*glad(.10,.16,y); lang=np.where(kop,.011+.014*glad(-.14,-.19,v)*glad(.34,.25,u),lang); kans=np.full(N,.13); kans=np.where(poot>.5,.17,kans); kans=np.where(kop,.16,kans); kans+=.18*glad(.60,.54,y)*(1-poot)+.25*kop*glad(-.13,-.18,v)
    achter=np.where(poot>.5,glad(.2,-.6,n[:,0]),0); lang+=achter*.010; kans+=achter*.10; kr=glad(.105,.078,y)*glad(.045,.06,y)*(poot>.5); lang=np.where(kr>.3,.022,lang); kans+=kr*.6
    kans[(dk>0)|(kop&(u>.405))]=0; e=np.hypot(u-.158,(v+.060)); kans[kop&(e<.036)]=0; return lang*rng.uniform(.7,1.25,N),np.full(N,.0055),np.where(kop,.20,.24)*rng.uniform(.5,1.4,N),kans
def extra(rng,helling):
    L=[]; n=1050; t=np.sort(rng.random(n)); pad=np.array([[.235,1.018],[.33,1.075],[.45,1.17],[.54,1.245],[.615,1.302],[.655,1.300]]); s=np.linspace(0,1,len(pad)); c=np.stack([np.interp(t,s,pad[:,0]),np.interp(t,s,pad[:,1])],-1); z=rng.normal(0,.009,n); 
    P=np.stack([c[:,0]+.004,c[:,1]-.012,z],-1); up=np.tile(nrm(A(-.62,.79,0)),(n,1)); up[t>.88]=nrm(A(.25,.95,0)); f=nrm(up+np.stack([rng.normal(-.10,.12,n),0*t,z*22+rng.normal(0,.10,n)],-1)); hg=np.interp(t,[0,.12,.5,.85,1],[.030,.058,.078,.074,.066])*rng.uniform(.93,1.05,n)
    L.append(dict(p=P,n=nrm(np.stack([0*z,0*z,np.sign(z)+.001],-1)+up*.5),f=f,l=hg,b=.009,o=0.02,z=np.tile(A(-.585,.60,.0),(n,1)),t=rng.uniform(.55,.95,n)))      # manen, donker zoals de staart
    n=300; t=rng.random(n); h=rng.random(n)*6.28; y=.66-.14*t; P=np.stack([-.583-.010*t+.010*np.cos(h),y,.010*np.sin(h)],-1); N=np.stack([np.cos(h),0*h,np.sin(h)],-1); L.append(dict(p=P,n=N,f=nrm(np.stack([np.cos(h)*.10,-np.ones(n),np.sin(h)*.10],-1)),l=rng.uniform(.12,.22,n),b=.010,o=.05,z=np.tile(A(-.585,.60,.0),(n,1)),bot='staart2',t=rng.uniform(.6,1.05,n)))
    for s in(-1,1):   # lange lichte haren in de oorschelp
        n=150; o=OOR; m_=A(1,1,s); t=rng.random(n)*.62+.03; j=rng.uniform(-1,1,n); d=o['d']; zij=nrm(np.cross(A(1,.1,0),d)); voor=nrm(np.cross(d,zij)); kij=nrm(voor*.72+zij*np.sign(zij[2])*.69); dw=np.cross(d,kij); P=A(*o['a'])+d*o['l']*t[:,None]+dw*(j*.026)[:,None]-kij*(.004+.012*(1-j**2))[:,None]; L.append(dict(p=P*m_,n=np.tile(kij*m_,(n,1)),f=nrm(d+dw*(-j*.7)[:,None]+kij*.25)*m_,l=rng.uniform(.03,.05,n),b=.0028,o=.10,z=np.tile(A(.0,.50,.02),(n,1)),bot='oorL' if s<0 else 'oorR',t=rng.uniform(.55,.85,n)))
    return L
