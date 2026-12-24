"""python mantel.py uit.npz : een halve cirkel wol over de schouders, met een speld onder de hals; de voorranden zijn over de schouders naar achter geslagen, zodat de armen vrij zijn."""
import bpy,sys,numpy as np
from vorm import *
from skimage.measure import marching_cubes
half=lambda P: np.concatenate([P[...,:2],np.abs(P[...,2:])],-1); S_,E_,P_=A(0,1.358,.17),A(-.005,1.09,.225),A(.10,.87,.235)
def lijf(P):
    P=half(P); d=lid(P,(.030,.93,0),(.036,1.10,0),(.128,.150),(.124,.144)); d=smin(d,lid(P,(.034,1.10,0),(.014,1.27,0),(.124,.144),(.130,.165)),.06)
    d=smin(d,lid(P,(-.015,1.385,.03),(-.006,1.352,.165),(.056,.056),(.062,.062)),.05); d=smin(d,lid(P,(-.018,1.36,0),(0,1.50,0),(.062,.062),(.056,.056)),.03); d=smin(d,lid(P,(.02,.98,0),(.01,.50,0),(.135,.155),(.185,.215)),.05)
    d=smin(d,lid(P,S_,E_,(.064,.064),(.055,.055)),.04); return smin(d,lid(P,E_,P_,(.055,.055),(.045,.045)),.02)
R0,R1,HK=.20,1.20,np.radians(146); nu,nv=84,34; th=np.linspace(-.5,.5,nu+1)*HK; rr=np.linspace(R0,R1,nv+1); U,W=np.meshgrid(th,rr); idx=lambda j,i:j*(nu+1)+i
snit=np.stack([W*np.sin(U),0*U,W*np.cos(U)],-1).reshape(-1,3); Q=np.array([[idx(j,i),idx(j,i+1),idx(j+1,i+1),idx(j+1,i)] for j in range(nv) for i in range(nu)])
fi=U/HK*2*np.pi; k=HK/(2*np.pi)   # kegel, open naad vooraan (x+)
V=np.stack([-.012-W*k*np.cos(fi),1.475-(W-R0)*np.sqrt(1-k*k)+.02,W*k*np.sin(fi)],-1).reshape(-1,3); n=len(V)
doel=V.copy(); pin=np.zeros(n,bool)
def lijn(L,s):   # punt op een gebroken, gladde lijn volgens booglengte
    L=np.array(L,float); 
    for _ in range(3): L=np.concatenate([L[:1],np.stack([.75*L[:-1]+.25*L[1:],.25*L[:-1]+.75*L[1:]],1).reshape(-1,3),L[-1:]])
    a=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; return np.stack([np.interp(s,a,L[:,i]) for i in range(3)],-1),a[-1]
gr=lambda P,e=.002: nrm(np.stack([lijf(P+A(*d)*e)-lijf(P-A(*d)*e) for d in np.eye(3)],-1))
for z in (-1,1):   # voorrand: speld, over de schouder, achter de bovenarm
    i=0 if z<0 else nu; s=rr-R0; L=[(.110,1.350,.010*z),(.105,1.372,.055*z),(.055,1.43,.125*z),(-.02,1.42,.205*z),(-.095,1.33,.225*z),(-.105,1.20,.225*z)]; p,l=lijn(L,s); m=s<=l
    for _ in range(4): d=lijf(p); p+=gr(p)*np.maximum(.016-d,0)[:,None]
    for j in np.where(m)[0]: doel[idx(j,i)]=p[j]; pin[idx(j,i)]=True
a=fi[0]; h=np.stack([-.012-.082*np.cos(a),1.452-.052*(1-np.cos(a))/2-.05*np.clip((np.abs(a)-2.4)/.74,0,1)**1.5,.080*np.sin(a)],-1); e=np.clip((np.abs(a)-2.5)/.64,0,1)[:,None]**1.5; pu=np.stack([0*a+.110,0*a+1.350,.010*np.sign(a)],-1); h=h*(1-e)+pu*e
for _ in range(4): d=lijf(h); h+=gr(h)*np.maximum(.010-d,0)[:,None]
for i in range(nu+1): doel[idx(0,i)]=h[i]; pin[idx(0,i)]=True
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; STAP=150; sc.frame_start=1; sc.frame_end=STAP; sc.render.fps=24; B_=lambda P: np.stack([P[:,0],-P[:,2],P[:,1]],1)
def obj(naam,P,Fq): me=bpy.data.meshes.new(naam); me.from_pydata(B_(P).tolist(),[],Fq.tolist()); o=bpy.data.objects.new(naam,me); sc.collection.objects.link(o); return o
g2=.012; bx=[np.arange(-.34,.40,g2),np.arange(.3,1.62,g2),np.arange(-.40,.40,g2)]; SD=lijf(np.stack(np.meshgrid(*bx,indexing='ij'),-1)); SD[[0,-1]]=.05; SD[:,[0,-1]]=.05; SD[:,:,[0,-1]]=.05; bv,bf,_,_=marching_cubes(SD,0,spacing=(g2,)*3); bv+=A(bx[0][0],bx[1][0],bx[2][0])
if len(sys.argv)>2: bf=bf[:,::-1]
L=obj('lijf',bv,bf); L.modifiers.new('c','COLLISION'); L.collision.thickness_outer=.004; L.collision.cloth_friction=14
T=obj('stof',V,Q); T.shape_key_add(name='Basis'); r_=T.shape_key_add(name='snit'); r_.data.foreach_set('co',B_(snit).ravel()); r_.value=0; k_=T.shape_key_add(name='om'); k_.data.foreach_set('co',B_(doel).ravel()); k_.value=0; k_.keyframe_insert('value',frame=1); k_.value=1; k_.keyframe_insert('value',frame=45)
vg=T.vertex_groups.new(name='vast'); [vg.add([int(i)],1.,'REPLACE') for i in np.where(pin)[0]]
c=T.modifiers.new('cloth','CLOTH'); s_=c.settings; s_.quality=8; s_.mass=.4; s_.air_damping=2.; s_.tension_stiffness=s_.compression_stiffness=40; s_.shear_stiffness=8; s_.bending_model='ANGULAR'; s_.bending_stiffness=2.2; s_.bending_damping=.5; s_.tension_damping=s_.compression_damping=8; s_.vertex_group_mass='vast'; s_.rest_shape_key=r_; s_.use_dynamic_mesh=False
k=c.collision_settings; k.collision_quality=3; k.distance_min=.005; k.use_self_collision=True; k.self_distance_min=.007; k.self_friction=8; c.point_cache.frame_start=1; c.point_cache.frame_end=STAP
import time; t0=time.time(); P=V
for fr in range(1,STAP+1):
    sc.frame_set(fr)
    if fr%30==0: ev=T.evaluated_get(bpy.context.evaluated_depsgraph_get()); q=np.zeros(n*3,np.float32); ev.data.vertices.foreach_get('co',q); q=q.reshape(-1,3); P1=np.stack([q[:,0],q[:,2],-q[:,1]],1).astype(float); print(fr,round(time.time()-t0),'s',np.linalg.norm(P1-P,axis=1).mean().round(4),P1.min(0).round(2),P1.max(0).round(2),'in lijf',(lijf(P1)<-.01).mean().round(3),flush=True); P=P1
np.savez(sys.argv[1],v=P,f=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]]),nu=nu,nv=nv,bv=bv,bf=bf)
# kleine kreuken weg, grote plooien blijven; dan verfijnen
G=P.reshape(nv+1,nu+1,3).copy()
def glads(G,n,k):
    for _ in range(n):
        q=np.pad(G,((1,1),(1,1),(0,0)),mode='edge'); L=(q[2:,1:-1]+q[:-2,1:-1]+q[1:-1,2:]+q[1:-1,:-2])/4; H=G+k*(L-G); 
        for s in (0,-1): r=np.pad(G[s],((1,1),(0,0)),mode='edge'); H[s]=G[s]+k*.7*((r[2:]+r[:-2])/2-G[s]); r=np.pad(G[:,s],((1,1),(0,0)),mode='edge'); H[:,s]=G[:,s]+k*.7*((r[2:]+r[:-2])/2-G[:,s])
        G=H
    return G
G=glads(G,7,.6)
from scipy.ndimage import zoom as zm
G=np.stack([zm(G[...,i],((2*nv+1)/(nv+1),(2*nu+1)/(nu+1)),order=3,grid_mode=False) for i in range(3)],-1); nu*=2; nv*=2; P=G.reshape(-1,3)
for _ in range(3): d=lijf(P); P=P+gr(P)*np.maximum(.004-d,0)[:,None]
Q=np.array([[idx(j,i),idx(j,i+1),idx(j+1,i+1),idx(j+1,i)] for j in range(nv) for i in range(nu)]); np.savez(sys.argv[1],v=P,f=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]]),nu=nu,nv=nv,bv=bv,bf=bf)
np.savez('/tmp/mk.npz',v=np.concatenate([P,bv]),f=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]],bf+len(P)]))
