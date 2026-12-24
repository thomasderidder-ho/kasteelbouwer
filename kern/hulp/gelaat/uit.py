"""gelaat.json voor het spel: het gemeten hoofd (ICT-FaceKit, MIT), de ontworpen gezichten en hun uitdrukkingen, in de maat en assen van mens.json. python uit.py <map>"""
import os, numpy as np, json, base64, sys, shutil
from scipy.spatial import cKDTree
import fast_simplification as fs
from ontwerp import *; from huid import atlas
p=np.load('pas.npz');M=np.load('mh.npz');U_=sys.argv[1];F,T,Mn,uv0=Z['F'],Z['T'],Z['M'],Z['uv'];k,t=float(p['k']),p['t']
wij=lambda P:(P[:,[2,1,0]]*[1,1,-1]*k+t)/100
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def i16(a): m=float(np.abs(a).max());return dict(m=m,d=b64(np.round(a/m*32767).astype('<i2')))
inr=lambda *R:np.any([(F>=a).all(1)&(F<=b).all(1) for a,b in R],axis=0)
SEL={'huid':(np.isin(Mn,['M_Face','M_BackHead'])&inr((0,11247)),0),'mond':(inr((11248,13293)),8),'tand':(inr((17607,18678),(19814,20883)),7),'tong':(inr((14062,17038)),6),'oog':(inr((21451,22220),(23021,23790)),5),'wimper':(inr((25351,26718)),9)}
W0=[];Uv=[];S=[];idx={};nr={};P0m=wij(P0)
def lashuv():
    o={}
    f=F[Mn=='M_Face'];e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,3]],f[:,[3,0]]]),1);e=e[e[:,0]!=e[:,1]];u,c=np.unique(e,axis=0,return_counts=True);r=np.unique(u[c==1])
    for a,b in((25351,26034),(26035,26718)):
        v=np.arange(a,b+1);cc=P0[v].mean(0);rr=r[np.linalg.norm(P0[r]-cc,axis=1)<3];d,i=cKDTree(P0[rr]).query(P0[v])
        for q,x,j in zip(v,d,i): o[q]=((abs(P0[q,0])-1)/4.5,x/1.3*(1 if P0[q,1]>P0[rr[j],1]-.02 and P0[rr[j],1]>lijn(P0[rr[j]]) else 2.3))
    return o
lijn=lambda q:(lambda a,b:a[1]+(b[1]-a[1])*(abs(q[0])-abs(a[0]))/(abs(b[0])-abs(a[0])))(P0[LM[42]],P0[LM[45]])
LU=lashuv();print('wimper lengte',max(x[1] for x in LU.values()))
C={}
for a,b in((21451,22220),(23021,23790)):
    Q=P0[a:b+1];A=np.c_[2*Q,np.ones(len(Q))];C[a]=np.linalg.lstsq(A,(Q**2).sum(1),rcond=None)[0][:3];print('oogmidden',C[a],np.linalg.norm(Q-C[a],axis=1).min(),np.linalg.norm(Q-C[a],axis=1).max())
for naam,(sel,so) in SEL.items():
    I=[]
    for f,g,m in zip(F[sel],T[sel],Mn[sel]):
        q=[]
        for a,b in zip(f,g):
            if naam=='huid': u=atlas(uv0[g],m=='M_BackHead')[list(g).index(b)];key=(a,b,m)
            elif naam=='wimper': u=np.array(LU[a]);key=(a,0,m)
            else: u=np.zeros(2);key=(a,0,m)
            if key not in nr: nr[key]=len(W0);W0.append(a);Uv.append(u);S.append(so)
            q.append(nr[key])
        q=list(dict.fromkeys(q))
        if len(q)>=3: I.append(q[:3])
        if len(q)==4: I.append([q[0],q[2],q[3]])
    idx[naam]=np.array(I)
W0=np.array(W0);Uv=np.array(Uv);S=np.array(S);n=len(W0);print('punten',n,{a:len(b) for a,b in idx.items()})
# lichte versie: dezelfde punten, minder driehoeken
def licht(I,doel):
    u=np.unique(I);r=np.zeros(n,int);r[u]=np.arange(len(u));w,inv=np.unique(W0[u],return_inverse=True);V=P0m[w];J=inv[r[I]];P2,J2=fs.simplify(V.astype(np.float32),J.astype(np.int32),1-doel/len(I),agg=4);j=cKDTree(V).query(P2)[1][J2];j=j[(j[:,0]!=j[:,1])&(j[:,1]!=j[:,2])&(j[:,0]!=j[:,2])]
    eerste={}; 
    for i in u: eerste.setdefault(W0[i],[]).append(i)
    uit=[]
    for tr in j:   # bij een naad: de kopieën die in dezelfde kaart liggen
        K=[eerste[w[a]] for a in tr];best=min(((np.ptp(Uv[[x,y,z_]],axis=0).sum(),(x,y,z_)) for x in K[0] for y in K[1] for z_ in K[2]),key=lambda q:q[0]);uit.append(best[1])
    return np.array(uit)
L1=licht(idx['huid'],4200);print('licht',len(L1))
for a_,d_ in(('tong',1500),('mond',1400)): idx[a_]=licht(idx[a_],d_)
# botten: van het dichtste punt van het oude hoofd; schouderbladen tellen als borst
kop=np.unique(M['kop']);Y=p['Y'];na,r=p['na'],p['r'];Yk=Y[r[na[kop]]]/100;d,i=cKDTree(Yk).query(P0m[W0],k=6);w=1/(d+.002);w/=w.sum(1)[:,None];G=np.zeros((n,3));B,Wm=M['B'][kop],M['W'][kop]/255.
for a in range(4):
    for c in range(6):
        b=B[i[:,c],a];x=Wm[i[:,c],a]*w[:,c];G[np.arange(n),np.where(b==3,0,np.where(b==16,1,2))]+=x
G[S!=0]=[1,0,0];G/=G.sum(1)[:,None]
# uitdrukkingen
E,en=Z['E'],list(Z['en']);LIJST={'browDown_L':1,'browDown_R':1,'browInnerUp':2,'browOuterUp_L':1,'browOuterUp_R':1,'eyeBlink_L':1,'eyeBlink_R':1,'eyeSquint':2,'eyeWide':2,'cheekSquint':2,'jawOpen':1,'jawLeft':1,'mouthSmile_L':1,'mouthSmile_R':1,'mouthFrown':2,'mouthFunnel':1,'mouthPucker':1,'mouthPress':2,'mouthStretch':2,'mouthUpperUp':2,'mouthLowerDown':2,'mouthShrugLower':1,'mouthRollLower':1,'mouthDimple':2,'noseSneer':2,'mouthClose':1,'eyeLookDown':2,'eyeLookUp':2,'cheekPuff':2}
ex={}
for e_,s in LIJST.items():
    D=E[en.index(e_)] if s==1 else E[en.index(e_+'_L')]+E[en.index(e_+'_R')];q=D[W0][:,[2,1,0]]*[1,1,-1]*k/100;q[S==5]=0
    if e_.startswith('eyeBlink'): kt=np.sign((np.linalg.norm(q,axis=1)*P0m[W0][:,2]).sum());q[(S==5)&(P0m[W0][:,2]*kt>0)]=[-.0020,0,0]   # de oogbol wijkt 2 mm achteruit, anders prikt het hoornvlies door het gesloten lid
    j=np.where(np.abs(q).max(1)>4e-5)[0];m=np.abs(q).max();ex[e_]=dict(m=float(m),i=b64(j.astype('<u2')),d=b64(np.round(q[j]/m*127).astype(np.int8)));print(e_,len(j),round(m*1000,1),'mm',end='; ')
# het oude hoofd ligt voortaan op het nieuwe: haar, doek, kap, baard en wenkbrauwen blijven zo kloppen
tri,ti,bw=p['tri'],p['ti'],p['bw'];hoek=tri[ti[r[na[kop]]]];ww=bw[r[na[kop]]];dicht=hoek[np.arange(len(kop)),ww.argmax(1)];eerst=np.zeros(P0.shape[0],int)
for a in range(n-1,-1,-1): eerst[W0[a]]=a
j=dict(bron='ICT-FaceKit, USC Institute for Creative Technologies, MIT-licentie; huid naar MakeHuman, CC0',n=n,soort=b64(S.astype(np.uint8)),uv=b64(np.round(np.clip(Uv,0,1)*65535).astype('<u2')),w=b64(np.round(G*255).astype(np.uint8)),las=b64(eerst[W0].astype('<u2')),deel={a:b64(b.astype('<u2')) for a,b in idx.items()},licht=b64(L1.astype('<u2')),uitdr=ex,oud=dict(i=b64(kop.astype('<u2')),naar=b64(eerst[dicht].astype('<u2'))),gezicht={})
for naam,f in KOPPEN.items():
    if not os.path.exists(f'kopr-{naam}.webp'): print('nog geen huid',naam);continue
    P=f();q=wij(P);mid=[wij(P[a:a+770]).mean(0) for a in(21451,23021)]
    cc=[]
    for a in(21451,23021): Q=q[a:a+770];A=np.c_[2*Q,np.ones(len(Q))];cc.append(np.linalg.lstsq(A,(Q**2).sum(1),rcond=None)[0][:3].round(5).tolist())
    im=np.asarray(__import__('PIL.Image',fromlist=['x']).open(f'kop-{naam}.png'))[260:300,120:200]/255.;j['gezicht'][naam]=dict(P=i16(q[W0]),oud=i16((q[hoek]*ww[...,None]).sum(1)),oog=cc,gem=(im.reshape(-1,3)**2.2).mean(0).round(4).tolist())
    for v in('kop','kopr'): shutil.copy(f'{v}-{naam}.webp',U_)
json.dump(j,open(U_+'/gelaat.json','w'),separators=(',',':'));import os;print('\nMB',os.path.getsize(U_+'/gelaat.json')/1e6)
