"""Een gevallen kledingstuk nog eens laten vallen terwijl de mens gaat zitten of hurken: python houding.py <stuk.npz van snit.py> <lijf.npz> <botten.json> <zit|hurk> <stuk.json van stuk.py>
botten.json = de standen van de botten uit het spel, in 13 stappen van staan naar zitten of hurken (kern/hulp/beest/botten.mjs).
Wat de stof dan anders ligt dan wat de botten er zelf van maken, komt als verschil in het bestand van het stuk: 'zit' of 'hurk', plaats en richting per punt. snit.js mengt het erbij volgens hoe ver de heupen gebogen zijn.
Enkel voor wat los hangt: zitten = deken, dekenrok, overgooi, kiel-kort; hurken = zeilhoek, vest, overgooi. Broeken NIET: die zakken bij het hurken van de heupen, daar volstaan de botten."""
import bpy,sys,json,base64,time,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
NPZ,LIJF,BOTTEN,WAT,UIT=sys.argv[1:6]; a=np.load(NPZ); NAAM=str(a['naam']); Z=np.load(LIJF); LP,LF,GW=Z['P'].astype(float),Z['F'],Z['GW'].astype(float); GW/=GW.sum(1,keepdims=True)
V,Q,F,vast=a['v'].astype(float),a['q'],a['f'],a['vast']; LAP='uv' in a.files; J=json.load(open(UIT)); A=lambda *q: np.array(q,float); nrm=lambda v: v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
R=[np.array(x['m']).reshape(-1,3,4) for x in json.load(open(BOTTEN))[{'zit':'antozitten7','hurk':'dumehurken7'}[WAT]]]
lbs=lambda M,G,P: np.einsum('vij,vj->vi',(X:=np.einsum('vb,bij->vij',G,M))[:,:,:3],P)+X[:,:,3]
# maat en plaats van de speler eruit: het bekken van de eerste stand valt samen met het lijf in rust
bk=np.argmin(np.linalg.norm(LP-A(.02,1.0,.1),axis=1)); s=np.cbrt(np.linalg.det(R[0][0][:,:3])); q0=lbs(R[0],GW[bk:bk+1],LP[bk:bk+1])[0]/s; t=LP[bk]-q0; R=[np.concatenate([m[:,:,:3]/s,(m[:,:,3]/s+t)[:,:,None]],2) for m in R]
# gewichten van de stof: van het stuk in het spel
b=lambda k,d: np.frombuffer(base64.b64decode(J[k]),d); JP=b('P','<i2').reshape(-1,3)*J['m']/32767; JB=b('B',np.uint8).reshape(-1,4); JW=b('W',np.uint8).reshape(-1,4)/255; JC=b('c',np.uint8); JN=b('N',np.int8).reshape(-1,3)/127
JG=np.zeros((len(JP),GW.shape[1])); ql=np.where(JC==14,.40*(lambda x:x*x*(3-2*x))(np.clip((.5-JP[:,1])/.28,0,1)),0)
for i in range(4):
    k=np.arange(len(JP)); bi=JB[:,i].astype(int); m=(JC==14)&(bi>9.5); np.add.at(JG,(k,bi),JW[:,i]*np.where(m,1-ql,1)); np.add.at(JG,(k[m],bi[m]+1),(JW[:,i]*ql)[m])
JG/=JG.sum(1,keepdims=True); d,j=cKDTree(JP).query(V,k=3); g=1/(d+1e-4); g/=g.sum(1,keepdims=True); CG=(JG[j]*g[:,:,None]).sum(1)
lijven=[LP]+[lbs(m,GW,LP) for m in R]; doeken=[V]+[lbs(m,CG,V) for m in R]; FR=[1]+list(np.linspace(14,52,len(R)).astype(int)); STAP=150 if LAP else 84
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.preferences.edit.keyframe_new_interpolation_type='LINEAR'; sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=STAP; sc.render.fps=24
B_=lambda P: np.stack([P[:,0],-P[:,2],P[:,1]],1); terug=lambda q: np.stack([q[:,0],q[:,2],-q[:,1]],1).astype(float)
def obj(naam,P,Fq): me=bpy.data.meshes.new(naam); me.from_pydata(B_(P).tolist(),[],Fq.tolist()); o=bpy.data.objects.new(naam,me); sc.collection.objects.link(o); return o
def reeks(o,L):
    o.shape_key_add(name='Basis')
    for i,P in enumerate(L[1:],1):
        k=o.shape_key_add(name=f's{i}'); k.data.foreach_set('co',B_(P).astype(np.float32).ravel()); k.value=0; k.keyframe_insert('value',frame=int(FR[i-1])); k.value=1; k.keyframe_insert('value',frame=int(FR[i]))
        if i+1<len(L): k.value=0; k.keyframe_insert('value',frame=int(FR[i+1]))
import mens_in as M
hd=GW[:,[i for i,b_ in enumerate(M.BOT) if b_[:4]=='hand' or b_[0]=='v' and b_[1].isdigit() or (NAAM!='kiel-kort' and b_ in('armL2','armR2'))]].sum(1); LFv=LF[(hd[LF].max(1)<.4)&(LP[LF][:,:,1].min(1)<1.50)]   # handen tellen niet mee: anders blijft de stof erachter haken
L=obj('lijf',LP,LFv); reeks(L,lijven); L.modifiers.new('c','COLLISION'); dik=.018 if NAAM=='deken' else .010 if LAP else .006  # onder de deken zit nog een rok; L.collision.thickness_outer=dik; L.collision.cloth_friction=6
if WAT=='zit':   # iets om op te zitten
    E=lijven[-1]; k=(LP[:,1]>.70)&(LP[:,1]<1.0)&(np.abs(LP[:,2])<.2); y=E[k,1].min()-.004; x=E[k,0].min(); c=E[k].mean(0); bx,zz=(x-.22,x+.24),(c[2]-.38,c[2]+.38); K=np.array([[p,q,r] for p in bx for q in (y-.5,y) for r in zz]); st=obj('steen',K,np.array([[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])); st.modifiers.new('c','COLLISION'); st.collision.thickness_outer=.004; st.collision.cloth_friction=15
    kf=[(1,-1.2),(30,-1.2),(50,0)]
    for f_,h in kf: st.location=(0,0,h); st.keyframe_insert('location',frame=f_)
if WAT=='zit' and NAAM=='deken':   # wrijving werkt hier nauwelijks: een ronde staaf duwt de deken in de schoot en blijft daar, zoals ze anders vanzelf zou blijven liggen
    dij=(LP[:,1]>.60)&(LP[:,1]<.88)&(np.abs(LP[:,2])<.22); ho=E[dij,1].max(); kx=E[dij,0].max(); h=np.linspace(0,2*np.pi,20,endpoint=False); zz=np.linspace(-.45,.45,12); K=np.array([[np.cos(a_)*.05,np.sin(a_)*.05,z_] for z_ in zz for a_ in h]); f4=np.array([[i*20+j,i*20+(j+1)%20,i*20+20+(j+1)%20,i*20+20+j] for i in range(11) for j in range(20)]); sf=obj('staaf',K,f4); sf.modifiers.new('c','COLLISION'); sf.collision.thickness_outer=.01; sf.collision.cloth_friction=0; yb=c[0]+.21; print('schoot',ho,kx,yb)
    for f_,x_,y_ in((1,1.2,1.6),(52,1.2,1.6),(62,kx+.02,ho+.42),(92,yb,ho+.085),(STAP,yb,ho+.085)): sf.location=(x_,0,y_); sf.keyframe_insert('location',frame=f_)
T=obj('stof',V,Q); reeks(T,doeken); n=len(V)
if LAP: sk=T.shape_key_add(name='plat'); u=a['uv']; u=u[:,::-1] if NAAM=='dekenrok' else u; sk.data.foreach_set('co',B_(np.stack([u[:,0],u[:,1],0*u[:,0]],1)).astype(np.float32).ravel()); sk.value=0
if NAAM.startswith('broek'): vast=vast|(V[:,1]>.985)
if NAAM=='vest': vast=vast|(a['rand']&(V[:,1]>1.30))
vg=T.vertex_groups.new(name='vast'); [vg.add([int(i)],1.,'REPLACE') for i in np.where(vast)[0]]
ST={'zeilhoek':1.2,'deken':.5,'dekenrok':.7,'vest':1.2,'jurk':.3,'kiel-kort':.2,'broek-kuit':.2}.get(NAAM,.1)
c=T.modifiers.new('cloth','CLOTH'); e=c.settings; e.quality=5; e.mass=.35; e.air_damping=1.; e.tension_stiffness=e.compression_stiffness=35; e.shear_stiffness=10; e.bending_model='ANGULAR'; e.bending_stiffness=ST; e.bending_damping=.6; e.tension_damping=e.compression_damping=8; e.vertex_group_mass='vast' if vast.any() else ''
if LAP: e.rest_shape_key=sk
e.use_dynamic_mesh=False; k=c.collision_settings; k.collision_quality=4; k.distance_min=.004; k.use_self_collision=False; c.point_cache.frame_start=1; c.point_cache.frame_end=STAP; t0=time.time()
for fr in range(1,STAP+1): sc.frame_set(fr)
ev=T.evaluated_get(bpy.context.evaluated_depsgraph_get()); q=np.zeros(n*3,np.float32); ev.data.vertices.foreach_get('co',q); S=terug(q.reshape(-1,3))
# naar de punten van het stuk in het spel, en terug naar de rust van de botten
def norm(P): m=np.zeros_like(P); f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(m,F[:,i],f) for i in range(3)]; return nrm(m)
from scipy.sparse import coo_matrix
e_=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); eu=np.unique(e_,axis=0); SM=coo_matrix((np.ones(2*len(eu)),(np.r_[eu[:,0],eu[:,1]],np.r_[eu[:,1],eu[:,0]])),(n,n)).tocsr(); gd=np.asarray(SM.sum(1)).ravel()[:,None]; S0=S.copy()
for _ in range(2): S=S+.35*((SM@S)/gd-S)
# randen glad, zonder te krimpen; de rijen ernaast volgen
_,ec=np.unique(e_,axis=0,return_counts=True); rb=eu[ec==1]; RM=coo_matrix((np.ones(2*len(rb)),(np.r_[rb[:,0],rb[:,1]],np.r_[rb[:,1],rb[:,0]])),(n,n)).tocsr(); r_=np.asarray(RM.sum(1)).ravel()==2; S2=S.copy()
for i in range(60): S2[r_]+=(.5 if i%2==0 else -.515)*((RM@S2)[r_]/2-S2[r_])
D0=S2-S; W0=D0.copy()
for _ in range(5): W0=(SM@W0)/gd; W0[r_]=D0[r_]
S=S+W0; print('rand mm',np.percentile(np.linalg.norm(D0[r_],axis=1)*1000,[50,95]).round(1))
N0,N1=norm(V),norm(S); H=BVHTree.FromPolygons(V.tolist(),F.tolist()); D=np.zeros_like(JP); DN=np.zeros_like(JP); X=np.einsum('vb,bij->vij',JG,R[-1])
for i,p in enumerate(JP):
    loc,_,j,_=H.find_nearest(Vector(p)); f=F[j]; loc=np.array(loc); w=np.linalg.lstsq(np.vstack([V[f].T,[1,1,1]]),np.append(loc,1),rcond=None)[0]; w=np.clip(w,0,1); w/=w.sum(); u=V[f[1]]-V[f[0]]; u=u/np.linalg.norm(u); m=nrm(w@N0[f]); u2=np.cross(m,u); o=p-loc; u1=S[f[1]]-S[f[0]]; u1=u1/np.linalg.norm(u1); m1=nrm(w@N1[f]); v2=np.cross(m1,u1)
    doel=w@S[f]+m1*(o@m)+u1*(o@u)+v2*(o@u2); no=m1*(JN[i]@m)+u1*(JN[i]@u)+v2*(JN[i]@u2); I=np.linalg.inv(X[i][:,:3]); D[i]=I@(doel-X[i][:,3])-p; DN[i]=nrm(X[i][:,:3].T@no)-JN[i]
print(NAAM,WAT,'verschil cm',np.percentile(np.linalg.norm(D,axis=1)*100,[50,90,99,100]).round(1),round(time.time()-t0),'s'); np.savez(NPZ.replace('.npz',f'-{WAT}.npz'),v=S,f=F,lv=lijven[-1],lf=LF)
l=np.linalg.norm(D,axis=1); D*=np.minimum(1,.45/np.maximum(l,1e-6))[:,None]; mx=np.abs(D).max(); b64=lambda x: base64.b64encode(np.ascontiguousarray(x).tobytes()).decode(); import fcntl
with open(UIT,'r+') as h: fcntl.flock(h,fcntl.LOCK_EX); J=json.load(h); J[WAT]={'m':float(mx),'d':b64(np.round(D/mx*32767).astype('<i2')),'n':b64(np.round(np.clip(DN/2,-1,1)*127).astype(np.int8))}; h.seek(0); h.truncate(); json.dump(J,h)
