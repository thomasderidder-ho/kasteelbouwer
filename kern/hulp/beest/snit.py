"""Een kledingstuk uit de garderobe van de vissers als echte stof laten vallen op het hele lijf: python snit.py <stuk> <lijf.npz van torso.py> uit.npz [stappen]
Elk stuk heeft een patroon (een ruime vorm rond het lijf), openingen, een snit (hoeveel stof er meer is dan de vorm toont) en plekken die vastliggen: de band om het middel, een punt van de zoom die in de band steekt.
Daarna maakt stuk.py er het bestand voor het spel van."""
import bpy,sys,time,numpy as np
from vorm import *
from skimage.measure import marching_cubes
from scipy.sparse import coo_matrix
from scipy.spatial import cKDTree
NAAM,LIJF,UIT=sys.argv[1:4]; STAP=int(sys.argv[4]) if len(sys.argv)>4 else 130; Z=np.load(LIJF); LP,LF=Z['P'].astype(float),Z['F']
S_,E_,P_=A(0,1.358,.17),A(-.002,1.139,.361),A(.182,1.019,.489); half=lambda P: np.concatenate([P[...,:2],np.abs(P[...,2:])],-1)
MID=A(.022,0,0); u_=nrm(P_-E_)
def romp(P,b,o,yo,r2=None):   # b = (diep, breed) halve maat bij de borst, o = onderaan
    P=half(P); d=lid(P,(.016,1.10,0),(.010,1.30,0),b,(b[0]*.94,b[1]*1.06)); d=smin(d,lid(P,(.018,1.10,0),(.014,yo,0),b,o),.05); return smin(d,lid(P,(-.012,1.375,.04),(-.004,1.352,.17),(.060,.060),(.070,.070)),.05)
def mouw(P,d,ra,rb,rc,eind): P=half(P); d=smin(d,lid(P,S_,E_,(ra,ra),(rb,rb)),.05); return smin(d,lid(P,E_,E_+u_*(eind+.05),(rb,rb),(rc,rc)),.03)
hals=lambda m,r,zak=0: (np.hypot((m[:,0]-.022)/1.15,m[:,2])<r)&(m[:,1]>1.36-zak*(m[:,0]>.02))
langs=lambda m: (m-E_)@u_   # hoe ver voorbij de elleboog
STUK={}
# korte linnen broek van Anto: ruim om de dij, een koordje om het middel
STUK['broek-kort']=dict(vorm=lambda P:smin(lid(half(P),(.010,1.04,0),(.004,.86,0),(.128,.160),(.128,.185)),lid(half(P),(.002,.90,.075),(.014,.44,.112),(.112,.100),(.098,.092)),.035),weg=lambda m:(m[:,1]>1.012)|(m[:,1]<.555),snit=lambda R,m:(1+.22*glad(.86,1.0,m[:,1])[:,None],.02),band=1.003,stijf=.05)
# broek van zeildoek, door Carlu zelf genaaid: heel wijd, stug, onderaan dichtgebonden
STUK['broek-wijd']=dict(vorm=lambda P:smin(lid(half(P),(.010,1.05,0),(.004,.84,0),(.140,.170),(.150,.205)),lid(half(P),(.002,.88,.085),(.0,.06,.118),(.135,.112),(.125,.105)),.04),weg=lambda m:(m[:,1]>1.03)|(m[:,1]<.105),snit=lambda R,m:(1+.18*glad(.86,1.0,m[:,1])[:,None],.10),band=1.018,enkel=.118,stijf=.9)
# het hemd van de schipper, looibruin en te nauw: los over de broek tot halverwege de dij
STUK['hemd']=dict(vorm=lambda P:mouw(P,romp(P,(.138,.168),(.150,.196),.60),.068,.056,.050,.16),weg=lambda m:(m[:,1]<.735)|hals(m,.074)|((langs(m)>.155)&(m[:,2]>.35)),weg2=lambda V:((V[:,2]<-.13)&(np.abs(V[:,0]-.012)<.0075)&(V[:,1]<1.14))|((V[:,2]>.13)&(np.abs(V[:,0]-.012)<.0075)&(V[:,1]<.86))|((np.abs(V[:,2])<.008)&(V[:,0]>.03)&(V[:,1]>1.29)),snit=lambda R,m:(1+.04*glad(1.2,.8,m[:,1])[:,None],.02),stijf=.06)
# een kinderhemd: recht, tot op de knie, met een split opzij
STUK['kiel']=dict(vorm=lambda P:mouw(P,romp(P,(.146,.178),(.182,.225),.36),.074,.064,.056,.15),weg=lambda m:(m[:,1]<.515)|hals(m,.080)|((langs(m)>.150)&(m[:,2]>.35)),weg2=lambda V:((np.abs(V[:,2])>.13)&(np.abs(V[:,0]-.012)<.0075)&(V[:,1]<.66))|((np.abs(V[:,2])<.008)&(V[:,0]>.03)&(V[:,1]>1.30)),snit=lambda R,m:(1+.10*glad(1.2,.6,m[:,1])[:,None],.02),stijf=.12)
# een mannenhemd op een jongen: het stuk zelf is enorm, een touw houdt het op
STUK['hemd-groot']=dict(vorm=lambda P:mouw(P,romp(P,(.178,.215),(.215,.262),.30),.092,.086,.082,.10),weg=lambda m:(m[:,1]<.45)|hals(m,.096,.02)|((langs(m)>.085)&(m[:,2]>.35)),weg2=lambda V:(np.abs(V[:,2])<.008)&(V[:,0]>.03)&(V[:,1]>1.25),snit=lambda R,m:(1+.16*glad(1.25,1.0,m[:,1])[:,None],.10),band=1.0,op=[((.17,.47,.17),(.150,.965,.105))],stijf=.35)
# geteerde jas: stug, open vooraan, over niets heen dan huid
STUK['jas']=dict(vorm=lambda P:mouw(P,romp(P,(.160,.196),(.185,.232),.66),.086,.078,.066,.20),weg=lambda m:(m[:,1]<.80)|hals(m,.084)|((langs(m)>.195)&(m[:,2]>.35)),weg2=lambda V:(V[:,0]>.02)&(np.abs(V[:,2]+.004)<.012+.030*glad(1.15,1.38,V[:,1])),snit=lambda R,m:(1+.02*m[:,:1],.0),dik=.014,stijf=2.5)
# vest uit een oude matras (tijk): zonder mouwen, open vooraan
STUK['vest']=dict(vorm=lambda P:romp(P,(.146,.170),(.162,.194),.80),weg=lambda m:(m[:,1]<.905)|hals(m,.086)|((m[:,2]>.156)&(m[:,1]>1.205)),weg2=lambda V:(V[:,0]>.02)&(np.abs(V[:,2])<.010+.018*glad(1.15,1.38,V[:,1])),snit=lambda R,m:(1+0*m[:,:1],.0),dik=.013,stijf=1.6)
# het lijfje van Ghita's moeder: nauw, zonder mouwen, vooraan geregen
STUK['lijfje']=dict(vorm=lambda P:romp(P,(.136,.165),(.142,.176),.86),weg=lambda m:(m[:,1]<.955)|hals(m,.098,.05)|((m[:,2]>.150)&(m[:,1]>1.19)),weg2=lambda V:(V[:,0]>.02)&(np.abs(V[:,2])<.010),snit=lambda R,m:(1-.03*glad(1.2,1.0,m[:,1])[:,None],.0),dik=.013,stijf=.5)
# wollen jurk zonder mouwen over het linnen hemd; jurk-op = dezelfde jurk, vooraan opgeschort in de gordel
_j=dict(vorm=lambda P:romp(P,(.150,.180),(.255,.285),.10),weg=lambda m:(m[:,1]<.215)|hals(m,.092,.03)|((m[:,2]>.154)&(m[:,1]>1.18)),snit=lambda R,m:(1+(.10*glad(1.12,1.0,m[:,1])+.24*glad(1.0,.88,m[:,1])+.10*glad(.9,.3,m[:,1]))[:,None],.06),band=1.004,dik=.012,stijf=.30)
STUK['jurk']=_j; STUK['jurk-op']={**_j,'op':[((.20,.23,.20),(.135,.955,.120))]}   # één hoek: zo valt de rest schuin tot onder de knie
# halflange broek van Carlu: recht, twee rechte pijpen tot halverwege de kuit
STUK['broek-kuit']=dict(vorm=lambda P:smin(lid(half(P),(.010,1.05,0),(.004,.84,0),(.132,.162),(.140,.192)),lid(half(P),(.002,.88,.088),(.0,.20,.118),(.124,.094),(.108,.080)),.03),weg=lambda m:(m[:,1]>1.018)|(m[:,1]<.305),snit=lambda R,m:(1+.18*glad(.86,1.0,m[:,1])[:,None],.03),band=1.006,stijf=.25)
# kinderhemd tot halverwege de dij, met een touw om het middel
STUK['kiel-kort']=dict(vorm=lambda P:mouw(P,romp(P,(.150,.182),(.180,.220),.52),.074,.066,.060,.16),weg=lambda m:(m[:,1]<.680)|hals(m,.080)|((langs(m)>.150)&(m[:,2]>.35)),weg2=lambda V:((np.abs(V[:,2])>.13)&(np.abs(V[:,0]-.012)<.0075)&(V[:,1]<.76))|((np.abs(V[:,2])<.008)&(V[:,0]>.03)&(V[:,1]>1.335)),snit=lambda R,m:(1+.08*glad(1.2,.7,m[:,1])[:,None],.05),band=1.0,stijf=.45)
# ---- rechte lappen: niet versneden, enkel gevouwen, gewikkeld of met een gleuf voor het hoofd (keuze van Thomas, 26-12-2026). u = dwars, v = van voor (+) naar achter (-), in meter op het platte doek
def overhoofd(u,v,r=.17,xo=-.02):   # begin: over schouders en armen gelegd, voor en achter recht naar beneden
    a=np.abs(u); z=np.where(a<.18,a,.18+(a-.18)*.68); y=np.where(a<.18,1.462-.10*a,1.444-(a-.18)*.733); w=np.abs(v); b=r*np.pi/2; h=np.minimum(w/r,np.pi/2); return np.stack([xo+np.sign(v)*r*np.sin(h),y-r+r*np.cos(h)-np.maximum(w-b,0),np.sign(u)*z],1)
def gleuf(u,v,voor,br=.095): return ((u/br)**2+((v+.022)/.078)**2<1)|((np.abs(u)<.008+.05*np.clip(1-(v-.04)/.10,0,1)*(v>.03))&(v>0)&(v<voor))
def rond(u,v,yb=1.0): h=-.75+u/1.16*2*np.pi*1.20; t=u/1.16; k=1+.10*t; return np.stack([.022+np.cos(h)*(.165+.10*v)*k,yb-v,np.sin(h)*(.190+.10*v)*k],1),h,t
STUK['deken']=dict(doek=(.3875,1.03,-1.03),weg=lambda u,v:gleuf(u,v,.19),zet=overhoofd,uv=lambda u,v:np.stack([u,v],1),dik=.020,stijf=.55)
STUK['overgooi']=dict(doek=(.235,.60,-.62),weg=lambda u,v:gleuf(u,v,.15),zet=overhoofd,uv=lambda u,v:np.stack([u,v],1),dik=.008,stijf=.10)
_H=A((.47,-.02),(-.14,.84),(-.47,.10),(.05,-1.06)); STUK['zeilhoek']=dict(doek=(.4875,.8475,-1.0775),weg=lambda u,v:gleuf(u,v,.13)|(v>.775)|(v<-1.0)|(np.abs(u)>.44)|np.any([(b[0]-a[0])*(v-a[1])-(b[1]-a[1])*(u-a[0])<0 for a,b in zip(_H,np.roll(_H,-1,0))],0),zet=overhoofd,uv=lambda u,v:np.stack([u,v],1),dik=.018,stijf=1.6)
STUK['dekenrok']=dict(doek=(None,1.16,.54),weg=lambda u,v:v<-9,zet=lambda u,v:rond(u,v)[0],uv=lambda u,v:np.stack([v,u],1),dik=.012,stijf=1.1)
K=STUK[NAAM]; LAP='doek' in K
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
if LAP:   # een plat raster, uitgesneden, met rechte randen
    cel=.0125; b,p,q=K['doek']; us=np.arange(-b,b+1e-6,cel) if b else np.arange(0,p+1e-6,cel); vs=np.arange(q,p+1e-6,cel) if b else np.arange(0,q+1e-6,cel); nu,nv=len(us),len(vs); Pu,Pv=[x.ravel() for x in np.meshgrid(us,vs,indexing='ij')]; i=np.arange(nu*nv).reshape(nu,nv); QD=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4); QD=QD[~K['weg'](Pu,Pv)[QD].any(1)]
else:
    cel=.008; ax=[np.arange(-.40,.44,cel),np.arange(-.02,1.52,cel),np.arange(-.66,.66,cel)]; D=K['vorm'](np.stack(np.meshgrid(*ax,indexing='ij'),-1)); D[[0,-1]]=.05; D[:,[0,-1]]=.05; D[:,:,[0,-1]]=.05; v,f,_,_=marching_cubes(D,0,spacing=(cel,)*3); v+=A(ax[0][0],ax[1][0],ax[2][0])
    me=bpy.data.meshes.new('m'); me.from_pydata(v.tolist(),[],f.tolist()); o=bpy.data.objects.new('o',me); sc.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); me.remesh_voxel_size=.0112 if 'jurk' in NAAM or NAAM in('hemd-groot','broek-wijd') else .0100; bpy.ops.object.voxel_remesh(); me=o.data
    V=np.zeros(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3).astype(float); Q=np.array([p.vertices[:] for p in me.polygons]); weg=K['weg'](half(V))
    if 'weg2' in K: weg|=K['weg2'](V)
    Q=Q[~weg[Q].any(1)]
if LAP: V=np.stack([Pu,Pv,0*Pu],1); Q=QD
def randen(Q): e=np.sort(np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]),1); return np.unique(e,axis=0,return_counts=True)
from scipy.sparse.csgraph import connected_components
E,c=randen(Q); nc,lb=connected_components(coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(len(V),)*2)); hoofd=np.bincount(lb[Q[:,0]]).argmax(); Q=Q[lb[Q[:,0]]==hoofd]
g=np.unique(Q); r=-np.ones(len(V),int); r[g]=np.arange(len(g)); V=V[g]; Q=r[Q]; F=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]]); n=len(V); E,c=randen(Q); rb=np.zeros(n,bool); rb[E[c==1].ravel()]=True
# trapjes van de rand gladtrekken
re=E[c==1]; R2=coo_matrix((np.ones(2*len(re)),(np.r_[re[:,0],re[:,1]],np.r_[re[:,1],re[:,0]])),(n,n)).tocsr(); gr=np.maximum(np.asarray(R2.sum(1)).ravel(),1)[:,None]
for _ in range(8): L_=R2@V/gr; k_=rb if not LAP else rb&(np.linalg.norm(L_-V,axis=1)<.0055); V[k_]+=.5*(L_-V)[k_]
if LAP: Pu,Pv=V[:,0],V[:,1]; UVP=K['uv'](Pu,Pv); PLAT=V.copy(); V=K['zet'](Pu,Pv)
print(NAAM,'punten',n,flush=True)
B_=lambda P: np.stack([P[:,0],-P[:,2],P[:,1]],1); terug=lambda q: np.stack([q[:,0],q[:,2],-q[:,1]],1).astype(float)
def obj(naam,P,Fq): me=bpy.data.meshes.new(naam); me.from_pydata(B_(P).tolist(),[],Fq.tolist()); o=bpy.data.objects.new(naam,me); sc.collection.objects.link(o); return o
bpy.ops.object.select_all(action='DESELECT'); sc.frame_start=1; sc.frame_end=STAP; sc.render.fps=24; L=obj('lijf',LP,LF); L.modifiers.new('c','COLLISION'); L.collision.thickness_outer=K.get('dik',.005); L.collision.cloth_friction=9
fn=np.cross(LP[LF[:,1]]-LP[LF[:,0]],LP[LF[:,2]]-LP[LF[:,0]]); LN=np.zeros_like(LP); [np.add.at(LN,LF[:,i],fn) for i in range(3)]; LN=nrm(LN); LN*=1 if (LN*(LP-A(0,.9,0)))[:, [0,2]].sum()>0 else -1
def straal(y,h,dy=.02):   # hoe ver steekt het lijf uit op deze hoogte en in deze richting (enkel de romp)
    k=(np.abs(LP[:,1]-y)<dy)&(np.abs(LP[:,2])<.21); q=LP[k]-MID; a=np.arctan2(q[:,2],q[:,0]); R=np.hypot(q[:,0],q[:,2]); return np.array([(R*np.cos(np.minimum(np.abs((a-x+np.pi)%(2*np.pi)-np.pi)*1.0,1.5)))[np.abs((a-x+np.pi)%(2*np.pi)-np.pi)<.5].max() for x in h])
T=obj('stof',V,Q); T.shape_key_add(name='Basis'); m=half(V); w,lg=(np.ones((n,1)),0) if LAP else K['snit'](V,m); R_=V.copy(); asx=.012; R_[:,0]=asx+(V[:,0]-asx)*w[:,0]; R_[:,2]=V[:,2]*w[:,0]
if 'broek' in NAAM: zt=np.sign(V[:,2])*.095*glad(.86,.74,V[:,1]); R_[:,2]=zt+(V[:,2]-zt)*w[:,0]; R_[:,1]=np.where(V[:,1]<.86,.86+(V[:,1]-.86)*(1+lg),V[:,1])
elif 'band' in K: R_[:,1]=np.where(V[:,1]>K['band'],K['band']+(V[:,1]-K['band'])*(1+lg),V[:,1])
if NAAM in('hemd','kiel','kiel-kort','jas','hemd-groot'): kj=glad(.20,.27,m[:,2]); t2=np.clip((m-E_)@u_,0,None); tt=(kj*t2*(.10 if NAAM=='jas' else .25))[:,None]*u_; tt[:,2]*=np.sign(V[:,2]); R_+=tt
if LAP: R_=PLAT
sk=T.shape_key_add(name='snit'); sk.data.foreach_set('co',B_(R_).ravel()); sk.value=0; vast=np.zeros(n,bool); doel=V.copy()
if NAAM=='dekenrok':   # de bovenrand zit onder het touw, met kleine plooien
    b=Pv<.026; _,h,t=rond(Pu[b],Pv[b]); st=straal(1.0,h)+.012+.007*t+.004*np.sin(Pu[b]*21+1.7*np.sin(Pu[b]*9)); doel[b]=np.stack([MID[0]+np.cos(h)*st,1.0-Pv[b],np.sin(h)*st],1); vast|=b
elif LAP:   # twee handpalmen op de schouders liggen stil, de rest zoekt zijn weg
    b=(np.abs(np.abs(Pu)-.135)<.022)&(np.abs(Pv+.01)<.03); d,i=cKDTree(LP).query(doel[b]-A(0,.03,0)); y=np.array([LP[(np.hypot(LP[:,0]-x,LP[:,2]-z)<.02)&(LP[:,1]>1.2),1].max() for x,_,z in doel[b]]); doel[b,1]=y+K['dik']+.002; vast|=b
if 'band' in K:
    y0=K['band']; b=(np.abs(V[:,1]-y0)<.011)&(np.abs(V[:,2])<.30)&(rb if False else True); h=np.arctan2(V[b,2],V[b,0]-MID[0]); s=straal(y0,h)+K.get('dik',.005)*.8; doel[b]=np.stack([MID[0]+np.cos(h)*s,V[b,1],np.sin(h)*s],1); vast|=b
    if NAAM in('jurk','jurk-op','hemd-groot','kiel-kort'): pass
    elif True: up=rb&(V[:,1]>y0-.012)&(np.abs(V[:,2])<.3); h=np.arctan2(V[up,2],V[up,0]-MID[0]); s=straal(y0,h)+.006; doel[up]=np.stack([MID[0]+np.cos(h)*s,V[up,1],np.sin(h)*s],1); vast|=up
if 'enkel' in K: b=np.abs(V[:,1]-K['enkel'])<.013; z=np.sign(V[b,2]); q=V[b]-np.stack([0*z-.008,V[b,1],z*.09],1); l=np.hypot(q[:,0],q[:,2]); doel[b]=np.stack([-.008+q[:,0]/l*.052,.150+(V[b,1]-K['enkel']),z*.09+q[:,2]/l*.050],1); vast|=b
if NAAM in('hemd','kiel','kiel-kort','hemd-groot','jas','vest','lijfje','jurk','jurk-op'):   # de hals ligt op de schouders
    b=rb&(V[:,1]>1.36)&(np.abs(V[:,2])<.125)&(V[:,0]<.07); d,i=cKDTree(LP).query(V[b]); doel[b]=LP[i]+LN[i]*(K.get('dik',.005)+.004); hb=np.where(b)[0]; hb=hb[doel[b][:,1]>1.36]; vast[hb]=True
r3=T.shape_key_add(name='vast'); op=[]
for a,b in K.get('op',[]):   # een punt van de zoom gaat omhoog en steekt in de gordel
    a,b=A(*a),A(*b); d=np.linalg.norm((V-a)*A(1,1,1),axis=1); i=np.argmin(np.where(rb,d,9)); k=np.linalg.norm(V-V[i],axis=1)<.040; op.append((k,V[k]-V[i],b)); print('opgeschort van',V[i].round(2))
r3.data.foreach_set('co',B_(doel).ravel()); r3.value=0; r3.keyframe_insert('value',frame=1); r3.value=1; r3.keyframe_insert('value',frame=24)
for j,(k,o_,b) in enumerate(op):
    q=V.copy(); vast|=k
    for naam,fr,mk in(('uit',(18,30,44),lambda:b*A(1,1,1)+A(.16,-.30,0)),('in',(38,54,999),lambda:b)):
        q=V.copy(); q[k]=mk()+o_*A(.35,.35,.8); s_=T.shape_key_add(name=f'{naam}{j}'); s_.data.foreach_set('co',B_(q).ravel()); s_.value=0; s_.keyframe_insert('value',frame=fr[0]); s_.value=1; s_.keyframe_insert('value',frame=fr[1])
        if fr[2]<900: s_.keyframe_insert('value',frame=38); s_.value=0; s_.keyframe_insert('value',frame=54)
vg=T.vertex_groups.new(name='vast'); [vg.add([int(i)],1.,'REPLACE') for i in np.where(vast)[0]]; print('vast',vast.sum(),flush=True)
c=T.modifiers.new('cloth','CLOTH'); s=c.settings; s.quality=6; s.mass=.25 if K['stijf']<.4 else .4; s.air_damping=2.; s.tension_stiffness=s.compression_stiffness=40; s.shear_stiffness=8 if K['stijf']<.4 else 25; s.bending_model='ANGULAR'; s.bending_stiffness=K['stijf']; s.bending_damping=.5; s.tension_damping=s.compression_damping=8; s.rest_shape_key=sk; s.use_dynamic_mesh=False
if vast.any(): s.vertex_group_mass='vast'
k=c.collision_settings; k.collision_quality=3; k.distance_min=.004; k.use_self_collision=False; k.self_distance_min=.004; c.point_cache.frame_start=1; c.point_cache.frame_end=STAP; t0=time.time(); P=V
def lees(): ev=T.evaluated_get(bpy.context.evaluated_depsgraph_get()); q=np.zeros(n*3,np.float32); ev.data.vertices.foreach_get('co',q); return terug(q.reshape(-1,3))
for fr in range(1,STAP+1):
    sc.frame_set(fr)
    if fr%20==0: P1=lees(); print(NAAM,fr,round(time.time()-t0),'s verplaatsing',np.linalg.norm(P1-P,axis=1).mean().round(4),'laagste',P1[:,1].min().round(3),flush=True); P=P1; np.savez(UIT,v=P,f=F,q=Q,v0=V,rand=rb,vast=vast,naam=NAAM,**({'uv':UVP} if LAP else {}))
SM=coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr(); gd=np.asarray(SM.sum(1)).ravel()[:,None]
for _ in range(7 if NAAM=='kiel-kort' else 2): L_=SM@P/gd; P[~rb]+=.35*(L_-P)[~rb]
for _ in range(3): L_=R2@P/gr; P[rb]+=.5*(L_-P)[rb]
np.savez(UIT,v=P,f=F,q=Q,v0=V,rand=rb,vast=vast,naam=NAAM,**({'uv':UVP} if LAP else {})); print('KLAAR',NAAM,P.min(0).round(3),P.max(0).round(3),round(time.time()-t0),'s')
