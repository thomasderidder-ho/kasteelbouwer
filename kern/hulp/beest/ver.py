"""Het figuur van ver: hetzelfde lijf en dezelfde kleren als van dichtbij, sterk vereenvoudigd, in de rusthouding van mens.js. python ver.py uit/tuniek.json uit/man-ver.json"""
import sys,json,base64,numpy as np,bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image
import mens_in as M
J=M.J; b=lambda s,t: np.frombuffer(base64.b64decode(s),t); nrm=lambda v: v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9); glad=lambda a,b_,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b_-a),0,1))
t=json.load(open(sys.argv[1])); TP=b(t['P'],'<i2').reshape(-1,3)*t['m']/32767; TN=b(t['N'],np.int8).reshape(-1,3)/127.; TA=b(t['a'],np.uint8)/255.; TC=b(t['c'],np.uint8); TB=b(t['B'],np.uint8).reshape(-1,4); TW=b(t['W'],np.uint8).reshape(-1,4); TF=b(t['f'],'<u2').reshape(-1,3).astype(int); TL=b(t['l'],'<u2').reshape(-1,3).astype(int)
LB=['bekken','buik','borst','kop','armL1','armL2','armR1','armR2','handL','handR','beenL1','beenL2','voetL','beenR1','beenR2','voetR']
def naar(n):
    if n in LB: return [(LB.index(n),1)]
    if n[0]=='v' and n[1].isdigit(): return [(LB.index('hand'+n[-1]),1)]
    if n.startswith('teen'): return [(LB.index('voet'+n[-1]),1)]
    if n=='nek': return [(3,.5),(2,.5)]
    return [(2,1)]
K=np.zeros((len(M.BOT),16)); [K.__setitem__((i,j),w) for i,n in enumerate(M.BOT) for j,w in naar(n)]
FX=np.tile(np.eye(4),(len(M.BOT),1,1))
for n,q in J['fix'].items(): i=M.BOT.index(n); FX[i,:3,:3]=np.array(q['r']).reshape(3,3); FX[i,:3,3]=q['t']
for i,n in enumerate(M.BOT):
    if n[0]=='v' and n[1].isdigit(): FX[i]=FX[M.BOT.index('hand'+n[-1])]
def vol(B,W):
    D=np.zeros((len(B),len(M.BOT))); [np.add.at(D,(np.arange(len(B)),B[:,q]),W[:,q].astype(float)) for q in range(4)]; return D/D.sum(1,keepdims=True)
def zet(P,N,D): A=np.einsum('ij,jkl->ikl',D,FX); return np.einsum('ijk,ik->ij',A[:,:3,:3],P)+A[:,:3,3],nrm(np.einsum('ijk,ik->ij',A[:,:3,:3],N))
def norm(V,F):
    n=np.zeros_like(V); f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); [np.add.at(n,F[:,i],f) for i in range(3)]; return nrm(n)
P=M.P.copy(); alle=np.concatenate([M.DEEL[k] for k in ('kop','hand','arm','been','schoen')]); 
# punten die enkel door hun beeldplaats verschillen, eerst samenvoegen
_,eerst,inv=np.unique(np.round(P,5),axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); las=eerst[inv]
N=norm(P,las[alle])[las]
huid=np.asarray(Image.open('/home/user/kasteelbouwer/kern/mens/huid0.jpg').convert('RGB')).astype(float)/255; lum=((huid**2.2)@[.3,.59,.11]); g0=np.array(J['gem'][0])@[.3,.59,.11]
uv=M.UV; H,W_=lum.shape; lt=np.clip(lum[np.clip((uv[:,1]*H).astype(int),0,H-1),np.clip((uv[:,0]*W_).astype(int),0,W_-1)]/g0,.25,1.25)
bn=np.unique(M.DEEL['been']); kk=.0075+.010*glad(.2,.62,P[bn,1]); P[bn]+=N[bn]*kk[:,None]
Ds=vol(M.B,M.W)
def dec(V,F,doel):
    if len(F)<=doel: return V,F
    me=bpy.data.meshes.new('m'); me.from_pydata(V.tolist(),[],F.tolist()); o=bpy.data.objects.new('m',me); bpy.context.scene.collection.objects.link(o); m=o.modifiers.new('d','DECIMATE'); m.ratio=doel/len(F); e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); return np.array([q.co[:] for q in e.vertices]),np.array([t.vertices[:] for t in e.loop_triangles])
def deel(V,Nn,D,T,F,doel):
    g=np.unique(F); r=-np.ones(len(V),int); r[g]=np.arange(len(g)); V,Nn,D,T,F=V[g],Nn[g],D[g],T[g],r[F]; v,f=dec(V,F,doel); bv=BVHTree.FromPolygons(V.tolist(),F.tolist()); n,d,tt=[],[],[]
    for p in v:
        loc,_,j,_=bv.find_nearest(Vector(p)); q=1/(np.linalg.norm(V[F[j]]-np.array(loc),axis=1)+1e-4); q/=q.sum(); n.append(q@Nn[F[j]]); d.append(q@D[F[j]]); tt.append(q@T[F[j]])
    return v,nrm(np.array(n)),np.array(d),np.array(tt),f
F_=lambda k: las[M.DEEL[k]]
kop=F_('kop'); c=P[kop].mean(1); kop=kop[~((c[:,1]<1.475)&(np.abs(c[:,2])>.078)|(c[:,1]<1.45)&(c[:,0]<-.03)|(c[:,1]<1.40)&(c[:,0]>0))]; een=np.ones(len(P))
oog=M.DEEL['oog'] if 'oog' in M.DEEL else None
ot=np.full(len(P),1.6)
for L in J['oog'].values():
    L=np.array(L); m=P[L].mean(0); r=np.linalg.norm(P[L]-m,axis=1).mean(); a=np.arccos(np.clip(((P[L]-m)/r)[:,0],-1,1)); ot[L]=np.where(a<.55,.16,1.7)
ON=N.copy()
for L in J['oog'].values(): L=np.array(L); ON[L]=nrm(P[L]-P[L].mean(0))
tD=vol(TB,TW)
a_=F_('arm'); c=P[a_].mean(1); POLS=a_[((c[:,0]+.002)*.723+(c[:,1]-1.139)*-.471+(np.abs(c[:,2])-.361)*.503)>.17]
def maak(s):
    st=[('kop',P,N,Ds,lt,kop,1000,0),('oog',P,ON,Ds,ot,oog,60,0),('hand',P,N,Ds,np.clip(lt,.8,1.1),F_('hand'),340,0),('been',P,N,Ds,een,F_('been'),280,5),('schoen',P,N,Ds,een,F_('schoen'),240,7),('pols',P,N,Ds,np.clip(lt,.8,1.1),POLS,110,0),('hemd',TP,TN,tD,TA,TF[TC[TF[:,0]]==24],40,10)]
    koord=np.abs(TA*255-round(.86**1.6*255))<.6; tc=np.where(koord[TF].all(1),99,TC[TF[:,0]]); lc=TC[TL[:,0]]
    st+=[('lijf',TP,TN,tD,TA,TF[(tc==10)|(tc==11)],1000,1),('rok',TP,TN,tD,TA,TF[tc==14],520,2),('gordel',TP,TN,tD,TA,TL[lc==15],150,9)]
    uit=dict(P=[],N=[],D=[],W=[],F=[]); o=0
    for (naam,V,n,D,T,F,doel,code) in st:
        if F is None: continue
        v,n,d,tt,f=deel(V,n,D,T,F,int(doel*s)); y=v[:,1].copy(); w=v; cd=np.full(len(v),float(code))
        if naam=='been': cd=np.where(y<.445,6,5.)
        if naam=='lijf': a=np.abs(v[:,2]); u=(v[:,0]+.002)*.723+(y-1.139)*-.471+(a-.361)*.503; cd=np.where((a>.215)&(y>.95)|(a>.3),np.where(u>.05,4,3.),1.)
        w,n=zet(v,n,d); k=d@K; oo=np.argsort(-k,1)[:,:4]; kw=np.take_along_axis(k,oo,1); kw=np.round(kw/kw.sum(1,keepdims=True)*255)
        ao=.34+.70*tt if naam in('lijf','rok','gordel') else tt
        # een driehoek met twee soorten krijgt er een: anders lopen de kleuren door elkaar
        ff=[];mp={};vi=[];ci=[]
        for q in f:
            c0=np.sort(cd[q])[1]; r=[]
            for i in q:
                if (i,c0) not in mp: mp[(i,c0)]=len(vi); vi.append(i); ci.append(c0)
                r.append(mp[(i,c0)])
            ff.append(r)
        vi=np.array(vi); uit['P'].append(w[vi]); uit['N'].append(n[vi]); uit['D'].append(np.stack([np.array(ci),ao[vi]],1)); uit['W'].append(np.concatenate([oo,kw],1)[vi]); uit['F'].append(np.array(ff)+o); o+=len(vi); print(naam,len(ff),len(vi),w.min(0).round(2),w.max(0).round(2))
    q={k:np.concatenate(v) for k,v in uit.items()}; mx=np.abs(q['P']).max(); e=lambda x: base64.b64encode(np.ascontiguousarray(x).tobytes()).decode()
    return {'m':float(mx),'P':e(np.round(q['P']/mx*32767).astype('<i2')),'N':e(np.round(q['N']*127).astype(np.int8)),'d':e(q['D'][:,0].astype(np.uint8)),'t':e(np.round(np.clip(q['D'][:,1],0,2)*127).astype(np.uint8)),'B':e(q['W'][:,:4].astype(np.uint8)),'W':e(q['W'][:,4:].astype(np.uint8)),'f':e(q['F'].astype('<u2'))},len(q['F'])
a,na=maak(1.); b_,nb=maak(.5); json.dump({'lod':[a,b_]},open(sys.argv[2],'w')); print(na,nb,len(json.dumps([a,b_]))//1024,'kB')
