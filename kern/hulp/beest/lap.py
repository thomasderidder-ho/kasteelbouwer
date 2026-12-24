"""python lap.py uit.npz : laat een tuniek vallen op het lijf (afstandsveld), met een gordel. Stof = punten met vaste onderlinge afstand; zwaartekracht, plooiweerstand, wrijving."""
import bpy,sys,numpy as np
from vorm import *
from mens_in import *
from skimage.measure import marching_cubes
from scipy.sparse import coo_matrix
fx=J['fix']; terug=lambda n,p: np.linalg.solve(np.array(fx[n]['r']).reshape(3,3),A(*p)-A(*fx[n]['t']))
ARM={k:[terug(f'arm{k}1',(0,1.358,z*.17)),terug(f'arm{k}2',(0,1.068,z*.17)),terug(f'arm{k}2',(.004,.813,z*.17))] for k,z in(('L',-1),('R',1))}; print({k:np.round(v,3).tolist() for k,v in ARM.items()})
S_,E_,P_=ARM['R']
half=lambda P: np.concatenate([P[...,:2],np.abs(P[...,2:])],-1)
def lijf(P):   # enkel om de stof tegen te houden
    P=half(P); d=lid(P,(.030,.93,0),(.036,1.10,0),(.104,.122),(.104,.122)); d=smin(d,lid(P,(.034,1.10,0),(.018,1.27,0),(.104,.124),(.112,.150)),.06); d=smin(d,ei(P,(.005,.86,0),(.125,.12,.165)),.06)
    d=smin(d,lid(P,(-.015,1.385,.03),(-.006,1.350,.165),(.048,.048),(.050,.050)),.05); d=smin(d,lid(P,(-.018,1.36,0),(0,1.50,0),(.060,.060),(.054,.054)),.03)
    d=smin(d,lid(P,S_,E_,(.050,.050),(.041,.041)),.03); d=smin(d,lid(P,E_,P_,(.041,.041),(.029,.029)),.02); d=np.minimum(d,lid(P,P_,P_+(P_-E_)*.35,(.040,.040),(.040,.040))); d=smin(d,lid(P,(0,.86,.088),(.012,.475,.088),(.086,.086),(.056,.056)),.03); return np.minimum(d,lid(P,(.012,.475,.088),(-.012,.08,.088),(.056,.056),(.036,.036)))
def patroon(P):
    P=half(P); d=lid(P,(.022,1.02,0),(.012,1.31,0),(.155,.172),(.142,.186)); d=smin(d,lid(P,(.018,1.02,0),(.012,.47,0),(.155,.172),(.245,.272)),.05); d=smin(d,lid(P,(-.012,1.375,.04),(-.004,1.352,.17),(.060,.060),(.070,.070)),.05); d=smin(d,lid(P,S_,E_,(.072,.072),(.057,.057)),.05); return smin(d,lid(P,E_,P_+(P_-E_)*.2,(.057,.057),(.041,.041)),.03)
cel=.008; ax=[np.arange(-.36,.40,cel),np.arange(.36,1.50,cel),np.arange(-.66,.66,cel)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1); D=patroon(G); D[[0,-1]]=.05; D[:,[0,-1]]=.05; D[:,:,[0,-1]]=.05; v,f,_,_=marching_cubes(D,0,spacing=(cel,)*3); v+=A(ax[0][0],ax[1][0],ax[2][0])
bpy.ops.wm.read_factory_settings(use_empty=True); me=bpy.data.meshes.new('m'); me.from_pydata(v.tolist(),[],f.tolist()); o=bpy.data.objects.new('o',me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); me.remesh_voxel_size=float(sys.argv[2]) if len(sys.argv)>2 else .0105; bpy.ops.object.voxel_remesh(); me=o.data
V=np.zeros(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3).astype(float); Q=np.array([p.vertices[:] for p in me.polygons]); print('vierkanten',len(Q))
# openingen: hals, zoom, polsen
u=nrm(P_-E_); m=half(V)
weg=(m[:,1]<.49)|(((m-(P_-u*.012))@u>0)&(m[:,2]>.35))|((np.hypot((m[:,0]-.022)/1.15,m[:,2])<.072)&(m[:,1]>1.36))|((np.abs(m[:,2])<.012)&(m[:,0]>.03)&(m[:,1]>1.335))
Q=Q[~weg[Q].any(1)]; g=np.unique(Q); r=-np.ones(len(V),int); r[g]=np.arange(len(g)); V=V[g]; Q=r[Q]; F=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]]); n=len(V)
E=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]); E.sort(1); E=np.unique(E,axis=0); X=np.concatenate([Q[:,[0,2]],Q[:,[1,3]]])

# nette randen: zoom, polsen, hals en split liggen precies op de snijlijn
_e=np.sort(np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]),1); _u,_c=np.unique(_e,axis=0,return_counts=True); rb=np.zeros(n,bool); rb[_u[_c==1].ravel()]=True; mm=half(V); z=np.where(V[:,2]<0,-1.,1.); zo=rb&(mm[:,1]<.53); V[zo,1]=.488; po=rb&(mm[:,2]>.35)&(mm[:,1]>.8); dd=((mm-(P_-u*.012))@u); mm[po]-=u*dd[po][:,None]; V[po]=mm[po]*np.stack([1+0*z[po],1+0*z[po],z[po]],1)
sp=rb&(np.abs(V[:,2])<.030)&(V[:,0]>.03)&(V[:,1]>1.31); V[sp,2]=np.sign(V[sp,2])*.006; ne=rb&(V[:,1]>1.37)&(~sp)&(np.abs(V[:,2])<.12); q_=(V[ne][:,[0,2]]-A(.022,0))/A(1.15,1); r_=np.linalg.norm(q_,axis=1); t_=q_/r_[:,None]*.074*A(1.15,1)+A(.022,0); V[ne,0]=t_[:,0]; V[ne,2]=t_[:,1]
# rustvorm: de stof zoals ze gesneden is. Mouw langer dan de arm (schuift op), lijf langer (bloest over de gordel), rok wijder (valt in plooien)
STAP=int(sys.argv[3]) if len(sys.argv)>3 else 150
def snit(P):
    s_=np.sign(P[:,2:3]); m=half(P); mouw=glad(.20,.27,m[:,2]); u1=nrm(E_-S_); t1=np.clip((m-S_)@u1,0,None); la=np.linalg.norm(E_-S_); t2=np.clip((m-E_)@u,0,None); R_=m.copy()
    R_+=mouw[:,None]*(u1*(np.minimum(t1,la)*.10)[:,None]+u*(t2*.42)[:,None]); h=np.clip(m[:,1]-1.0,0,.26); R_[:,1]+=h*.17; g=np.clip(1.0-m[:,1],0,None); w=1+.30*glad(0,.10,g)+.35*g; R_[:,0]=np.where(m[:,1]<1.0,.02+(m[:,0]-.02)*w,R_[:,0]); R_[:,2]=np.where(m[:,1]<1.0,m[:,2]*w,R_[:,2]); b=1+.07*glad(1.0,1.06,m[:,1])*(1-glad(1.2,1.32,m[:,1]))*(1-mouw); R_[:,0]=.02+(R_[:,0]-.02)*b; R_[:,2]*=b; R_[:,2:]*=s_; return R_
B_=lambda P: np.stack([P[:,0],-P[:,2],P[:,1]],1)   # naar Blender (z omhoog)
RAND=rb; hals=RAND&(V[:,1]>1.36)&(np.abs(V[:,2])<.12); band=np.abs(V[:,1]-1.005)<.012; band&=np.abs(V[:,2])<.30
bpy.ops.object.select_all(action='DESELECT'); sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=STAP; sc.render.fps=24
def obj(naam,P,Fq): me=bpy.data.meshes.new(naam); me.from_pydata(B_(P).tolist(),[],Fq.tolist()); o=bpy.data.objects.new(naam,me); sc.collection.objects.link(o); return o
g2=.012; bx=[np.arange(-.30,.42,g2),np.arange(-.02,1.62,g2),np.arange(-.72,.72,g2)]; SD=lijf(np.stack(np.meshgrid(*bx,indexing='ij'),-1)); SD[[0,-1]]=.05; SD[:,[0,-1]]=.05; SD[:,:,[0,-1]]=.05; bv,bf,_,_=marching_cubes(SD,0,spacing=(g2,)*3); bv+=A(bx[0][0],bx[1][0],bx[2][0]); L=obj('lijf',bv,bf); L.modifiers.new('c','COLLISION'); L.collision.thickness_outer=.004; L.collision.cloth_friction=12
T=obj('stof',V,Q); T.shape_key_add(name='Basis'); r_=T.shape_key_add(name='snit'); r_.data.foreach_set('co',B_(snit(V)).ravel()); r_.value=0
doel=V.copy(); m_=A(.032,0,0); q=(doel[band]-m_)*A(1/.116,0,1/.135); rr=np.linalg.norm(q,axis=1); doel[band]=m_*A(1,0,1)+(doel[band]-m_)*np.stack([1/rr,1+0*rr,1/rr],1)+A(0,0,0)
HP=doel[hals]; gr=lambda P,e=.002: nrm(np.stack([lijf(P+A(*d)*e)-lijf(P-A(*d)*e) for d in np.eye(3)],-1)); doel[hals]=HP-gr(HP)*np.maximum(lijf(HP)-.007,0)[:,None]*.9
k_=T.shape_key_add(name='gordel'); k_.data.foreach_set('co',B_(doel).ravel()); k_.value=0; k_.keyframe_insert('value',frame=1); k_.value=1; k_.keyframe_insert('value',frame=28)
vg=T.vertex_groups.new(name='vast'); [vg.add([int(i)],1.,'REPLACE') for i in np.where(band|hals)[0]]
c=T.modifiers.new('cloth','CLOTH'); s_=c.settings; s_.quality=7; s_.mass=.25; s_.air_damping=2.; s_.tension_stiffness=s_.compression_stiffness=40; s_.shear_stiffness=8; s_.bending_model='ANGULAR'; s_.bending_stiffness=.06; s_.bending_damping=.5; s_.tension_damping=s_.compression_damping=8; s_.vertex_group_mass='vast'; s_.rest_shape_key=r_; s_.use_dynamic_mesh=False
k=c.collision_settings; k.collision_quality=3; k.distance_min=.004; k.use_self_collision=False; k.self_distance_min=.0035; c.point_cache.frame_start=1; c.point_cache.frame_end=STAP
import time; t0=time.time(); V=V+0; P=V
for fr in range(1,STAP+1):
    sc.frame_set(fr)
    if fr%30==0: ev=T.evaluated_get(bpy.context.evaluated_depsgraph_get()); q=np.zeros(n*3,np.float32); ev.data.vertices.foreach_get('co',q); q=q.reshape(-1,3); P1=np.stack([q[:,0],q[:,2],-q[:,1]],1).astype(float); print(fr,round(time.time()-t0),'s verplaatsing',np.linalg.norm(P1-P,axis=1).mean().round(4),P1[:,1].min().round(3),flush=True); P=P1; np.savez(sys.argv[1],v=P,f=F,q=Q,v0=V)
np.savez(sys.argv[1],v=P,f=F,q=Q,v0=V)
S=coo_matrix((np.ones(2*len(E)),(np.concatenate([E[:,0],E[:,1]]),np.concatenate([E[:,1],E[:,0]]))),(n,n)).tocsr(); gd=np.asarray(S.sum(1)); vr=~(RAND)
for _ in range(3): L_=S@P/gd; P[vr]+=.35*(L_-P)[vr]
# de zoom zelf: enkel gladstrijken langs de rand
R1=coo_matrix((np.ones(2),([0,0],[0,0])),(n,n)).tocsr(); re=E[RAND[E].all(1)]; S2=coo_matrix((np.ones(2*len(re)),(np.concatenate([re[:,0],re[:,1]]),np.concatenate([re[:,1],re[:,0]]))),(n,n)).tocsr(); g3=np.maximum(np.asarray(S2.sum(1)),1); rr=RAND&(g3[:,0]>1)
for _ in range(4): L_=S2@P/g3; P[rr]+=.5*(L_-P)[rr]
np.savez(sys.argv[1],v=P,f=F,q=Q,v0=V); print(P.min(0),P.max(0),n)
