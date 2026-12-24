from vorm import *
"""Hond van het kamp: het Corsicaanse hondentype (Cursinu: 46-58 cm schofthoogte, getijgerd of reekleurig, korte tot halflange vacht, wat wit aan borst en poten; Wikipedia, Corsican Dog).
Geraamte gelijk aan BOUWPLAN.hond in viervoeter.js; de beweging blijft."""
S,E,C,F,H=[(.18,.355),(.12,.27),(.135,.125),(.128,.038),(.165,0)]; ZV=.062
P_,K,T,FA,HA=[(-.2,.39),(-.115,.265),(-.255,.15),(-.232,.038),(-.195,0)]; ZA=.062
O=A(.283,.578); U=nrm(A(.965,-.262)); V=A(.262,.965)          # kop: U van achterhoofd naar neus, V omhoog
kp=lambda u,v,z=0:(O[0]+U[0]*u+V[0]*v,O[1]+U[1]*u+V[1]*v,z); KU=(U[0],U[1],0); KV=(V[0],V[1],0)
OG=(.0905,.0045,.0272); OR=.0108
_d=nrm(A(.20,-.92,.17)); OOR=dict(a=kp(.022,.019,.0340),d=_d,l=.084,b=.0275,kij=nrm(A(-.10,-.32,-1.)),hoek=[1.05,.72,.50,.34],breed=[.62,.84,1.0,.93,.66,.38,.06],boog=.010)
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
    d=smin(d,ei(P,(-.185,.397,0),(.080,.062,.058),(1,-.10,0)),.04); d=smin(d,ei(P,(.10,.448,0),(.10,.022,.022),(1,.05,0)),.045); d=smin(d,ei(P,(.205,.345,0),(.046,.062,.044)),.045); d=smin(d,ei(P,(.15,.290,0),(.08,.026,.028)),.06)
    d=smin(d,ei(P,(-.165,.428,.022),(.07,.016,.022)),.05)
    # hals
    h=lid(P,(.165,.405,0),(.292,.553,0),(.068,.047),(.041,.0365)); h=smin(h,lid(P,(.12,.440,0),(.278,.582,0),(.026,.024),(.024,.026)),.03); d=smin(d,h,.038); d=smin(d,lid(P,(.205,.365,.024),(.305,.535,.026),(.024,.018),(.018,.014)),.03)
    # schouder en opperarm, dij en bil
    d=smin(d,lid(P,(.115,.445,.038),(.194,.342,.060),(.040,.024),(.036,.026)),.016); d=smin(d,lid(P,(.186,.340,.063),(.116,.276,.064),(.035,.026),(.029,.022)),.015)
    d=smin(d,lid(P,(-.195,.385,.036),(-.142,.285,.060),(.079,.040),(.047,.031)),.020); d=smin(d,lid(P,(-.245,.375,.030),(-.205,.245,.056),(.034,.030),(.021,.018)),.018); d=smin(d,ei(P,(-.120,.270,.062),(.024,.026,.021)),.02)
    # hoofd
    k=ei(P,kp(.050,-.006),(.063,.044,.0455),KU); k=smin(k,ei(P,kp(.012,.012),(.026,.022,.016),KU),.022); k=smin(k,ei(P,kp(.062,-.030,.022),(.042,.028,.0215),KU),.022)       # schedel, achterhoofd, wang
    k=smin(k,ei(P,kp(.080,.0200,.0170),(.021,.0120,.0155),KU),.014); k=smin(k,lid(P,kp(.082,-.022),kp(.170,-.0215),(.0285,.0285),(.0230,.0205)),.024)      # wenkbrauw, snuit
    k=smin(k,lid(P,kp(.104,-.0050),kp(.180,-.0070),(.0110,.0120),(.0095,.0105)),.014); k=smin(k,lid(P,kp(.070,-.051),kp(.164,-.0440),(.0150,.0215),(.0100,.0130)),.014); k=smin(k,ei(P,kp(.146,-.0330,.0125),(.034,.0135,.0110),KU),.012)       # neusrug, onderkaak, lippen
    oc=kp(*OG); k=smin(k,np.linalg.norm(P-A(*oc),axis=-1)-.0117,.012); q=(P-A(*oc))@np.stack([nrm(KU+A(0,0,-.45)),KV,nrm(A(.45*U[0],.45*U[1],1))]).T; am=(np.abs(q[...,1]-.12*q[...,0])/.0066+(q[...,0]/.0108)**2-1)*.0048; k=smax(k,-np.maximum(am,.001-q[...,2]),.0025)
    k=smin(k,ei(P,kp(.1850,-.0085),(.0100,.0098,.0116),KU),.0045); k=smax(k,-ei(P,kp(.1935,-.0085,.0068),(.0060,.0030,.0032),(U[0],U[1],.5)),.002)      # neus en neusgat
    pu=(P[...,:2]-O)@U; pv=(P[...,:2]-O)@V; ml=np.abs(pv+.0405-.05*(pu-.15)+.004*np.sin((pu-.10)*32))-.0003-.0006*glad(.12,.17,pu); k=smax(k,-np.maximum(ml,.108-pu),.0028); mid=np.maximum(P[...,2]-.0006,np.maximum(.176-pu,np.abs(pv+.026)-.011)); k=smax(k,-mid,.002)      # mond en gleuf onder de neus
    d=smin(d,k,.026)
    # voorpoot
    z=ZV; p=lid(P,(E[0],E[1]+.012,z),(.135,.13,z),(.0290,.0235),(.0165,.0155)); p=smin(p,ei(P,(.104,.276,z),(.0180,.0165,.0130)),.007); p=smin(p,ei(P,(.137,.122,z),(.0168,.0190,.0162)),.012); p=smin(p,lid(P,(.135,.115,z),(.142,.036,z),(.0142,.0152),(.0158,.0180)),.012); p=smin(p,ei(P,(.119,.112,z),(.0075,.0095,.0085)),.007); p=smin(p,poot(P,H[0]-.002,z),.012); d=smin(d,p,.022)
    # achterpoot
    z=ZA; q=lid(P,(-.122,.268,z),(-.243,.165,z),(.039,.0265),(.0155,.0138)); q=smin(q,lid(P,(-.185,.262,z-.003),(-.266,.172,z),(.0150,.0125),(.0065,.0060)),.014); q=smin(q,ei(P,(-.253,.152,z),(.0170,.0200,.0142)),.012); q=smin(q,ei(P,(-.270,.166,z),(.0085,.0110,.0082)),.009); q=smin(q,lid(P,(-.254,.145,z),(-.222,.040,z),(.0150,.0132),(.0150,.0172)),.014); q=smin(q,poot(P,HA[0]+.004,z),.012); d=smin(d,q,.024)
    # staart: sabelvormig, hoog gedragen
    st=[(-.235,.425),(-.285,.448),(-.335,.492),(-.370,.550),(-.384,.610),(-.372,.660)]; rs=[.026,.0205,.0175,.0155,.0125,.0065]
    for a,b,ra,rb in zip(st,st[1:],rs,rs[1:]): d=smin(d,lid(P,(*a,0),(*b,0),(ra,ra*.92),(rb,rb*.92)),.012)
    op=glad(.20,.30,P[...,1])*(1-glad(.27,.31,P[...,0])); d=d+op*(.0009*R(P,20.)+.0005*R(P+3.1,55.)); return smin(d,np.linalg.norm(P-A(*oc),axis=-1)-OR,.0008)
def botten():
    L=[('romp',(.15,.365,0),(-.05,.375,0),.095,.085),('borst',(.19,.375,0),(.07,.39,0),.080,.085),('bekken',(-.05,.385,0),(-.19,.40,0),.080,.068),('bekken',(-.19,.40,0),(-.225,.38,0),.068,.05),('borst',(.15,.44,0),(.06,.45,0),.03,.03),('borst',(.21,.36,0),(.18,.30,0),.052,.045),
       ('nek',(.18,.42,0),(.255,.505,0),.074,.058),('nek2',(.255,.505,0),(.295,.552,0),.058,.050),('kop',kp(.040,-.010),kp(.17,-.02),.046,.022),('kop',kp(.010,.008),kp(.06,-.035),.028,.034),('staart1',(-.255,.432,0),(-.335,.492,0),.024,.018),('staart2',(-.335,.492,0),(-.384,.60,0),.018,.014),('staart2',(-.384,.60,0),(-.372,.66,0),.014,.007)]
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
def kleur(P,w,deel,F1,F2):
    x,y=P[...,0],P[...,1]; u,v,z=_lok(P); mx=lambda a,b,t:a+(b-a)*t[...,None]; kop=w['kop']; been=_poot(w); hals=w['nek']+w['nek2']; st=w['staart1']+w['staart2']
    ree,licht,donker,wit=A(.355,.195,.092),A(.56,.40,.245),A(.058,.044,.035),A(.72,.66,.57)
    k=np.broadcast_to(ree,P.shape).copy()*(1+.14*F1+.08*F2)[...,None]; k=mx(k,k*A(.70,.64,.60),glad(.40,.455,y+.012*F1)*(1-been)*(1-kop)*.75)       # donkerder zadel
    onder=glad(.33,.27,y+.012*F1)*(1-been)*(1-kop); k=mx(k,licht,onder*.7); k=mx(k,licht,been*glad(.27,.12,y+.02*F1)*.55); k=mx(k,licht,glad(.052,.036,z)*been*.45)
    # tijgering: dwarse, gebroken strepen die de ribben volgen
    fase=x*160+14*(y-.36)*(1-6*np.abs(x-.02))+7.0*F1+np.where(been>.5,y*120,0)+np.where(hals+kop>.5,y*70,0); s=np.sin(fase)*.5+.5; s=glad(.62,.96,s+.22*F2+.16*F1)*glad(-.15,.6,F1+.55*np.sin(x*31+y*47)+.2); k=mx(k,donker,s*(1-kop)*(1-.65*been)*(1-.6*onder)*.56)
    # borstvlek en sokken
    bv=glad(.205,.225,x+.010*F1)*glad(.030,.018,z+.006*F1)*glad(.26,.28,y)*glad(.455,.42,y)*(1-kop); k=mx(k,wit,bv*.92); sok=been*glad(.056,.040,y+.010*F1); k=mx(k,wit,sok*.88)
    # kop: donker masker, lichte wangen en wenkbrauwvlek
    k=mx(k,licht,kop*glad(-.010,-.034,v+.004*F1)*.6); mas=kop*glad(.118,.160,u+.010*F1); k=mx(k,donker*1.5,mas*.86); br=np.sqrt(((u-.098)/1.2)**2+((z-.0165)/1.0)**2); k=mx(k,licht,kop*glad(.0095,.004,br)*glad(.008,.014,v)*.14); k=mx(k,k*.62,kop*glad(.02,.0,z)*glad(.0,.03,v)*glad(.12,.06,u)*.7)
    e=np.hypot((u-OG[0]),(v-OG[1])*1.35); k=mx(k,A(.018,.014,.012),kop*glad(.0150,.0118,e)*glad(.018,.026,z)*.94); ml=np.abs(v+.0405-.05*(u-.15)+.004*np.sin((u-.10)*32)); k=mx(k,A(.02,.014,.012),kop*glad(.0032,.0012,ml)*glad(.104,.112,u)*.9)
    k=mx(k,donker*1.6,w['staart2']*glad(.56,.65,y)*.75); k=np.where((deel==1)[...,None],A(.022,.019,.018)*(1+.4*F2)[...,None],k); k=np.where((deel==2)[...,None],np.where((np.hypot(u-OG[0]-.0022,v-OG[1])<.0052)[...,None],A(.006,.005,.005),A(.16,.075,.024)),k); return k
def deel(P):   # 1 = neusleer en nagels, 2 = oog
    r=np.zeros(P.shape[:-1]); u,v,z=_lok(P); r[(u>.1795)&(v>-.0215)&(v<.006)]=1; Q=np.concatenate([P[...,:2],np.abs(P[...,2:])],-1)
    for hx in(H[0]-.002,HA[0]+.004): r[(P[...,1]<.0135)&(P[...,0]>hx+np.where(np.abs(Q[...,2]-ZV)<.0125,.0235,.0135))&(P[...,0]<hx+.04)]=1
    r[(np.abs(np.linalg.norm(Q-A(*kp(*OG)),axis=-1)-OR)<.0006)&(Q[...,2]>OG[2]+.001)]=2; return r
def vol(P,w): u,v,z=_lok(P); return 1-.6*w['kop']*glad(.13,.17,u)
def oorkleur(u,d,F1,F2):
    b=np.broadcast_to(A(.20,.112,.058),(len(u),3))*(1+.15*F1)[:,None]; b=b*(1-.55*glad(.3,.95,u+.06*F1))[:,None]; i=np.broadcast_to(A(.36,.22,.17),(len(u),3))*.7; return np.where((d==6)[...,None],i,b)
def plukken(P,n,w,dk,rng):
    N=len(P); u,v,z=_lok(P); y=P[:,1]; been=_poot(w); kop=w['kop']>.5; hals=w['nek']+w['nek2']; st=w['staart1']+w['staart2']
    lang=np.full(N,.0145); lang+=.004*hals+.004*w['borst']-.004*w['nek2']; lang+=.016*st*glad(.0,-.7,n[:,1]-.6*n[:,0]); lang+=.007*glad(.0,.6,-n[:,0])*(y>.24)*(been<.5)*(P[:,0]<-.15); lang=np.where(been>.5,.0075+.006*glad(.2,.8,-n[:,0]),lang); lang=np.where(kop,.0075+.005*glad(.06,.0,u),lang)
    kans=np.full(N,.155); kans+=.10*hals+.22*st; kans=np.where(been>.5,.11,kans); kans=np.where(kop,.20,kans); kans[(dk>0)|(kop&(u>.150))]=0; kans[kop&(np.hypot(u-OG[0],v-OG[1])<.019)]=0; kans[y<.018]=0
    return lang*rng.uniform(.7,1.25,N),np.full(N,.0036),np.where(kop,.14,.20)*rng.uniform(.5,1.4,N),kans
def extra(rng,helling):
    n=260; t=rng.random(n); st=np.array([[-.300,.440],[-.348,.488],[-.384,.548],[-.398,.608],[-.384,.655]]); s=np.linspace(0,1,5); c=np.stack([np.interp(t,s,st[:,0]),np.interp(t,s,st[:,1])],-1); z=rng.normal(0,.006,n); P=np.stack([c[:,0]+.006,c[:,1]+.004,z],-1); f=nrm(np.stack([-.75+.5*t,.10+1.1*t-.5*(1-t),z*20],-1))
    return [dict(p=P,n=nrm(np.stack([-.5+0*z,0*z,np.sign(z)+.001],-1)),f=f,l=rng.uniform(.018,.032,n)*np.interp(t,[0,.5,1],[.8,1.05,.75]),b=.0045,o=.05,z=np.tile(A(-.375,.585,.0),(n,1)),t=rng.uniform(.75,1.15,n))]
INST=dict(n0=12500,kopfijn=1.9,kopr=.17,soepel=.013,oor=(11,8),lod=(.24,.065),draad=.0020,haar=.016,relief=.0007,strooi=62000); KC=kp(.10,-.01)
