# Maakt kern/js/kamp/overgangdata.js: hoe echte mensen gaan zitten, knielen en opstaan. python3 kern/hulp/mc/overgang.py <map met bvh> <uit>
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import numpy as np; from bvh import lees
MAP,UIT=sys.argv[1],sys.argv[2]; HZ=15; n=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9); un=np.unwrap
# naam: opname, van, tot, spiegel (de steunhand moet links zitten), achterstevoren
S={'zak':('113_08',.65,3.0),'op':('113_08',11.55,13.95),'opzij':('111_07',12.0,14.75),'kniel':('114_02',8.85,10.75),'traag':('114_16',3.2,6.35)}
def hoek(F,U,Z): # assen vooruit, op, rechts (rijen beelden, wereld) -> draai om Y, X, Z in volgorde YXZ
    m=np.stack([F,U,Z],2); rx=np.arcsin(np.clip(-m[:,1,2],-1,1)); ry=np.arctan2(m[:,0,2],m[:,2,2]); rz=np.arctan2(m[:,1,0],m[:,1,1]); return un(ry),rx,un(rz)
def clip(f,a,b,zitkant):
    I,P,R,dt=lees(f'{MAP}/{f}.bvh'); P=P[1:]; R=R[1:]; p=lambda q:P[:,I[q]]
    been=np.median(np.linalg.norm(p('LeftUpLeg')-p('LeftLeg'),axis=1)+np.linalg.norm(p('LeftLeg')-p('LeftFoot'),axis=1)); s=.8055/been; P*=s
    K=np.hanning(27)[1:-1]; K/=K.sum(); P=np.apply_along_axis(lambda v:np.convolve(np.pad(v,12,'edge'),K,'valid'),0,P); R=np.apply_along_axis(lambda v:np.convolve(np.pad(v,12,'edge'),K,'valid'),0,R)
    st=max(0,int(a/dt)); en=min(len(P)-1,int(b/dt)); i=np.round(np.linspace(st,en,int(round((b-a)*HZ))+1)).astype(int)
    ax=lambda j,v:n(np.einsum('fij,j->fi',R[i,I[j]],np.array(v,float))); heup=(P[i,I['LeftUpLeg']]+P[i,I['RightUpLeg']])/2
    sta=i[-1] if zitkant==0 else i[0]; d=P[sta,I['RightUpLeg']]-P[sta,I['LeftUpLeg']]; zf=P[i[0 if zitkant==0 else -1],I['RightUpLeg']]-P[i[0 if zitkant==0 else -1],I['LeftUpLeg']]
    d=n(d*[1,0,1]); zf=n(zf*[1,0,1]); print(f,'draai zit-staan %.0f'%np.degrees(np.arctan2(d[0]*zf[2]-d[2]*zf[0],d@zf))); r=n(d+zf); vf=np.array([r[2],0,-r[0]]); fw=n(ax('Hips',[0,0,1]).mean(0)*[1,0,1]); vf=vf if vf@fw>0 else -vf; r=np.array([-vf[2],0,vf[0]]); M=np.stack([vf,[0,1,0],r])  # wereld -> mens: vooruit, op, rechts
    enk=min(P[sta,I['LeftFoot'],1],P[sta,I['RightFoot'],1]); o=heup[0 if zitkant==0 else -1]*[1,0,1]+[0,enk-.078,0]; w=lambda v:(v-o)@M.T; q=lambda v:v@M.T
    uit={'heup':w(heup)}
    for g,j in (('bek','Hips'),('borst','Spine1'),('kop','Head')): uit[g]=np.stack(hoek(q(ax(j,[0,0,1])),q(ax(j,[0,1,0])),q(ax(j,[-1,0,0]))),1)
    for k,L in enumerate(('Left','Right')):
        A=w(P[i,I[L+'Foot']]); T=w(P[i,I[L+'ToeBase']]); H=w(P[i,I[L+'UpLeg']]); Kn=w(P[i,I[L+'Leg']]); as_=n(A-H); t=Kn-H; uit[f'voet{k}']=A; uit[f'pool{k}']=n(t-as_*(t*as_).sum(1)[:,None]); v=T-A
        uit[f'ps{k}']=np.stack([np.arctan2(v[:,1],np.hypot(v[:,0],v[:,2])),un(np.arctan2(-v[:,2],v[:,0]))],1); uit[f'ps{k}']-=[[np.arctan2(*(lambda z:(z[1],np.hypot(z[0],z[2])))(v[-1 if zitkant==0 else 0])),0]]
        C=w(P[i,I[L+'Hand']]); E=w(P[i,I[L+'ForeArm']]); Sc=w(P[i,I[L+'Arm']]); as_=n(C-Sc); t=E-Sc; uit[f'hand{k}']=C; uit[f'arm{k}']=n(t-as_*(t*as_).sum(1)[:,None]); z=1 if k else -1
        uit[f'vd{k}']=q(ax(L+'Hand',[-z,0,0])); uit[f'pd{k}']=q(ax(L+'Hand',[0,-1,0]))
    return uit
def glad(a,b,v): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
def recht(u,omkeer,kniel):
    """alles in de volgorde staan (0) naar zitten (1), met hetzelfde lijf vooraan en achteraan: heup .2 voor de zitplaats, bekken recht vooruit"""
    if omkeer: u={k:v[::-1] for k,v in u.items()}
    N=len(u['heup']); c=np.linspace(0,1,N); s=glad(.4,.95,c); w=lambda v:v[0]*(1-s)+v[-1]*s; h=u['heup'].copy(); y=u['bek'][:,0]; th=-w(y); uit={}
    h2=h.copy(); h2[:,2]-=w(h[:,2]); h2[:,0]+=(.2-h[0,0])*(1-s)-h[-1,0]*s
    ro=lambda v,t:np.stack([v[:,0]*np.cos(t)+v[:,2]*np.sin(t),v[:,1],-v[:,0]*np.sin(t)+v[:,2]*np.cos(t)],1) # draai om Y zoals three
    uit['heup']=h2
    by=u['borst'][:,0]
    for g in ('bek','borst','kop'):
        q=u[g].copy(); q[:,0]+=th
        if g=='kop': d=u['kop'][:,0]-by; d=d-w(d); q[:,0]=by+th+.6*d; q[:,2]-=w(q[:,2])*.6; q[:,1]-=w(q[:,1])
        if g=='bek': q[:,2]-=q[0,2]*(1-s) # de nulstand van de opname staat wat voorover
        uit[g]=q
    for k in (0,1):
        H=ro(u[f'hand{k}']-h,th)+h2; laag=H[:,1]<.09; H[:,1]=np.maximum(H[:,1],.025)
        i=0
        while i<N: # een hand die op de grond steunt, schuift niet
            if laag[i]:
                j=i
                while j<N and laag[j]: j+=1
                if j-i>2: H[i:j,0]=H[i:j,0].mean(); H[i:j,2]=H[i:j,2].mean(); H[i:j,1]=.025
                i=j
            else: i+=1
        K=np.array([1,2,3,2,1])/9; H=np.apply_along_axis(lambda v:np.convolve(np.pad(v,2,'edge'),K,'valid'),0,H); uit[f'hand{k}']=H
        for g in ('vd','pd','arm'): uit[g+str(k)]=ro(u[f'{g}{k}'],th)
    for k in (0,1): uit[f'hiel{k}']=np.stack([np.clip(u[f'voet{k}'][:,1]-u[f'voet{k}'][0,1],0,.12),np.clip(u[f'ps{k}'][:,0]-u[f'ps{k}'][0,0],-1,.2),np.zeros(N)],1)
    return uit
# bukken en oprapen: van staan naar de grond en terug naar staan, de rechterhand grijpt
B={'hurk':('69_70',6.35,8.1),'schep':('02_06',.35,2.05),'knie':('26_09',.45,3.6),'twee':('26_10',.7,3.7),'leun':('69_73',2.1,3.95)}
def buk(u):
    """alles ten opzichte van de rechte lijn tussen begin en einde: wie bukt, vertrekt en eindigt in zijn eigen houding"""
    N=len(u['heup']); c=np.linspace(0,1,N)[:,None]; af=lambda v:v-(v[0]*(1-c)+v[-1]*c); h=u['heup']; H2=af(h); uit={'heup':H2}; y0=u['bek'][0,0]*(1-c[:,0])+u['bek'][-1,0]*c[:,0]
    ro=lambda v,t:np.stack([v[:,0]*np.cos(t)+v[:,2]*np.sin(t),v[:,1],-v[:,0]*np.sin(t)+v[:,2]*np.cos(t)],1)
    for g in ('bek','borst','kop'): uit[g]=af(u[g])
    for k in (0,1):
        uit[f'hand{k}']=u[f'hand{k}']-(h[0]*(1-c)+h[-1]*c)
        for g in ('vd','pd','arm'): uit[g+str(k)]=u[f'{g}{k}']
        v=af(u[f'voet{k}']); uit[f'hiel{k}']=np.stack([np.clip(v[:,1],0,.3),np.clip(af(u[f'ps{k}'])[:,0],-1.2,.3),np.where(abs(v[:,0])<.07,0,v[:,0])],1)
    return uit
if __name__=='__main__':
    import base64
    V=['heup','bek','borst','kop','hand0','vd0','pd0','arm0','hand1','vd1','pd1','arm1','hiel0','hiel1']; L=[]
    for k,v in S.items():
        om=k not in('zak','traag'); u=recht(clip(*v,zitkant=0 if om else 1),om,k=='kniel'); A=np.concatenate([u[g]*(80 if g in('bek','borst','kop') else 100) for g in V],1); assert abs(A).max()<128,(k,abs(A).max(0)); A=np.round(A).astype(np.int8)
        L.append(f"  {k}: {{ duur: {v[2]-v[1]:.2f}, n: {len(A)}, d: los('{base64.b64encode(A.tobytes()).decode()}') }}")
        if len(sys.argv)>3:
            np.set_printoptions(precision=2,suppress=True,linewidth=220); print('==',k)
            for i in range(0,len(A),3): print('%.2f'%(i/(len(A)-1)),'heup',u['heup'][i],'bek',np.degrees(u['bek'][i]).round(),'borst',np.degrees(u['borst'][i]).round(),'kop',np.degrees(u['kop'][i]).round(),'hL',u['hand0'][i],'hR',u['hand1'][i])
    LB=[]
    for k,v in B.items():
        u=buk(clip(*v,zitkant=1))
        if k=='twee': # hij draaide naar een krat links van hem: recht voor zich leggen
            q=np.clip(-u['heup'][:,1]/.32,0,1); m=(u['hand0'][:,2]+u['hand1'][:,2])/2
            for g in ('hand0','hand1'): u[g][:,2]-=m*q; u[g][:,0]+=.10*q
            for g in ('bek','borst','kop'): u[g][:,0]*=.15
        if k!='leun': u['hiel0'][:,2]=u['hiel1'][:,2]=0 # enkel wie leunt, tilt een voet naar achter
        A=np.concatenate([u[g]*(60 if g in('bek','borst','kop') else 100) for g in V],1); assert abs(A).max()<128,(k,abs(A).max(0)); A=np.round(A).astype(np.int8); gr=int(np.argmin(u['hand1'][:,1])); N=len(A); hg=u['hand1'][gr]
        LB.append(f"  {k}: {{ duur: {v[2]-v[1]:.2f}, greep: {gr/(N-1):.3f}, n: {N}, d: los('{base64.b64encode(A.tobytes()).decode()}') }}")
        print(k,'greep %.2f hand'%(gr/(N-1)),hg.round(2),'heup',u['heup'][gr].round(2),'borst',np.degrees(u['borst'][gr]).round(),'bek',np.degrees(u['bek'][gr]).round(),'kop',np.degrees(u['kop'][gr]).round(),'hL',u['hand0'][gr].round(2),'voet',u['hiel0'][gr].round(2),u['hiel1'][gr].round(2))
    open(UIT,'w').write("""/* Kamp: hoe mensen gaan zitten, knielen en opstaan, uit echte bewegingsopnames. Gemaakt met kern/hulp/mc/overgang.py (niet met de hand wijzigen).
   Bron: CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu, opnames 113_08, 111_07, 114_02 en 114_16 (vrij te gebruiken, met vermelding; gemaakt met steun van NSF EIA-0196217), BVH-omzetting van B. Hahne.
   Vijftien beelden per seconde, telkens van staan naar zitten (opstaan speelt andersom). Per beeld 42 getallen van één byte: heup, hoeken van bekken, borst en hoofd (draai, rol, knik), per hand plek, vingers, palm en elleboog, per voet hoeveel de hiel loskomt. */
const los = s => new Int8Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
export const VELD = 42, OPNAMES = {
"""+',\n'.join(L)+'\n};\n/* bukken en iets oprapen (opnames 69_70, 02_06, 26_09, 26_10 en 69_73): van staan naar de grond en weer naar staan; greep = het ogenblik waarop de rechterhand het laagst is. Heup en voeten als verschil met staan, handen ten opzichte van de staande heup */\nexport const BUKKEN = {\n'+',\n'.join(LB)+'\n};\n'); print(os.path.getsize(UIT))
