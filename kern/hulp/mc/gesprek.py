# Meet hoe twee mensen in gesprek staan, kijken en gebaren (CMU-opnames); gebruikt door spoor.py
import sys; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import numpy as np; from bvh import lees
B=os.environ.get('CMU','/home/user/una-dinosauria/cmu-mocap/data/0'); n=lambda v:v/np.linalg.norm(v,axis=-1,keepdims=True)
SCH,ZS,A1,A2=.478,.17,.29,.31
def lichaam(s,hz=12):
    N,P,R,dt=lees(B+f'{s[:2]}/{s}.bvh'); st=int(round(1/dt/hz)); K=np.hanning(13)[1:-1]; K/=K.sum(); P=P[1:]*.056444; P=np.apply_along_axis(lambda v:np.convolve(np.pad(v,5,'edge'),K,'valid'),0,P)[::st]; R=R[1:][::st]; p=lambda q:P[:,N[q]]
    hc=(p('LeftUpLeg')+p('RightUpLeg'))/2; Y=n(p('Neck')-hc); z=p('RightArm')-p('LeftArm'); X=n(np.cross(Y,z)); Z=np.cross(X,Y); M=np.stack([X,Y,Z],1) # wereld -> borst
    b=lambda v:np.einsum('fij,fj->fi',M,v); bek=p('RightUpLeg')-p('LeftUpLeg'); bek[:,1]=0; bz=n(bek); bx=np.cross(np.array([0,1.,0]),bz)
    u=dict(N=N,hc=hc,kop=p('Head'),X=X); u['nik']=np.arctan2((Y*bx).sum(1),Y[:,1]); u['rol']=np.arctan2((Y*bz).sum(1),Y[:,1]); u['yaw']=np.arctan2((X*bz).sum(1),(X*bx).sum(1)); u['kijk']=np.arctan2(X[:,2],X[:,0])
    f=np.einsum('fij,j->fi',R[:,N['Head']],np.array([0,0,1.])); fb=b(f); u['kopD']=np.arctan2(fb[:,2],fb[:,0]); u['kopK']=np.arcsin(np.clip(f[:,1],-1,1)); u['kopW']=np.arctan2(f[:,2],f[:,0])
    for k,(L,s1) in enumerate((('Left',-1),('Right',1))):
        d1=b(n(p(L+'ForeArm')-p(L+'Arm'))); d2=b(n(p(L+'Hand')-p(L+'ForeArm'))); S=np.array([0,SCH,s1*ZS]); el=S+d1*A1; c=el+d2*A2; u[f'c{k}']=c; u[f'fd{k}']=n(b(np.einsum('fij,j->fi',R[:,N[L+'Hand']],np.array([-s1*1.,0,0])))); u[f'pd{k}']=n(b(np.einsum('fij,j->fi',R[:,N[L+'Hand']],np.array([0,-1.,0])))); as_=n(c-S); q=el-S; q=q-as_*(q*as_).sum(1)[:,None]; u[f'pool{k}']=n(q+1e-6)
    return u
if __name__=='__main__':
    for a,b in (('18_08','19_08'),('18_09','19_09')):
        U=[lichaam(a),lichaam(b)]; F=len(U[0]['hc'])
        for w in range(2):
            u=U[w]; v=np.linalg.norm(np.gradient(u['c0'],axis=0),axis=1)*12+np.linalg.norm(np.gradient(u['c1'],axis=0),axis=1)*12; d=U[1-w]['kop']-u['kop']; doel=np.arctan2(d[:,2],d[:,0]); dk=np.degrees(np.arctan2(np.sin(u['kopW']-doel),np.cos(u['kopW']-doel))); db=np.degrees(np.arctan2(np.sin(u['kijk']-doel),np.cos(u['kijk']-doel)))
            print(a,'AB'[w],F,'per halve s: vaart',' '.join('%.1f'%v[i:i+6].mean() for i in range(0,F,6))); print('   hoogte hand max',' '.join('%.1f'%max(u['c0'][i:i+6,1].max(),u['c1'][i:i+6,1].max()) for i in range(0,F,6))); print('   hoofd t.o.v. ander',' '.join('%.0f'%dk[i] for i in range(0,F,6))); print('   borst t.o.v. ander',' '.join('%.0f'%db[i] for i in range(0,F,6))); print('   nik',' '.join('%.0f'%np.degrees(u['nik'][i]) for i in range(0,F,6)),'| kopK',' '.join('%.0f'%np.degrees(u['kopK'][i]) for i in range(0,F,6)))
