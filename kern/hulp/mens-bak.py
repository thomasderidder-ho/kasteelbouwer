"""Mens van dichtbij: maakt mensdata.json en de huid- en haarbeelden uit de vrije (CC0) bestanden van MakeHuman.
   python bak.py <map met makehuman/data> <map met makehuman-data 1.1.1 (huid, haar)> <uitvoermap>
   Elke vorm (man, vrouw, oud, kind, dik, dun ...) wordt eerst op hetzelfde geraamte gelegd als mens.js (1,70 m; armen schuin), zodat ze zonder meer te mengen zijn. x = vooruit, y = omhoog, z = rechts, in meter."""
import sys, json, base64, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from mens_lees import *
from PIL import Image, ImageFilter
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
import fast_simplification as fs
HD='/home/user/mhdeb/x/usr/share/makehuman/data/'; UIT=sys.argv[1]; os.makedirs(UIT,exist_ok=True)
HEUP,SCH,ARM1,ARM2,NEK,ZH,ZS=.88,.478,.29,.255,.555,.088,.17
KN=np.array([.012,.475]);EN=np.array([-.012,.078]);SC=np.array([-.01,HEUP+NEK+.158,0]);SR=np.array([.0945,.0975,.0785])
om=lambda P: np.stack([P[...,2],P[...,1],-P[...,0]],-1)
nrm=lambda v: v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
BOT=['bekken','buik','borst','kop','armL1','armL2','armR1','armR2','handL','handR','beenL1','beenL2','voetL','beenR1','beenR2','voetR','nek','sleutelL','sleutelR','teenL','teenR']+[f'v{f}{j}{k}' for k in 'LR' for f in range(1,6) for j in range(1,4)]
NR={b:i for i,b in enumerate(BOT)}
def naar(b):
    k=b[-1] if b[-2:] in('.L','.R') else ''; n=b[:-2] if k else b
    if n in('root','pelvis','spine05'): return 'bekken'
    if n in('spine04','spine03'): return 'buik'
    if n in('spine02','spine01','breast'): return 'borst'
    if n.startswith('neck'): return 'nek'
    if n in('clavicle','shoulder01'): return 'sleutel'+k
    if n.startswith('upperarm'): return f'arm{k}1'
    if n.startswith('lowerarm'): return f'arm{k}2'
    if n=='wrist' or n.startswith('metacarpal'): return 'hand'+k
    if n.startswith('finger'): return f'v{n[6]}{n[8]}{k}'
    if n.startswith('upperleg'): return f'been{k}1'
    if n.startswith('lowerleg'): return f'been{k}2'
    if n=='foot': return 'voet'+k
    if n.startswith('toe'): return 'teen'+k
    return 'kop'
GW=np.zeros((len(V),len(BOT)))
for b,L in W.items():
    for v,w in L: GW[v,NR[naar(b)]]+=w
# hulpstukken (ogen, wimpers) hangen aan de kop
hulp=np.zeros(len(V),bool)
for i,g in enumerate(G):
    if 'helper' in g and('eye' in g): hulp[F[i]]=True
GW[hulp]=0;GW[hulp,NR['kop']]=1
hh=np.unique(F[G=='helper-hair']);yh=V[hh,1];wk=np.clip((yh-5.6)/(6.6-5.6),0,1);GW[hh]=0;GW[hh,NR['kop']]=wk;GW[hh,NR['borst']]=1-wk
s0=GW.sum(1);GW[s0>0]/=s0[s0>0][:,None]
nY=om(pers('mY'));jY={k:om(v) for k,v in joints(pers('mY')).items()}
def rot(a,b):   # kleinste draaiing van a naar b
    a,b=nrm(a),nrm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
# het doelgeraamte met schuine armen
A={}
for k,z in(('L',-1),('R',1)):
    d1=nrm(jY[f'lowerarm01.{k}']-jY[f'upperarm01.{k}']);d2=nrm(jY[f'wrist.{k}']-jY[f'lowerarm01.{k}'])
    A['S'+k]=np.array([0,HEUP+SCH,z*ZS]);A['E'+k]=A['S'+k]+d1*ARM1;A['P'+k]=A['E'+k]+d2*ARM2
def leg(P,J,kopmaat=None):   # P in dm op het MakeHuman-geraamte -> meter op het doelgeraamte
    L=P[:13380];y0=L[:,1].min();s=1.69/(L[:,1].max()-y0);R=np.zeros((len(P),len(BOT),3))
    # kop: schedel gelijk aan die van mens.js
    h=J['head'];K=L[(GW[:13380,NR['kop']]>.9)];top=K[:,1].max();bv=K[(K[:,1]>top-.95)];br=np.abs(bv[:,2]).max();vx,ax=bv[:,0].max(),bv[:,0].min();sk=(SR[2]/br+2*SR[0]/(vx-ax))/2;c=np.array([(vx+ax)/2,top,0]);kop=lambda q:(q-c)*sk+np.array([SC[0]-.002,SC[1]+SR[1],0])
    R[:,NR['kop']]=kop(P)
    hy=J['upperleg01.L'];sy=J['upperarm01.L'];hk=kop(h)
    ys=[y0,hy[1],sy[1],h[1]];yt=[0,HEUP,HEUP+SCH,hk[1]]
    yy=np.interp(P[:,1],ys,yt);xn=np.interp(P[:,1],ys[1:],[hy[0],sy[0],h[0]]);xt=np.interp(P[:,1],ys[1:],[0,0,hk[0]]);sz=np.interp(P[:,1],ys[1:],[ZH/abs(hy[2]),ZS/abs(sy[2]),sk]);sx=np.interp(P[:,1],ys[1:],[s,s,sk])
    T=np.stack([(P[:,0]-xn)*sx+xt,yy,P[:,2]*sz],1)
    for b in('bekken','buik','borst','nek','sleutelL','sleutelR'): R[:,NR[b]]=T
    s2=s*(1.0)
    def seg(a,b,A0,B0,q):
        d=nrm(b-a);D=nrm(B0-A0);M=rot(d,D);u=q-a;ax=u@d;pr=u-ax[:,None]*d;return A0+(ax*(np.linalg.norm(B0-A0)/np.linalg.norm(b-a)))[:,None]*D+(pr*s2)@M.T
    for k,z in(('L',-1),('R',1)):
        S,E,Po=J[f'upperarm01.{k}'],J[f'lowerarm01.{k}'],J[f'wrist.{k}']
        R[:,NR[f'arm{k}1']]=seg(S,E,A['S'+k],A['E'+k],P);R[:,NR[f'arm{k}2']]=seg(E,Po,A['E'+k],A['P'+k],P)
        d=nrm(Po-E);H=A['P'+k]+(P-Po)*s@rot(d,nrm(A['P'+k]-A['E'+k])).T
        for b in['hand'+k]+[f'v{f}{j}{k}' for f in range(1,6) for j in range(1,4)]: R[:,NR[b]]=H
        h0,kn,en=J[f'upperleg01.{k}'],J[f'lowerleg01.{k}'],J[f'foot.{k}'];Hd=np.array([0,HEUP,z*ZH]);Kd=np.array([KN[0],KN[1],z*ZH]);Ed=np.array([EN[0],EN[1],z*ZH])
        R[:,NR[f'been{k}1']]=seg(h0,kn,Hd,Kd,P);R[:,NR[f'been{k}2']]=seg(kn,en,Kd,Ed,P)
        t=J[f'toe2-1.{k}']-en;a=np.arctan2(t[2],t[0]);c1,s1=np.cos(a),np.sin(a);u=P-en;vy=EN[1]/(en[1]-y0);Q=np.stack([(u[:,0]*c1+u[:,2]*s1)*s,u[:,1]*vy,(-u[:,0]*s1+u[:,2]*c1)*s],1)+Ed
        R[:,NR['voet'+k]]=Q;R[:,NR['teen'+k]]=Q
    return (R*GW[:,:,None]).sum(1),dict(s=s,sk=sk)
JA={}
def persoon(n,extra=()):
    P=pers(n,extra);J={k:om(v) for k,v in joints(P).items()};return leg(om(P),J)
MY,mm=persoon('mY')
print('maat',mm)
BASIS=['fY','mO','fO','mC','fC'];DELTA={'mDik':'mY','mDun':'mY','fDik':'fY','fDun':'fY','mSpier':'mY','mAfr':'mY','mAz':'mY'}
VOL={n:persoon(n)[0] for n in BASIS+list(DELTA)}
MORF={n:VOL[n]-MY for n in BASIS};MORF.update({n:VOL[n]-(MY if b=='mY' else VOL[b]) for n,b in DELTA.items()})
for n in MORF: print(n,'max cm',round(np.abs(MORF[n][:13380]).max()*100,1))
# gezicht
lr=lambda p,n:[p+'l-'+n,p+'r-'+n]
GEZ={'neusbult':['nose/nose-hump-incr'],'neusbreed':['nose/nose-scale-horiz-incr'],'neuslang':['nose/nose-scale-vert-incr'],'neusdiep':['nose/nose-scale-depth-incr'],'neuspunt':['nose/nose-point-up'],'neusrug':['nose/nose-width2-incr'],'neusvol':['nose/nose-volume-incr'],'neushol':['nose/nose-curve-concave'],
 'mondbreed':['mouth/mouth-scale-horiz-incr'],'onderlip':['mouth/mouth-lowerlip-volume-incr'],'bovenlip':['mouth/mouth-upperlip-volume-incr'],'mondhoek':['mouth/mouth-angles-up'],'mondlaag':['mouth/mouth-trans-down'],
 'kinbreed':['chin/chin-width-incr'],'kinhoog':['chin/chin-height-incr'],'kinvoor':['chin/chin-prominent-incr'],'kaak':['chin/chin-bones-incr'],'kuil':['chin/chin-cleft-incr'],
 'jukbeen':lr('cheek/','cheek-bones-incr'),'wang':lr('cheek/','cheek-volume-incr'),'wanghol':lr('cheek/','cheek-inner-decr'),
 'ooggroot':lr('eyes/','eye-scale-incr'),'oogver':lr('eyes/','eye-trans-out'),'ooghoek':lr('eyes/','eye-corner2-up'),'ooglid':lr('eyes/','eye-eyefold-down'),'wal':lr('eyes/','eye-bag-incr'),
 'wenkbrauw':['eyebrows/eyebrows-trans-down'],'wenkhoek':['eyebrows/eyebrows-angle-up'],'slaap':['forehead/forehead-temple-decr'],'oor':lr('ears/','ear-scale-incr'),'oorwijd':lr('ears/','ear-wing-incr'),
 'ovaal':['head/head-oval'],'rond':['head/head-round'],'recht':['head/head-rectangular'],'vierkant':['head/head-square'],'driehoek':['head/head-invertedtriangular'],'hoofdvet':['head/head-fat-incr'],'hoofdmager':['head/head-fat-decr'],'rimpel':['head/head-age-incr']}
U='expression/units/caucasian/'
UITDR={'open':[U+'mouth-open'],'tuit':[U+'mouth-protusion',U+'mouth-pursing'],'wenk':[U+'eyebrows-left-up',U+'eyebrows-right-up',U+'eyebrows-left-inner-up',U+'eyebrows-right-inner-up',U+'eye-left-opened-up',U+'eye-right-opened-up'],'dicht':[U+'eye-left-closure',U+'eye-right-closure'],'lach':[U+'mouth-corner-puller'],'inspan':[U+'mouth-retraction',U+'eyebrows-left-down',U+'eyebrows-right-down',U+'eye-left-slit',U+'eye-right-slit']}
import glob
def bestaat(t): return os.path.exists(D+'targets/'+t+'.target')
GM={}
_,m0=persoon('mY')
for n,L in {**GEZ,**UITDR}.items():
    L2=[t for t in L if bestaat(t)]
    if len(L2)!=len(L): print('ontbreekt',n,L);
    if not L2: continue
    d=sum(om(tgt(t)) for t in L2)*m0['sk'];GM[n]=d*GW[:,[NR['kop']]]
# --- vaste draaiing van het geraamte met schuine armen naar armen langs het lijf (mens.js) ---
FIX={}
def kader(d,n): d=nrm(d);n=nrm(n-(n@d)*d);return np.stack([d,n,np.cross(d,n)],1)
JAy={k:v for k,v in jY.items()}
def handpunt(b,k):   # gewricht van een vinger in het doelgeraamte
    P=jY[b][None];S,E,Po=jY[f'upperarm01.{k}'],jY[f'lowerarm01.{k}'],jY[f'wrist.{k}'];d=nrm(Po-E);return (A['P'+k]+(P-Po)*mm['s']@rot(d,nrm(A['P'+k]-A['E'+k])).T)[0]
VING={}
for k,z in(('L',-1),('R',1)):
    Pp=A['P'+k];kn2,kn5=handpunt(f'finger2-1.{k}',k),handpunt(f'finger5-1.{k}',k);kn3=handpunt(f'finger3-1.{k}',k)
    palm=nrm(np.cross(kn2-Pp,kn5-Pp));  tip=handpunt(f'finger3-3.{k}>',k)
    if (tip-kn3)@palm<0: palm=-palm      # vingers buigen in rust al wat naar de palm
    hd=nrm(kn3-Pp)
    doel=np.array([.03,-1,0]);bin_=np.array([-.25,0,-z])   # palm naar het lijf, iets naar achter
    Rh=kader(doel,bin_)@kader(hd,palm).T
    d1,d2=nrm(A['E'+k]-A['S'+k]),nrm(A['P'+k]-A['E'+k]);bu=d2-(d2@d1)*d1
    R1=kader(np.array([0,-1,0]),np.array([1,0,0]))@kader(d1,bu).T
    R2=kader(np.array([.004,-1,0]),bin_)@kader(d2,palm).T
    pz=z*ZS;so=np.array([0,HEUP+SCH,pz]);el=np.array([0,HEUP+SCH-ARM1,pz]);po=np.array([.002,HEUP+SCH-ARM1-ARM2,pz])
    FIX[f'arm{k}1']=(R1,so-R1@A['S'+k]);FIX[f'arm{k}2']=(R2,el-R2@A['E'+k]);FIX['hand'+k]=(Rh,po-Rh@Pp)
    c=(kn2+kn5+Pp)/3+palm*.03
    for f in range(1,6):
        L=[handpunt(f'finger{f}-{j}.{k}',k) for j in(1,2,3)]+[handpunt(f'finger{f}-3.{k}>',k)]
        for j in range(3):
            d=nrm(L[j+1]-L[j]);n=palm if f>1 else nrm(c-L[j]);as_=nrm(np.cross(d,n));VING[f'v{f}{j+1}{k}']=dict(p=L[j].round(5).tolist(),as_=as_.round(5).tolist())
    print(k,'palm',palm.round(2),'middelvinger rust',np.round(FIX['hand'+k][0]@(tip-Pp),3))
    t=joints(pers('mY'));
# teen: draait rond de bal van de voet
TEEN=float(np.interp(0,[0],[EN[0]+(np.linalg.norm((jY['toe2-1.L']-jY['foot.L'])[[0,2]]))*mm['s']]));print('bal van de voet x',TEEN)
np.savez('/tmp/tussen.npz',MY=MY,GW=GW)
# --- huid: welke vlakken blijven ---
body=np.where(G=='body')[0];dom=GW.argmax(1);M4=MY[F].mean(1);Dm=np.array([np.bincount(dom[f],minlength=len(BOT)).argmax() for f in F]);bn=np.array(BOT)[Dm]
isin=lambda *q: np.isin(bn,q)
hoofd=isin('kop','nek');hand=np.array([b.startswith('hand') or b[0]=='v' and b[1].isdigit() for b in bn]);voet=isin('voetL','voetR','teenL','teenR');scheen=isin('beenL2','beenR2')|(isin('beenL1','beenR1')&(M4[:,1]<.80))
hals=isin('borst','sleutelL','sleutelR','nek')&(M4[:,1]>1.31)&(np.abs(M4[:,2])<.15)
def langsarm(P,k): d=nrm(A['P'+k]-A['E'+k]);return (P-A['E'+k])@d
la=np.where(M4[:,2]<0,langsarm(M4,'L'),langsarm(M4,'R'));arm=isin('armL2','armR2')|(isin('armL1','armR1')&(la>9))
# mondholte en oogkas laten we weg waar ze diep zit
diep=np.zeros(len(F),bool)
deel=np.full(len(F),-1);deel[hoofd|hals]=0;deel[hand]=1;deel[voet]=2;deel[scheen]=3;deel[arm&(la>.03)]=4;deel[G!='body']=-1
for i,g in enumerate(G):
    if g in('helper-l-eye','helper-r-eye'): deel[i]=5
    if 'eyelashes' in g: deel[i]=6
print({int(d):int((deel==d).sum()) for d in np.unique(deel)})
# --- uv naar een eigen beeld van 1024: kop, hals, handen, voeten, oren, schenen, onderarmen ---
VAK=[(.632,.175,1.0,.855,0,0,560,1024),(.355,.795,.77,.995,564,0,1020,220),(.018,.825,.372,.995,564,224,1020,443),(.005,.36,.158,.458,564,447,804,601),(.25,.018,.52,.145,564,605,1020,820),(.10,.60,.29,.87,808,447,916,600),(.485,.60,.665,.87,918,447,1022,600),(.003,.115,.125,.25,564,824,784,1020),(.64,.115,.76,.25,790,824,1010,1020),(.75,.855,.93,.995,0,0,0,0)]
def uvv(t):
    t=np.asarray(t);u,v=t[:,0],1-t[:,1];cu,cv=u.mean(),v.mean()
    for (a,b,c,d,x0,y0,x1,y1) in VAK:
        if x1 and a<=cu<=c and b<=cv<=d: return np.stack([(x0+(np.clip(u,a,c)-a)/(c-a)*(x1-x0))/1024,(y0+(np.clip(v,b,d)-b)/(d-b)*(y1-y0))/1024],1)
    return None
HUIDEN=['young_lightskinned_male_diffuse2','middleage_lightskinned_male_diffuse2','old_lightskinned_male_diffuse2','young_lightskinned_female_diffuse2','middleage_lightskinned_female_diffuse2','old_lightskinned_female_diffuse2'];gem=[]
for i,h in enumerate(HUIDEN):
    im=Image.open(HD+'skins/textures/'+h+'.png').convert('RGB');n=im.size[0];U_=Image.new('RGB',(1024,1024),(200,160,130))
    for (a,b,c,d,x0,y0,x1,y1) in VAK:
        if x1: U_.paste(im.crop((int(a*n),int(b*n),int(c*n),int(d*n))).resize((x1-x0,y1-y0),Image.LANCZOS),(x0,y0))
    p=np.asarray(im.crop((int(.70*n),int(.40*n),int(.76*n),int(.45*n))))/255.;wang=np.asarray(im.crop((int(.80*n),int(.36*n),int(.86*n),int(.42*n))))/255.
    gem.append((wang.reshape(-1,3)**2.2).mean(0).round(4).tolist());U_.save(f'{UIT}/huid{i}.jpg',quality=84);print(h,gem[-1])
# --- kleren ---
def voxel(P,Fq,lo,hi,h):
    n=np.ceil((hi-lo)/h).astype(int);T3=np.concatenate([Fq[:,[0,1,2]],Fq[:,[0,2,3]]]);q=P[T3];y=(q[...,1]-lo[1])/h;z=(q[...,2]-lo[2])/h;x=(q[...,0]-lo[0])/h
    H=[[[] for _ in range(n[2])] for _ in range(n[1])]
    for a in range(len(q)):
        y0,y1=int(np.ceil(y[a].min())),int(np.floor(y[a].max()));z0,z1=int(np.ceil(z[a].min())),int(np.floor(z[a].max()))
        if y1<0 or y0>=n[1] or z1<0 or z0>=n[2]: continue
        d=(y[a,1]-y[a,0])*(z[a,2]-z[a,0])-(y[a,2]-y[a,0])*(z[a,1]-z[a,0])
        if abs(d)<1e-12: continue
        for i in range(max(0,y0),min(n[1]-1,y1)+1):
            for j in range(max(0,z0),min(n[2]-1,z1)+1):
                u=((i-y[a,0])*(z[a,2]-z[a,0])-(y[a,2]-y[a,0])*(j-z[a,0]))/d;w=((y[a,1]-y[a,0])*(j-z[a,0])-(i-y[a,0])*(z[a,1]-z[a,0]))/d
                if u>=0 and w>=0 and u+w<=1: H[i][j].append(x[a,0]+u*(x[a,1]-x[a,0])+w*(x[a,2]-x[a,0]))
    O=np.zeros(n,bool)
    for i in range(n[1]):
        for j in range(n[2]):
            c=sorted(H[i][j])
            for k in range(0,len(c)-1,2): O[max(0,int(np.ceil(c[k]))):max(0,int(np.floor(c[k+1]))+1),i,j]=True
    return O
sdf=lambda O,h:(nd.distance_transform_edt(~O)-nd.distance_transform_edt(O))*h
def klem(v,a=0,b=1): return np.clip(v,a,b)
def glad(a,b,v): t=klem((v-a)/(b-a));return t*t*(3-2*t)
def clip(P,I,f):   # houdt het deel waar f > 0, met een nette rand
    P=list(map(np.array,P));f=list(f);uit=[];mid={}
    def m(a,b):
        k=(min(a,b),max(a,b))
        if k not in mid: t=f[a]/(f[a]-f[b]);P.append(P[a]+(P[b]-P[a])*t);f.append(0.);mid[k]=len(P)-1
        return mid[k]
    for t in I:
        s=[f[i]>0 for i in t];n=sum(s)
        if n==3: uit.append(t)
        elif n==1: i=s.index(True);a,b,c=t[i],t[(i+1)%3],t[(i+2)%3];uit.append((a,m(a,b),m(a,c)))
        elif n==2: i=s.index(False);a,b,c=t[i],t[(i+1)%3],t[(i+2)%3];q,r=m(a,b),m(a,c);uit+=[(q,b,c),(q,c,r)]
    P=np.array(P);I=np.array(uit);g=np.unique(I);r=-np.ones(len(P),int);r[g]=np.arange(len(g));return P[g],r[I]
def grootste(P,I):
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    n=len(P);e=np.concatenate([I[:,[0,1]],I[:,[1,2]]]);c,l=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)),False);b=np.bincount(l).argmax();k=l[I[:,0]]==b;I=I[k];g=np.unique(I);r=-np.ones(n,int);r[g]=np.arange(len(g));return P[g],r[I]
def normalen(P,I):
    N=np.zeros_like(P);n=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])
    for i in range(3): np.add.at(N,I[:,i],n)
    return nrm(N)
def zoom(P,I,dik=.005,diep=.015):   # een zoom: de rand slaat naar binnen om
    N=normalen(P,I);from collections import defaultdict
    e=defaultdict(int)
    for t in I:
        for a,b in((t[0],t[1]),(t[1],t[2]),(t[2],t[0])): e[(a,b)]+=1
    rn=[(a,b) for (a,b) in e if (b,a) not in e];ri=sorted({i for q in rn for i in q});m1={};P=list(P);nx={a:b for a,b in rn};Q=[]
    vz={b:a for a,b in rn}
    for i in ri:
        t=nrm(P[nx.get(i,i)]-P[vz.get(i,i)]);b=np.cross(t,N[i])      # naar buiten over de rand
        P.append(P[i]-N[i]*dik*.5+b*.003);P.append(P[i]-N[i]*dik-b*diep);m1[i]=(len(P)-2,len(P)-1)
    for a,b in rn:
        a1,a2=m1[a];b1,b2=m1[b];Q+=[(b,a,a1),(b,a1,b1),(b1,a1,a2),(b1,a2,b2)]
    return np.array(P),np.concatenate([I,np.array(Q)])
def golven(p,zaad,f):
    R=np.random.RandomState(zaad);s=0
    for i in range(6): d=R.randn(3)*f*(.6+.8*R.rand());s=s+np.sin(p@d+R.rand()*6+1.2*np.sin(p@(R.randn(3)*f*.6)+R.rand()*6))
    return s/6
def bouwtuniek():
    h=.0065;lo=np.array([-.22,.86,-.66]);hi=np.array([.42,1.47,.66]);O=voxel(MY,F[body],lo,hi,h);r=.045;d=sdf(O,h);toe=sdf(d<r,h);S=np.maximum(toe,-9)+r   # sluiten: okselholte en tussen de borsten vol
    S=d+(np.minimum(d,S)-d)*(1-.75*glad(1.33,1.40,lo[1]+np.arange(S.shape[1])*h))[None,:,None];S=nd.gaussian_filter(S,1.6)
    g=np.stack(np.meshgrid(*[lo[i]+np.arange(S.shape[i])*h for i in range(3)],indexing='ij'),-1);y=g[...,1];az=np.abs(g[...,2]);inarm=glad(.17,.26,az)
    t=np.maximum(langsarm(g,'L'),langsarm(g,'R'));
    nek=np.hypot(g[...,2],(g[...,0]+.01)*1.1);romp=.0105+.011*glad(1.24,1.06,y)-.012*glad(1.035,.99,y)-.0055*glad(1.33,1.4,y)*glad(.16,.09,nek);mouw=.0095+.004*glad(-.12,.0,t)+.004*glad(.0,.12,t)-.006*glad(.17,.235,t)
    e=romp*(1-inarm)+mouw*inarm;fijn=golven(g.reshape(-1,3)*np.array([1,.45,1]),5,34).reshape(y.shape);plooi=.0045*fijn*(.35+.65*glad(1.25,1.02,y)*(1-inarm)+.5*inarm)
    ring=.0035*np.sin(t*150+3*golven(g.reshape(-1,3),9,14).reshape(y.shape))*glad(.1,.2,t)*inarm+.003*np.sin(t*120+2*fijn)*glad(-.05,0,t)*glad(.07,.02,t)*inarm   # gerimpelde mouw boven de pols en in de elleboog
    P,I,_,_=marching_cubes(S-e-plooi-ring,0);P=P*h+lo;I=I[:,::1]
    if (np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])*(P[I[:,0]]-np.array([0,1.2,0]))).sum()<0: I=I[:,::-1]
    print('tuniek ruw',len(P),len(I));return P.astype(np.float32),I
def randglad(P,I,n=6):   # de knipranden strak trekken
    from collections import defaultdict
    e=set()
    for t in I:
        for a,b in((t[0],t[1]),(t[1],t[2]),(t[2],t[0])): e.add((a,b))
    b=defaultdict(list)
    for a,c in e:
        if (c,a) not in e: b[a].append(c);b[c].append(a)
    P=P.copy()
    for _ in range(n):
        Q=P.copy()
        for k,v in b.items(): Q[k]=.5*P[k]+.5*P[v].mean(0)
        P=Q
    return P
def knip(P,I):
    P,I=clip(P,I,P[:,1]-.945);x,y,z=P.T;pl=y-(1.422-.40*x);el=.082-np.hypot(z,x*.8);P,I=clip(P,I,-np.minimum(pl,el));P,I=clip(P,I,1.462-P[:,1])
    t=np.maximum(langsarm(P,'L'),langsarm(P,'R'));P,I=clip(P,I,np.where(np.abs(P[:,2])>.2,.232-t,1));P,I=grootste(P,I);return randglad(P,I),I
def vereenvoudig(P,I,n):
    P2,I2=fs.simplify(P.astype(np.float32),I.astype(np.int32),1-n/len(I),agg=3);return P2.astype(float),I2
P,I=bouwtuniek();
def mouwdelen(P,I):
    t=np.where(P[:,2]<0,langsarm(P,'L'),langsarm(P,'R'));t=np.where(np.abs(P[:,2])>.2,t,-1);return t
P,I=vereenvoudig(P,I,6200);P,I=knip(P,I);t=mouwdelen(P,I)
Pl,Il=clip(P,I,np.where(np.abs(P[:,2])>.2,t-.075,-1.));Pk,Ik=clip(P,I,.075-t)
KL={'romp':zoom(Pk,Ik),'mouw':zoom(Pl,Il)}
def omslag():   # opgerolde mouw: een dikke rol onder de elleboog
    UP,UI=[],[]
    for k in 'LR':
        E,Po=A['E'+k],A['P'+k];d=nrm(Po-E);t=np.where(P[:,2]<0,langsarm(P,'L'),langsarm(P,'R'));m=(np.sign(P[:,2])==(-1 if k=='L' else 1))&(np.abs(t-.06)<.03)&(np.abs(P[:,2])>.2);q=P[m];c=E+d*.055+((q-E)-((q-E)@d)[:,None]*d).mean(0);r=np.linalg.norm((q-c)-((q-c)@d)[:,None]*d,axis=1).mean()
        u=nrm(np.cross(d,[0,1,0]));v=np.cross(d,u);n,m2=20,7;b=len(UP) and sum(len(x) for x in UP);pts=[]
        for i in range(m2):
            a=i/(m2-1)*np.pi*1.5-.4
            for j in range(n): h=j/n*2*np.pi;rr=r+.004+.0065*np.sin(a)*(1+.25*np.sin(h*3+i));pts.append(c+d*(-.024*np.cos(a)+.002*np.sin(h*5))+(u*np.cos(h)+v*np.sin(h))*rr)
        UP.append(np.array(pts))
        for i in range(m2-1):
            for j in range(n): a,bb=i*n+j,i*n+(j+1)%n;UI+=[(b+a,b+bb,b+a+n),(b+bb,b+bb+n,b+a+n)]
    UP=np.concatenate(UP);UI=np.array(UI);N=normalen(UP,UI);E=np.where(UP[:,2:3]<0,A['EL'],A['ER']);d=np.where(UP[:,2:3]<0,nrm(A['PL']-A['EL']),nrm(A['PR']-A['ER']));w=(UP-E)-(((UP-E)*d).sum(1))[:,None]*d
    if (N*w).sum()<0: UI=UI[:,::-1]
    return UP,UI
KL['omslag']=omslag()
def schoen():
    h=.004;v=(G=='body')&voet|((G=='body')&isin('beenL2')&(M4[:,1]<.25));lo=np.array([-.12,-.03,-.19]);hi=np.array([.24,.2,.02]);O=voxel(MY,F[body],lo,hi,h);d=sdf(O,h);r=.034;S=np.minimum(d,sdf(d<r,h)+r);S=nd.gaussian_filter(S,1.5);g=np.stack(np.meshgrid(*[lo[i]+np.arange(S.shape[i])*h for i in range(3)],indexing='ij'),-1)
    e=.0065+.003*glad(.09,.12,g[...,1])+.0012*golven(g.reshape(-1,3),3,60).reshape(S.shape);P,I,_,_=marching_cubes(S-e,0);P=P*h+lo
    if (np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])*(P[I[:,0]]-P.mean(0))).sum()<0: I=I[:,::-1]
    P,I=clip(P,I,.122+.1*P[:,0]-P[:,1]);P,I=grootste(P,I);P[:,1]=np.maximum(P[:,1],-.006);P,I=vereenvoudig(P,I,900);P,I=zoom(P,I,.004,.012);Q=P*np.array([1,1,-1]);print('schoen',len(P));return np.concatenate([P,Q]),np.concatenate([I,I[:,::-1]+len(P)])
KL['schoen']=schoen()
def taille(m):
    y=.982;q=KL['romp'][0];q=q[(np.abs(q[:,1]-y)<.018)&(np.abs(q[:,2])<.25)];hq=np.arctan2(q[:,2],q[:,0]);rq=np.hypot(q[:,0],q[:,2]);rr=np.array([rq[np.abs(np.angle(np.exp(1j*(hq-j/m*2*np.pi))))<.2].max() for j in range(m)]);return nd.gaussian_filter1d(rr,2,mode='wrap')
def rok():
    m,r=96,17;P=[];I=[];TA=taille(m)
    for i in range(r):
        q=(i/(r-1))**1.15
        for j in range(m):
            h=j/m*2*np.pi;pl=glad(.06,.8,q)*(.66*np.sin(h*8+1.5*np.sin(h*2+.5))+.34*np.sin(h*13+2*np.sin(h*3)));R=.117+.045*glad(0,.2,q)+.075*q;c,s=np.cos(h),np.sin(h);f=1+(.055+.075*q)*pl;a=glad(.02,.16,q);tj=TA[j]+.0035;P.append([c*(tj*(1-a)+(R*f*.98-.006/ (abs(c)+.5)*np.sign(c)*0)*a)-.006*a,.992-q*1.004,s*(tj*(1-a)+(R+.024+.008*q)*f*a)])
            if i+1<r: a,b=i*m+j,i*m+(j+1)%m;I+=[(a,b,a+m),(b,b+m,a+m)]
    return np.array(P),np.array(I)
KL['rok']=rok()
# gordel: volgt de tuniek op de taille
def gordel():
    m=48;y=.982;q=KL['romp'][0];q=q[(np.abs(q[:,1]-y)<.018)&(np.abs(q[:,2])<.25)];hq=np.arctan2(q[:,2],q[:,0]);rq=np.hypot(q[:,0],q[:,2]);P=[];I=[];pr=[(-.019,.001),(-.017,.0055),(.0,.0068),(.017,.0055),(.019,.001)]
    rr=np.array([rq[np.abs(np.angle(np.exp(1j*(hq-j/m*2*np.pi))))<.2].max() for j in range(m)]);rr=nd.gaussian_filter1d(rr,2,mode='wrap')
    for dy,dr in pr:
        for j in range(m): h=j/m*2*np.pi;P.append([np.cos(h)*(rr[j]+dr),y+dy+.004*np.sin(h*2+.4),np.sin(h)*(rr[j]+dr)])
    for i in range(len(pr)-1):
        for j in range(m): a,b=i*m+j,i*m+(j+1)%m;I+=[(a,a+m,b),(b,a+m,b+m)]
    return np.array(P),np.array(I)
KL['gordel']=gordel()
def omtrek(y,h,b=.16,armen=True):   # hoe ver steekt de tuniek uit op hoogte y in richting h
    q=TUN if armen else TUN[np.abs(TUN[:,2])<.22];q=q[np.abs(q[:,1]-y)<.022];a=np.arctan2(q[:,2],q[:,0]+.01);m=np.abs(np.angle(np.exp(1j*(a-h))))<b;return np.hypot(q[m,0]+.01,q[m,2]).max() if m.any() else .1
def neer(P):   # tuniek met de armen langs het lijf
    Q=np.zeros_like(P);d,j=cKDTree(MY[np.unique(F[body])]).query(P);w=GW[np.unique(F[body])[j]]
    for b in range(len(BOT)):
        R,t=FIX.get(BOT[b],(np.eye(3),np.zeros(3)))
        if BOT[b][0]=='v': R,t=FIX['hand'+BOT[b][-1]]
        Q+=w[:,b:b+1]*(P@R.T+t)
    return Q
TUN=np.concatenate([neer(KL['romp'][0]),neer(KL['mouw'][0]),KL['rok'][0]*np.array([1,.75,1])+np.array([0,.247,0])])
def mantel():
    m,r=54,24;P=[];I=[];hs=np.pi+np.linspace(-1.72,1.72,m);top=1.445;ys=np.concatenate([np.linspace(top,1.30,8),np.linspace(1.27,.56,r-8)]);R=np.zeros((r,m))
    for i,y in enumerate(ys):
        for j,h in enumerate(hs): R[i,j]=max(omtrek(y,h)+.012,.072+.0*i,(R[i-1,j]+(.0022 if y<1.3 else 0)) if i else 0)
    R=nd.gaussian_filter(R,(.8,2.2),mode='nearest')
    for i,y in enumerate(ys):
        q=glad(1.3,.56,y)
        for j,h in enumerate(hs):
            u=(j/(m-1))*2-1;pl=(np.sin(u*17+1.2*np.sin(u*5))*.65+.35*np.sin(u*29+1))*(.004+.026*q);rr=R[i,j]+pl+.05*q;P.append([np.cos(h)*rr-.01-.03*q,y-.012*np.cos(u*3)*q+(.012*(1-abs(u)) if i==0 else 0),np.sin(h)*rr])
            if i+1<r and j+1<m: a=i*m+j;I+=[(a,a+1,a+m),(a+1,a+m+1,a+m)]
    return np.array(P),np.array(I)
KL['mantel']=mantel()
def band():   # draagriem: van de rechterschouder naar de linkerheup, glad over de tuniek
    n=60;C=np.array([-.005,1.16,-.0]);u=nrm(np.array([0,.265,.105]));L=[]
    for i in range(n):
        a=i/n*2*np.pi;c,s_=np.cos(a),np.sin(a);p=np.array([-.005+0*s_,1.175+.262*c,.115*c]);h=np.arctan2(p[2]+0,(s_)*.13);y=p[1]
        z=p[2];q=TUN[(np.abs(TUN[:,1]-y)<.022)&(np.abs(TUN[:,2]-z)<.028)&(np.abs(TUN[:,2])<.2)];x=(q[:,0].max() if s_>0 else q[:,0].min()) if len(q) else 0;L.append([x*abs(s_)**.35+.004*np.sign(s_),y+.012*(abs(c)>.93)*c,z])
    L=np.array(L);
    for _ in range(3): L=.5*L+.25*(np.roll(L,1,0)+np.roll(L,-1,0))
    P=[];I=[];t=nrm(np.roll(L,-1,0)-np.roll(L,1,0));o=nrm(L-np.array([-.005,1.175,0]));b=nrm(np.cross(t,o));o=np.cross(b,t)
    for k,(w,d) in enumerate([(-.017,.001),(-.015,.0055),(.015,.0055),(.017,.001)]): P.append(L+b*w+o*d)
    for k in range(3):
        for i in range(n): a,bb=k*n+i,k*n+(i+1)%n;I+=[(a,bb,a+n),(bb,bb+n,a+n)]
    return np.concatenate(P),np.array(I)
KL['band']=band()
# kleren volgen het lijf: gewichten en vormen van de dichtste huidpunten, daarna glad gestreken
lijfpt=np.unique(F[body]);alt=~np.isin(dom[lijfpt],[NR['kop']]);lijfpt=lijfpt[alt]
def strijk(X,I,n):
    m=len(X);s=np.zeros_like(X);e=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]])
    for _ in range(n):
        s=np.zeros_like(X);c=np.zeros(m);np.add.at(s,e[:,0],X[e[:,1]]);np.add.at(c,e[:,0],1);X=.5*X+.5*s/np.maximum(c,1)[:,None]
    return X
PA=[];WA=[];IA={};MA={n:[] for n in MORF};LB=[];off=0
SK=list(deel)
keep=np.unique(F[deel>=0].ravel())
# haar en wenkbrauwen verwijzen naar punten van de huid: die moeten mee
def leesclo(f):
    s={};v=[];aan=False
    for l in open(f):
        p=l.split()
        if not p: continue
        if p[0] in('x_scale','y_scale','z_scale'): s[p[0][0]]=(int(p[1]),int(p[2]),float(p[3]))
        elif p[0]=='verts': aan=True
        elif aan and len(p)==9: v.append([float(x) for x in p])
        elif aan and len(p)==1 and p[0].isdigit(): v.append([float(p[0])]*1+[float(p[0]),float(p[0]),1,0,0,0,0,0])
        elif aan and p[0] in('weights','delete_verts','shapekey'): aan=False
    return s,np.array(v)
HAREN=['short02','short04','short01','short03','ponytail01','long01'];BROWS=['eyebrow001','eyebrow004','eyebrow009','eyebrow010']
clo={}
for h in HAREN: clo[h]=(HD+f'hair/{h}/{h}',)
for h in BROWS: clo[h]=(HD+f'eyebrows/{h}/{h}',)
rauw=pers('mY')
for h,(p,) in list(clo.items()):
    s,v=leesclo(p+'.mhclo');z=np.load(p+'.npz',allow_pickle=False);sc=np.array([abs(rauw[s[a][0],i]-rauw[s[a][1],i])/s[a][2] if a in s else 1 for i,a in enumerate('xyz')]);assert len(v)==len(z['coord']),(h,len(v),len(z['coord']));ix=v[:,:3].astype(int);of=om(v[:,6:9]*sc)*mm['sk'];clo[h]=dict(ix=ix,w=v[:,3:6],of=of,uv=z['texco'],f=z['fvert'],fu=z['fuvs']);keep=np.union1d(keep,ix.ravel())
print('huidpunten',len(keep))
# huid: hoekpunten splitsen op uv
vm={};pi=[];uv=[];FI={}
for i in np.where(deel>=0)[0]:
    if deel[i]<5:
        u=uvv(T[FT[i]])
        if u is None: continue
    else: u=np.stack([T[FT[i]][:,0],1-T[FT[i]][:,1]],1)
    q=[]
    for j in range(4):
        k=(F[i][j],*np.round(u[j],4))
        if k not in vm: vm[k]=len(pi);pi.append(F[i][j]);uv.append(u[j])
        q.append(vm[k])
    FI.setdefault(int(deel[i]),[]).extend([(q[0],q[1],q[2]),(q[0],q[2],q[3])] if len(set(F[i]))==4 else [(q[0],q[1],q[2])])
gehad=set(pi)
for k in keep:
    if k not in gehad: pi.append(k);uv.append((0,0))
pi=np.array(pi);eerste={}
for a,b in enumerate(pi): eerste.setdefault(int(b),a)
nh=len(pi);print('na splitsen op uv',nh)
PA.append(MY[pi]);WA.append(GW[pi]);UV=[np.array(uv)]
for n in MORF: MA[n].append(MORF[n][pi])
GR={'kop':FI[0],'hand':FI[1],'voet':FI[2],'been':FI[3],'arm':FI[4],'oog':FI[5],'wimper':FI[6]}
D_=[np.zeros(nh)];off=nh;KD=cKDTree(MY[lijfpt])
for n,(P,I) in KL.items():
    d,j=KD.query(P,6);w=1/(d+.004)**2;w/=w.sum(1,keepdims=True);j=lijfpt[j];ww=(GW[j]*w[:,:,None]).sum(1)
    for f in range(1,6):
        for jj in range(1,4):
            for k in 'LR': ww[:,NR['hand'+k]]+=ww[:,NR[f'v{f}{jj}{k}']];ww[:,NR[f'v{f}{jj}{k}']]=0
    glads=3 if n=='schoen' else 8;ww=strijk(ww,I,glads)
    if n=='rok':
        q=.988-P[:,1];wd=.9*glad(.03,.42,q);zl=glad(1,-1,P[:,2]/(.085+.11*q));ww[:]=0;bu=.7*glad(.1,.0,q);ww[:,NR['bekken']]=1-wd-bu*(1-wd);ww[:,NR['buik']]=bu*(1-wd);ww[:,NR['beenL1']]=wd*zl;ww[:,NR['beenR1']]=wd*(1-zl)
    if n in('mantel','band'):
        ww[:]=0;q=glad(1.25,.62,P[:,1]) if n=='mantel' else glad(1.2,.95,P[:,1]);z_=glad(.12,-.12,P[:,2]);bn_=.45*q if n=='mantel' else 0*q;ww[:,NR['borst']]=1-q;ww[:,NR['bekken']]=q-bn_;ww[:,NR['beenL1']]=bn_*z_;ww[:,NR['beenR1']]=bn_*(1-z_)
    WA.append(ww);PA.append(P);UV.append(np.zeros((len(P),2)));GR[n]=(I+off).tolist() if n not in('band',) else (I+off).tolist()
    for m in MORF:
        x=strijk((MORF[m][j]*w[:,:,None]).sum(1),I,14 if n!='schoen' else 4)
        if n=='rok':   # onder de heup: enkel de breedte van de heupen volgen
            a=glad(.0,.28,.988-P[:,1]);hp=lijfpt[(np.abs(MY[lijfpt,1]-.87)<.03)];x[:,1]=0;x*=(1-a)[:,None];
            kx=np.abs((MY+MORF[m])[hp][:,[0,2]]).max(0)/np.abs(MY[hp][:,[0,2]]).max(0);x[:,0]+=a*P[:,0]*max(0,kx[0]-1)*.9;x[:,2]+=a*P[:,2]*max(0,kx[1]-1)*.9
        if n=='gordel' : x=np.stack([(x[:,0]),x[:,1]*0,x[:,2]],1)
        MA[m].append(x)
    off+=len(P)
PA=np.concatenate(PA);WA=np.concatenate(WA);UV=np.concatenate(UV);print('punten samen',len(PA),{k:len(v) for k,v in GR.items()})
o=np.argsort(-WA,1)[:,:4];w4=np.take_along_axis(WA,o,1);w4/=w4.sum(1,keepdims=True);b64=lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def q16(X): m=float(np.abs(X).max()) or 1.;return dict(m=round(m,6),d=b64(np.round(X/m*32767).astype('<i2')))
def q8(X):
    m=float(np.abs(X).max()) or 1.;k=np.where(np.abs(X).max(1)>m/250)[0];return dict(m=round(m,6),i=b64(k.astype('<u2')),d=b64(np.round(X[k]/m*127).astype('i1')))
# lichtere versie van dezelfde mens: zelfde punten, minder driehoeken
def licht(I,n,P=None):
    I=np.array(I);P=PA if P is None else P;u,inv=np.unique(np.round(P,6),axis=0,return_inverse=True);inv=inv.ravel();g=np.unique(inv[I]);r=-np.ones(len(u),int);r[g]=np.arange(len(g));J=r[inv[I]];J=J[(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2])]
    p2,i2=fs.simplify(u[g].astype(np.float32),J.astype(np.int32),max(0,1-n/len(J)),agg=4);d,k=cKDTree(PA[np.unique(I)]).query(p2);k=np.unique(I)[k];Q=k[i2];Q=Q[(Q[:,0]!=Q[:,1])&(Q[:,1]!=Q[:,2])&(Q[:,0]!=Q[:,2])];return Q
LN={'kop':1100,'hand':700,'voet':300,'been':420,'arm':200,'romp':900,'mouw':260,'omslag':120,'schoen':260,'rok':500,'gordel':96,'mantel':600,'band':200}
L1={k:licht(GR[k],n) if k not in('rok','gordel','band') else np.array(GR[k]) for k,n in LN.items()}
uit=dict(bot=BOT,n=int(len(PA)),huid=int(nh),P=q16(PA),uv=b64(np.round(np.clip(UV,0,1)*65535).astype('<u2')),B=b64(o.astype('u1')),W=b64(np.round(w4*255).astype('u1')),deel={k:b64(np.array(v).astype('<u2')) for k,v in GR.items()},licht={k:b64(v.astype('<u2')) for k,v in L1.items()},vorm={k:q16(np.concatenate(v)) for k,v in MA.items()},gezicht={k:q8(v[pi]) for k,v in GM.items()},fix={k:dict(r=np.round(R,6).ravel().tolist(),t=np.round(t,6).tolist()) for k,(R,t) in FIX.items()},ving=VING,teen=round(TEEN,4),oog={k:[eerste[int(i)] for i in np.unique(F[G==f'helper-{k.lower()}-eye'])] for k in 'LR'},gem=gem)
uit['haar']={}
for h,c in clo.items():
    m={};a=[];u=[];I=[]
    for f,fu in zip(c['f'],c['fu']):
        q=[]
        for x,y in zip(f,fu):
            k=(int(x),int(y))
            if k not in m: m[k]=len(a);a.append(x);u.append(c['uv'][y])
            q.append(m[k])
        I+=[(q[0],q[1],q[2])]+([(q[0],q[2],q[3])] if q[3]!=q[0] and q[3]!=q[2] else [])
    a=np.array(a);u=np.array(u);uit['haar'][h]=dict(ix=b64(np.array([[eerste[int(i)] for i in r] for r in c['ix'][a]]).astype('<u2')),w=q16(c['w'][a]),of=q16(c['of'][a]),uv=b64(np.round(np.clip(np.stack([u[:,0],1-u[:,1]],1),0,1)*65535).astype('<u2')),f=b64(np.array(I).astype('<u2')));print(h,len(a),len(I))
for h in HAREN+BROWS+['eyelashes01']:
    p={'e':HD+f'eyebrows/{h}/{h}.png'}['e'] if h in BROWS else HD+f'eyelashes/{h}/{h}.png' if h.startswith('eyel') else HD+f'hair/{h}/{h}_diffuse.png';im=Image.open(p).convert('RGBA');n=256 if h in BROWS or h.startswith('eyel') else 768;a=np.asarray(im.resize((n,n),Image.LANCZOS)).astype(float);l=a[...,:3]@[.3,.59,.11];al=a[...,3]/255;gm=(l*al).sum()/al.sum() if al.sum() else 1
    l=np.clip(l/gm*120,0,255) if n>256 else l*0+90
    # kleur ook buiten de haren, anders komen er lichte randen
    b=nd.gaussian_filter(l*al,4)/np.maximum(nd.gaussian_filter(al,4),1e-3);l=np.where(al>.05,l,b);Image.fromarray(np.dstack([l,l,l,a[...,3]]).clip(0,255).astype('u1'),'RGBA').save(f'{UIT}/{"wimper" if h.startswith("eyel") else h}.webp',quality=80,exact=True)
json.dump(uit,open(UIT+'/mens.json','w'),separators=(',',':'));print('klaar',os.path.getsize(UIT+'/mens.json')/1e6,'MB')
