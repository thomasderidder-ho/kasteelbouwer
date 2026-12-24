"""python maak.py soort : van hoog rooster naar drie lichte roosters + kleurbeeld + reliëfbeeld + haarplukken -> uit/<soort>.json"""
import bpy,bmesh,sys,importlib,json,base64,numpy as np,fast_simplification as fs
from vorm import *
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
soort=sys.argv[1]; M=importlib.import_module(soort); BLAD=1024; I=M.INST; a=np.load(f'{soort}-hoog.npz'); hv,hf=a['v'],a['f']; rng=np.random.default_rng(5)
BOT=['romp','borst','bekken','nek','nek2','kop',*[f'{w}{k}{i}' for w in('voor','achter') for k in 'LR' for i in(1,2,3,4)],'staart1','staart2','oorL','oorR']; NR={b:i for i,b in enumerate(BOT)}
sym=lambda P: np.concatenate([P[...,:2],np.abs(P[...,2:])],-1); veld=lambda P: np.concatenate([M.veld(sym(q)) for q in np.array_split(P.reshape(-1,3),max(1,P.size//600000))]).reshape(P.shape[:-1])
def helling(P,e=.0012): return nrm(np.stack([veld(P+A(*d)*e)-veld(P-A(*d)*e) for d in np.eye(3)],-1))
BL=M.botten()
def gewicht(P):
    d=[];b=[]
    for n,p,q,ra,rb in BL:
        p,q=A(*p),A(*q); l=q-p; t=np.clip((P-p)@l/(l@l),0,1); d.append(np.linalg.norm(P-p-t[:,None]*l,axis=1)-(ra+(rb-ra)*t)); b.append(NR[n])
    d=np.array(d); g=np.exp(-(d-d.min(0))/I['soepel']); W=np.zeros((len(P),len(BOT)))
    for i,k in enumerate(b): W[:,k]=np.maximum(W[:,k],g[i])
    # links en rechts nooit door elkaar
    for n,i in NR.items():
        if n[:4] in('voor','acht'): W[:,i]*=glad(-.02,.02,P[:,2]*(1 if 'R' in n else -1)) if n[-1]=='1' else (P[:,2]*(1 if 'R' in n else -1)>0)
    o=np.argsort(-W,1)[:,4:]; np.put_along_axis(W,o,0,1); return W/W.sum(1,keepdims=True)
# ---- laag rooster; de kop krijgt meer driehoeken (eerst uitrekken, dan vereenvoudigen, dan terug) ----
kc=A(*M.KC); rk=lambda P,om=1: P
r=np.linalg.norm(hv-kc,axis=1); s=1+I['kopfijn']*glad(I['kopr'],I['kopr']*.35,r); warp=kc+(hv-kc)*s[:,None]
lv,lf=fs.simplify(warp.astype(np.float32),hf.astype(np.int32),target_count=I['n0']); t=cKDTree(warp).query(lv)[1]; lv=hv[t]+0; 
for _ in range(3): lv=lv-veld(lv)[:,None]*helling(lv)*.9
# omgeklapte driehoekjes (nauwe plooien) gladstrijken: hun hoekpunten naar het gemiddelde van de buren en terug op de huid
from scipy.sparse import coo_matrix
_n=len(lv); _r=lf[:,[0,1,1,2,2,0]].ravel(); _s=lf[:,[1,0,2,1,0,2]].ravel(); _A=coo_matrix((np.ones(len(_r)),(_r,_s)),shape=(_n,_n)).tocsr(); _A.data[:]=1; _gr=np.asarray(_A.sum(1)).ravel()
for _i in range(12):
    _fn=nrm(np.cross(lv[lf[:,1]]-lv[lf[:,0]],lv[lf[:,2]]-lv[lf[:,0]])); _d=(_fn*helling(lv[lf].mean(1))).sum(1); _d*=np.sign(np.median(_d)); _w=np.zeros(_n,bool); _w[lf[_d<.35].ravel()]=True; _fout=(_d<.35).sum()
    if _i in(0,11): print('omgeklapt',_fout)
    if not _fout: break
    _g=(_A@lv)/_gr[:,None]; lv=np.where(_w[:,None],lv*.3+_g*.7,lv); lv=lv-veld(lv)[:,None]*helling(lv)*.9
deel=np.zeros(len(lf))
# ---- oren: een blad met twee kanten ----
def oor(s,ns=I['oor'][0],na=I['oor'][1]):
    if hasattr(M,'oorblad'): V=M.oorblad(ns,na,veld,helling).reshape(-1,3); return oorvlak(V,ns,na,s)
    o=M.OOR; c0=A(*o['a']); d=o['d']; zij=nrm(np.cross(A(1,.1,.0),d)); voor=nrm(np.cross(d,zij)); kij=nrm(voor*.72+zij*np.sign(zij[2])*.69) if o.get('kij') is None else nrm(o['kij']-d*(o['kij']@d)); dw=np.cross(d,kij); V=[];G=[]
    for i in range(ns):
        u=i/(ns-1); b=o['b']*np.interp(u,[0,.12,.35,.6,.82,.95,1],o.get('breed',[.62,.70,.95,1.0,.74,.34,.03])); op=np.interp(u,[0,.15,.4,1],o.get('hoek',[2.75,2.35,1.75,1.25])); R=b/np.sin(min(op,np.pi/2)) if op<np.pi/2 else b; c=c0+d*o['l']*(u-.07)-kij*o.get('boog',.018)*np.sin(u*2.6)
        for dik in(0,1):
            for j in range(na):
                h=(j/(na-1)*2-1)*op; rr=R-dik*(o.get('dik',.0035)*(1-u*.6)*(1-(abs(j/(na-1)*2-1))**4)); V.append(c+dw*np.sin(h)*rr-kij*(np.cos(h)*rr-R*np.cos(min(op,1.57))*.8))
    return oorvlak(np.array(V),ns,na,s)
def oorvlak(V,ns,na,s):
    q=lambda i,k,j:(i*2+k)*na+j; F=[];S=[]
    for i in range(ns-1):
        for j in range(na-1):
            for k in(0,1):
                f=[(q(i,k,j),q(i+1,k,j),q(i+1,k,j+1)),(q(i,k,j),q(i+1,k,j+1),q(i,k,j+1))]; F+=[x if k==0 else x[::-1] for x in f]; S+=[5+k]*2
        for j,om in((0,1),(na-1,0)):
            f=[(q(i,0,j),q(i,1,j),q(i+1,1,j)),(q(i,0,j),q(i+1,1,j),q(i+1,0,j))]; F+=[x if om else x[::-1] for x in f]; S+=[5]*2
    V=np.array(V); F=np.array(F)
    if s<0: V=V*A(1,1,-1); F=F[:,::-1]
    return V,F,np.array(S,float)
V=[lv];F=[lf];D=[deel]; vb=[np.zeros(len(lv),int)]
for s_,nm in((-1,1),(1,2)): v,f,q=oor(s_); F.append(f+sum(map(len,V))); V.append(v); D.append(q); vb.append(np.full(len(v),nm))
if hasattr(M,'hoornblad'):      # hoorns: een buis per kant, met een eigen strook op het blad
    _hs,_ha=I['hoorn']; _hv=M.hoornblad(_hs,_ha)[0]; _hf=np.array([q for i in range(_hs-1) for j in range(_ha-1) for q in((i*_ha+j,(i+1)*_ha+j,(i+1)*_ha+j+1),(i*_ha+j,(i+1)*_ha+j+1,i*_ha+j+1))]); _c=_hv.mean(1)[:,None]; _n=np.cross(_hv.reshape(-1,3)[_hf[:,1]]-_hv.reshape(-1,3)[_hf[:,0]],_hv.reshape(-1,3)[_hf[:,2]]-_hv.reshape(-1,3)[_hf[:,0]]); _om=((_n*((_hv-_c).reshape(-1,3)[_hf[:,0]])).sum(1)).mean()<0
    for s_,nm in((-1,3),(1,4)): v=_hv.reshape(-1,3)*A(1,1,s_); f=_hf[:,::-1] if (_om!=(s_<0)) else _hf; F.append(f+sum(map(len,V))); V.append(v); D.append(np.full(len(f),7.)); vb.append(np.full(len(v),nm))
V=np.concatenate(V);F=np.concatenate(F);D=np.concatenate(D);vb=np.concatenate(vb)
fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); c=V[F].mean(1); m=D<5; proef=np.mean(np.sum(nrm(fn[m][::17])*helling(c[m][::17]),1)); 
if proef<0: F[m]=F[m][:,::-1]
# ---- uitvouwen in Blender ----
bpy.ops.wm.read_factory_settings(use_empty=True); me=bpy.data.meshes.new('m'); me.from_pydata(V.tolist(),[],F.tolist()); o=bpy.data.objects.new('o',me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); me.attributes.new('deel','FLOAT','FACE').data.foreach_set('value',D.astype(np.float32)); me.attributes.new('vb','INT','POINT').data.foreach_set('value',vb.astype(np.int32))
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.0035,area_weight=.3,correct_aspect=False); bpy.ops.object.mode_set(mode='OBJECT')
def lees(me):
    n=len(me.polygons); P=np.zeros(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',P); P=P.reshape(-1,3); L=np.zeros(n*3,np.int32); me.loops.foreach_get('vertex_index',L); u=np.zeros(n*6,np.float32); me.uv_layers[0].data.foreach_get('uv',u); d=np.zeros(n,np.float32); me.attributes['deel'].data.foreach_get('value',d); b=np.zeros(len(P),np.int32); me.attributes['vb'].data.foreach_get('value',b); return P.astype(float),L.reshape(-1,3),u.reshape(-1,3,2),d,b
P0,F0,UV0,D0,B0=lees(me); 
# oren krijgen hun eigen strook bovenaan het blad: elke oorkant een doorlopend vak, zodat geen smalle reep een verkeerde kleur oppikt
UV0=UV0.copy(); HO=hasattr(M,'hoornblad'); UV0[...,1]*=.79 if HO else .855; _ns,_na=I['oor']; _s0={1:len(lv),2:len(lv)+_ns*2*_na}
if HO:
    _h0=len(lv)+4*_ns*_na
    for t_ in np.where(D0==7)[0]:
        for h_ in range(3): v_=F0[t_,h_]; k_=v_-_h0-(B0[v_]-3)*_hs*_ha; UV0[t_,h_]=(B0[v_]-3)*.5+.01+.48*(k_//_ha)/(_hs-1),.808+.045*(k_%_ha)/(_ha-1)
for t_ in np.where((D0==5)|(D0==6))[0]:
    rij_=[(F0[t_,h_]-_s0[B0[F0[t_,h_]]])%_na for h_ in range(3)]; rand_=len(set(rij_))==1   # de dunne rand tussen binnen- en buitenkant krijgt de kleur van de buitenkant
    for h_ in range(3):
        v_=F0[t_,h_]; b_=B0[v_]; r_=v_-_s0[b_]; j_=r_%_na; k_=0 if rand_ else (r_//_na)%2; i_=r_//_na//2; UV0[t_,h_]=((b_-1)*2+k_)*.25+.008+.234*i_/(_ns-1),.885+.105*j_/(_na-1)
_q=UV0.astype(np.float32).ravel(); me.uv_layers[0].data.foreach_set('uv',_q)
# piepkleine eilandjes in het uitgevouwen blad lekken kleur van hun buur: die driehoekjes nemen de kleur van de dichtste grote driehoek
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
_k=np.unique(np.concatenate([F0.reshape(-1,1),np.round(UV0.reshape(-1,2)*8192)],1),axis=0,return_inverse=True)[1].reshape(-1,3); _m=_k.max()+1; _c=connected_components(coo_matrix((np.ones(len(_k)*2),(np.r_[_k[:,0],_k[:,1]],np.r_[_k[:,1],_k[:,2]])),shape=(_m,_m)),directed=False)[1][_k[:,0]]
_e1,_e2=UV0[:,1]-UV0[:,0],UV0[:,2]-UV0[:,0]; _o=np.abs(_e1[:,0]*_e2[:,1]-_e1[:,1]*_e2[:,0])*.5*BLAD**2; _klein=(np.bincount(_c,_o)[_c]<90)&(D0<5)&(P0[F0].mean(1)[:,0]<.285)&(P0[F0].mean(1)[:,1]>.07); _gr=(~_klein)&(D0<5); _j=cKDTree(P0[F0[_gr]].mean(1)).query(P0[F0[_klein]].mean(1))[1]; UV1=UV0.copy(); UV1[_klein]=UV0[_gr][_j].mean(1)[:,None]; print('eilandjes',_klein.sum())
print('laag',len(F0))
# ---- per beeldpunt: plaats in rust ----
def raster(P,F,UV,D):
    pos=np.full((BLAD,BLAD,3),np.nan); nn=np.zeros((BLAD,BLAD,3)); dl=np.zeros((BLAD,BLAD)); vn=np.zeros_like(P); f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(vn,F[:,i],f) for i in range(3)]; vn=nrm(vn)
    for t in range(len(F)):
        q=UV[t]*BLAD-.5; lo=np.maximum(np.floor(q.min(0)-1),0).astype(int); hi=np.minimum(np.ceil(q.max(0)+2),BLAD).astype(int); X,Y=np.meshgrid(np.arange(lo[0],hi[0]),np.arange(lo[1],hi[1])); e1,e2=q[1]-q[0],q[2]-q[0]; det=e1[0]*e2[1]-e1[1]*e2[0]
        if abs(det)<1e-9: continue
        dx,dy=X-q[0,0],Y-q[0,1]; b=(dx*e2[1]-dy*e2[0])/det; c=(dy*e1[0]-dx*e1[1])/det; a_=1-b-c; ok=(a_>-.02)&(b>-.02)&(c>-.02); y,x=Y[ok],X[ok]; w=np.stack([a_[ok],b[ok],c[ok]],-1); pos[y,x]=w@P[F[t]]; nn[y,x]=w@vn[F[t]]; dl[y,x]=D[t]
        if not ok.any(): c_=np.clip(np.round(q.mean(0)).astype(int),0,BLAD-1); pos[c_[1],c_[0]]=P[F[t]].mean(0); nn[c_[1],c_[0]]=vn[F[t]].mean(0); dl[c_[1],c_[0]]=D[t]      # piepklein driehoekje: toch één beeldpunt
    return pos,nrm(nn),dl
pos,ng,dl=raster(P0,F0,UV0,D0); vol=~np.isnan(pos[...,0]); Q=pos[vol]; N=ng[vol]; dd=dl[vol]; vel=dd<5; print('gevuld',vol.mean())
for _ in range(2): Q[vel]-=np.clip(veld(Q[vel]),-.01,.01)[:,None]*N[vel]*.9
N[vel]=helling(Q[vel]); W=gewicht(Q); 
ishoorn=dd==7
for k,s_ in(('oorL',-1),('oorR',1)): j=(~vel)&(~ishoorn)&(Q[:,2]*s_>0); W[j]=0; W[j,NR[k]]=1
W[ishoorn]=0; W[ishoorn,NR['kop']]=1
wd={b:W[:,i] for b,i in NR.items()}; F1,F2=Ruis(11)(Q,9.),Ruis(12)(Q,60.); hoefd=M.deel(Q); dk=np.where(vel,hoefd,dd)
fl=M.stroom(Q,N,wd); fl[~vel]=nrm(M.OOR['d']*A(1,1,0)+np.stack([0*Q[~vel,0],0*Q[~vel,0],np.sign(Q[~vel,2])*M.OOR['d'][2]],-1))
# haren: ruis uitgestreken in de haarrichting; plukken buigen wat af
def haar(P,f,lang,z,k=I.get('stalen',12)): R=Ruis(z,96); j=Ruis(z+1); zw=np.stack([j(P,22.),j(P+5,22.),j(P+9,22.)],-1)*I.get('krul',.35); g=nrm(f+zw); return sum(R(P+g*lang*(i/k-.5),1/I['draad']*(1)) for i in range(k+1))/np.sqrt(k+1)
hr=np.clip(haar(Q,fl,I['haar'],21)*.6,-1,1); hg=np.clip(haar(Q,fl,I['haar']*2,31)*0+sum(Ruis(41,96)(Q+fl*I['haar']*2*(i/12-.5),.28/I['draad']) for i in range(13))/3.6*.7,-1,1); vacht=np.where((dk==1)|(dk==2)|(dk==7),0,1.)*M.vol(Q,wd)
K=M.kleur(Q,wd,dk,F1,F2); 
if (~vel).any():
    u=np.clip(((Q-A(*M.OOR['a'])*np.stack([1+0*Q[:,0],1+0*Q[:,0],np.sign(Q[:,2])],-1))@(M.OOR['d']*A(1,1,0))+np.abs(Q[:,2]-np.sign(Q[:,2])*M.OOR['a'][2])*M.OOR['d'][2])/M.OOR['l'],0,1); K=np.where((~vel)[:,None],M.oorkleur(u,dd,F1,F2),K)
if HO:
    _ht=np.linspace(0,1,200); _tu=cKDTree(M.hoornlijn(_ht)); _hu=lambda P: _ht[_tu.query(sym(P))[1]]; K[ishoorn]=M.hoornkleur(_hu(Q[ishoorn]),F1[ishoorn],F2[ishoorn])
K=K*(1+vacht*(I.get('haarkleur',.22)*hr+I.get('haarkleur2',.20)*hg))[:,None]
ao=np.ones(len(Q)); ao[vel]=1-np.clip(sum(np.clip(h-veld(Q[vel]+N[vel]*h),0,h)/h*w for h,w in((.012,.35),(.03,.35),(.07,.4),(.15,.4))),0,.8); ao[dd==6]=np.maximum(.62+.38*u[dd==6],glad(.42,.22,u[dd==6]))
Kc=np.zeros((BLAD,BLAD,3)); Nc=np.zeros((BLAD,BLAD,3))
# reliëf van de haren: helling van de haarhoogte langs de huid, uit drie verschoven stalen
e=.0011; h0=hr+.8*hg; 
def hh(P): return np.clip(haar(P,fl,I['haar'],21)*.6,-1,1)+.8*np.clip(sum(Ruis(41,96)(P+fl*I['haar']*2*(i/12-.5),.28/I['draad']) for i in range(13))/3.6*.7,-1,1)
z_=np.cross(N,fl); N=nrm(N-(z_*((hh(Q+z_*e)-h0)/e)[:,None]+fl*((hh(Q+fl*e)-h0)/e)[:,None])*I['relief']*vacht[:,None])
Kc[vol]=np.clip(K,0,1); Nc[vol]=N; Ac=np.ones((BLAD,BLAD)); Ac[vol]=ao
_g=int((.80 if HO else .868)*BLAD); ix=np.concatenate([nd.distance_transform_edt(~vol[:_g],return_distances=False,return_indices=True),nd.distance_transform_edt(~vol[_g:],return_distances=False,return_indices=True)+A(_g,0).astype(int)[:,None,None]],1); Kc=Kc[tuple(ix)]; Nc=Nc[tuple(ix)]; Ac=Ac[tuple(ix)]; Ac=nd.gaussian_filter(Ac,.7)
srgb=lambda c: np.where(c<.0031308,12.92*c,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
Kc*=(.22+.78*Ac)[...,None]
import os; os.makedirs('uit',exist_ok=True); im=lambda q: Image.fromarray((np.clip(q,0,1)*255+.5).astype(np.uint8)); _vast=None
if hasattr(M,'vastdeel'):      # doorzichtigheid van het beeld = hoeveel van de eigen kleur blijft (0,5 = vacht, door het spel gekleurd; 1 = hoef, neus, hoorn, oorschelp)
    _q=np.where(vel,M.vastdeel(Q,wd,hoefd)[0],np.where(dd==6,.75*glad(.95,.5,u+.10*F2),(dd==7)*1.)); _vast=np.zeros((BLAD,BLAD)); _vast[vol]=_q; _vast=nd.gaussian_filter(_vast[tuple(ix)],.5)
im(srgb(Kc) if _vast is None else np.dstack([srgb(Kc),.5+.5*_vast])).save(f'uit/{soort}-k.webp',quality=90,method=6,exact=True); im(np.stack([Nc[...,0]*.5+.5,Nc[...,1]*.5+.5,Nc[...,2]*.5+.5],-1)).save(f'uit/{soort}-n.webp',quality=90,method=6)
# ---- lichtere roosters voor verder weg ----
def pak(P,F,UV,D,B):
    k=np.concatenate([F.reshape(-1,1),np.round(UV.reshape(-1,2)*4096)],1); u,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); vi=F.reshape(-1)[i]; p=P[vi]; uv=UV.reshape(-1,2)[i]; f=inv.reshape(-1,3); vn=np.zeros_like(P); q=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(vn,F[:,j],q) for j in range(3)]; n=nrm(vn)[vi]; w=gewicht(p)
    for z,b in((1,'oorL'),(2,'oorR'),(3,'kop'),(4,'kop')): j=B[vi]==z; w[j]=0; w[j,NR[b]]=1
    return p,n,uv,f,w,np.isin(B[vi],(3,4))
R=[pak(P0,F0,UV1,D0,B0)]
for r_ in I['lod']:
    m2=o.copy(); m2.data=me.copy(); bpy.context.scene.collection.objects.link(m2); md=m2.modifiers.new('d','DECIMATE'); md.ratio=r_; dg=bpy.context.evaluated_depsgraph_get(); e2=bpy.data.meshes.new_from_object(m2.evaluated_get(dg)); q=lees(e2); print('verder',len(q[1])); R.append(pak(*q))
# ---- haarplukken op het dichtste rooster ----
p,n,uv,f,w,_=R[0]; tri=p[f]; opp=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)
def strooi(n_): t=rng.choice(len(f),n_,p=opp/opp.sum()); r1,r2=np.sqrt(rng.random(n_)),rng.random(n_); b=np.stack([1-r1,r1*(1-r2),r1*r2],-1); return t,b
t,b=strooi(I['strooi']); g=lambda a_: (a_[f[t]]*b[...,None]).sum(1); PP,NN,UU,WW=g(p),nrm(g(n)),g(uv),g(w); isoor=(WW[:,NR['oorL']]+WW[:,NR['oorR']])>.5; tex=np.minimum((UU*BLAD).astype(int),BLAD-1); dT=dl[tex[:,1],tex[:,0]]
wdp={k:WW[:,i] for k,i in NR.items()}; FP=M.stroom(PP,NN,wdp); lang,breed,op_,kans=M.plukken(PP,NN,wdp,M.deel(PP),rng); oh=isoor&(dT==5)&hasattr(M,'oorblad'); lang[oh]=.0085; breed[oh]=.0024; op_[oh]=.10; kans[oh]=.22; FP[isoor]=nrm(M.OOR['d']*A(1,1,0)+0*FP[isoor]); kans=kans*(Ac[tex[:,1],tex[:,0]]>.62); _kt=M.kleur(PP,wdp,M.deel(PP),Ruis(11)(PP,9.),Ruis(12)(PP,60.)).sum(1); kans=kans*((Kc[tex[:,1],tex[:,0]].sum(1)>.5*_kt)|oh); _h=helling(PP); kans=kans*(((NN*_h).sum(1)>.75)|isoor); _g=np.linalg.norm(FP-_h*(FP*_h).sum(1)[:,None],axis=1); kans=kans*((_g>.8)|isoor); mk=(rng.random(len(PP))<kans)&(oh|~isoor)&(dT!=7); print('plukken',mk.sum())
H=dict(p=PP[mk],n=NN[mk],uv=UU[mk],w=WW[mk],f=FP[mk],l=lang[mk],b=breed[mk],o=op_[mk],t=np.ones(mk.sum()))
X=M.extra(rng,helling)     # manen, staart, oorhaar: lijst van (p,n,f,lang,breed,op,bot,uvplaats)
def bij(H,X):
    tr=cKDTree(p)
    for x in X: j=tr.query(x['z'])[1]; H['p']=np.concatenate([H['p'],x['p']]); H['n']=np.concatenate([H['n'],x['n']]); H['uv']=np.concatenate([H['uv'],uv[j]]); H['w']=np.concatenate([H['w'],w[tr.query(x['p'])[1]] if x.get('bot') is None else np.tile(np.eye(len(BOT))[NR[x['bot']]],(len(x['p']),1))]); H['f']=np.concatenate([H['f'],x['f']]); [H.__setitem__(k,np.concatenate([H[k],np.broadcast_to(x[k],len(x['p']))])) for k in 'lbo']; H['t']=np.concatenate([H['t'],np.broadcast_to(x.get('t',1),len(x['p']))])
    return H
H=bij(H,X); m_=len(H['p']); ri=nrm(H['f']+rng.normal(0,I.get('warrig',.16),(m_,3))); zij=nrm(np.cross(H['n'],ri)); rt=nrm(ri*np.cos(H['o'])[:,None]+H['n']*np.sin(H['o'])[:,None]); l=H['l'][:,None]; bb=H['b'][:,None]/2; nk=nrm(H['n']+.25*rt); wt=H['p']-H['n']*.0015
if I.get('seg'):      # lang haar: elke lok volgt de huid naar beneden, in drie stukken, en valt vrij waar de huid ophoudt
    sg=I['seg']; X=[wt]; dr=rt; pt=wt; vrij=H['p']+0
    wd_=rng.uniform(.6,3.0,m_)**1.15; eigen=rng.normal(0,I.get('warrig',.05),(m_,3)); vast_=H['o']>0; ls=l/(sg*3); lg=np.clip((l[:,0]-.02)/.03,0,1)[:,None]      # negen kleine stapjes langs de haarrichting van de huid ter plaatse
    for i_ in range(sg*3):
        dv=veld(pt); hl=helling(pt); wp=gewicht(pt-hl*dv[:,None]); fl_=nrm(M.stroom(pt,hl,{k_:wp[:,q_] for k_,q_ in NR.items()})+eigen+A(0,-1,0)*.25*lg); los=glad(.007,.016,dv)[:,None]; dl_=nrm(fl_*(1-los)+(dr*.5+A(-.05,-1,0))*los); dr=np.where(vast_[:,None],nrm(dr*.45+dl_*.55),nrm(dr+A(0,-1,0)*.05)); pt=pt+dr*ls
        dv=veld(pt); hl=helling(pt); laag=.0022+.0030*(i_+1)/(sg*3)*wd_; pt=pt+hl*((np.clip(laag-dv,0,.03)-np.clip(dv-laag,0,.006)*.6*(dv<.014))*vast_)[:,None]
        if i_%3==2: X.append(pt)
    hp=[]; hn=[]; kn=[]
    for i_ in range(sg): zj=nrm(np.cross(nk,X[i_+1]-X[i_])); br_=bb*[.8,1.,.85][min(i_,2)]; hp+=[X[i_]-zj*br_,X[i_]+zj*br_]; hn+=[nk,nk]; kn+=[-zj,zj]
    hp.append(X[sg]); hn.append(nk); kn.append(nk*0); kn=np.stack(kn,1); nv=2*sg+1; hp=np.stack(hp,1); hn=np.stack(hn,1); hn=nrm(helling(hp.reshape(-1,3))*.8+hn.reshape(-1,3)*.2)+kn.reshape(-1,3)*I.get('bolling',.12); hn=nrm(hn); hp=hp.reshape(-1,3); hu=np.repeat(H['uv'],nv,0); hw=np.repeat(H['w'],nv,0); tn=np.repeat(H['t']*rng.uniform(*I.get('pluktint',(.82,1.18)),m_),nv)*np.tile(I['plukverloop'],m_); b0=np.arange(m_)[:,None]*nv
    hf_=np.concatenate([b0+np.array(q) for i_ in range(sg-1) for q in((2*i_,2*i_+1,2*i_+3),(2*i_,2*i_+3,2*i_+2))]+[b0+np.array((nv-3,nv-2,nv-1))])
else:
    # elke pluk: smalle ruit die spits toeloopt, met een lichte bocht
    v0,v1=wt-zij*bb,wt+zij*bb; mid=wt+rt*l*.55; doorhang=(ri*.25-H['n']*.12)*l; v2,v3=mid-zij*bb*.75,mid+zij*bb*.75; v4=wt+rt*l*.95+doorhang
    hp=np.stack([v0,v1,v2,v3,v4],1).reshape(-1,3); hn=np.repeat(nk,5,0); hu=np.repeat(H['uv'],5,0); hw=np.repeat(H['w'],5,0); tn=np.repeat(H['t']*rng.uniform(*I.get('pluktint',(.82,1.18)),m_),5)*np.tile(I.get('plukverloop',[.80,.80,1.0,1.0,1.12]),m_); b0=np.arange(m_)[:,None]*5; hf_=np.concatenate([b0+A(0,1,3).astype(int),b0+A(0,3,2).astype(int),b0+A(2,3,4).astype(int)]); vo=rng.permutation(m_)
# ---- lang haar ook op de lichtere roosters: een deel van de lokken, breder, zodat sik en buikrand niet verdwijnen als het dier verder weg staat ----
EX={}
if I.get('seg'):
    for lv_,(deel_,breed_,trap_) in {1:(I['lokver'],1.9,1),2:(I['lokver']*.12,4.,2)}.items():
        lp=hp.reshape(m_,nv,3); sik_=np.zeros(m_,bool); sik_[np.where((H['w'][:,NR['kop']]>.9)&(H['l']>.03)&(H['p'][:,1]<np.median(H['p'][H['w'][:,NR['kop']]>.9,1])))[0]]=True; vr_=(veld(lp[:,-1])>.010)&(H['l']>.05); ks=rng.random(m_)<np.where(sik_,deel_*5,np.where(vr_,deel_*3,np.where(H['l']>.05,deel_*.6,0))); j_=np.where(ks)[0]; q=lp[j_]; a_=[0,1,4,5,6] if trap_==1 else [0,1,6]; mid=lambda k: (q[:,k]+q[:,k+1])/2; q=np.stack([mid(0)+(q[:,0]-mid(0))*breed_,mid(0)+(q[:,1]-mid(0))*breed_]+([mid(4)+(q[:,4]-mid(4))*breed_,mid(4)+(q[:,5]-mid(4))*breed_] if trap_==1 else [])+[q[:,6]],1)
        nx=len(a_); vl=np.array([3,4]*(1 if trap_==2 else 2)+[1]); fx=[(0,1,3),(0,3,2),(2,3,4)] if trap_==1 else [(0,1,2)]; pk=lambda z: z.reshape((m_,nv)+z.shape[1:])[j_][:,a_].reshape((-1,)+z.shape[1:]); b_=np.arange(len(j_))[:,None]*nx; EX[lv_]=(q.reshape(-1,3),pk(hn),pk(hu),np.concatenate([b_+np.array(t_) for t_ in fx]),pk(hw),pk(tn),np.tile(vl,len(j_)))
# ---- wegschrijven ----
b64=lambda x: base64.b64encode(x.tobytes()).decode(); uit=dict(bot=BOT,lod=[])
def i16(x): m=float(np.abs(x).max()); return dict(m=m,d=b64(np.round(x/m*32767).astype('<i2')))
def gw(w): o=np.argsort(-w,1)[:,:4]; q=np.take_along_axis(w,o,1); q=np.round(q/q.sum(1,keepdims=True)*255).astype(np.uint8); return b64(o.astype(np.uint8)),b64(q)
for i,(p_,n_,uv_,f_,w_,ho_) in enumerate(R):
    t_=np.ones(len(p_)); vlag=np.where(ho_,2,0)
    if HO and ho_.any(): t_[ho_]=_hu(p_[ho_])      # hoorn: plaats langs de hoorn, zodat het spel hem korter of langer kan maken
    if i==0: f_=np.concatenate([f_,hf_+len(p_)]); p_,n_,uv_,w_,t_=[np.concatenate(q) for q in((p_,hp),(n_,hn),(uv_,hu),(w_,hw),(t_,tn))]; vlag=np.concatenate([vlag,np.tile([3,4]*I['seg']+[1],m_) if I.get('seg') else np.ones(len(hp),int)])      # 3 en 4 = linker- en rechterrand van een lok
    if i in EX: e_=EX[i]; f_=np.concatenate([f_,e_[3]+len(p_)]); p_,n_,uv_,w_,t_,vlag=[np.concatenate(q) for q in((p_,e_[0]),(n_,e_[1]),(uv_,e_[2]),(w_,e_[4]),(t_,e_[5]),(vlag,e_[6]))]
    B,G=gw(w_); assert len(p_)<65536,len(p_); uit['lod'].append(dict(n=len(p_),P=i16(p_),N=b64(np.round(nrm(n_)*127).astype(np.int8)),uv=b64(np.round(np.clip(uv_,0,1)*65535).astype('<u2')),B=B,W=G,t=b64(np.round(np.clip(t_,0,2)*127).astype(np.uint8)),h=b64(vlag.astype(np.uint8)),f=b64(f_.astype('<u2')))); print('lod',i,len(p_),len(f_))
json.dump(uit,open(f'uit/{soort}.json','w'))


