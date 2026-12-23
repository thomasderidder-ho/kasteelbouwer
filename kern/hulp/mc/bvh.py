import numpy as np, re
def lees(f):
    L=open(f).read().split('\n'); st=[]; J=[]; i=0; ch=[]
    while True:
        s=L[i].strip(); i+=1
        if s.startswith(('ROOT','JOINT')): J.append(dict(n=s.split()[1],p=st[-1] if st else -1,ch=[])); cur=len(J)-1
        elif s.startswith('End'): J.append(dict(n=J[st[-1]]['n']+'_e',p=st[-1],ch=[])); cur=len(J)-1
        elif s=='{': st.append(cur)
        elif s=='}': st.pop()
        elif s.startswith('OFFSET'): J[st[-1]]['o']=np.array([float(v) for v in s.split()[1:]])
        elif s.startswith('CHANNELS'): J[st[-1]]['ch']=s.split()[2:]
        elif s=='MOTION': break
    n=int(L[i].split()[1]); dt=float(L[i+1].split()[-1]); D=np.array([[float(v) for v in l.split()] for l in L[i+2:i+2+n]])
    F=len(D); P=np.zeros((F,len(J),3)); R=np.zeros((F,len(J),3,3)); c=0
    for j,q in enumerate(J):
        r=np.tile(np.eye(3),(F,1,1)); t=np.tile(q['o'],(F,1))
        for k in q['ch']:
            v=D[:,c]; c+=1
            if k.endswith('position'): t[:, 'XYZ'.index(k[0])]=v if q['p']<0 else t[:, 'XYZ'.index(k[0])]+v
            else:
                a=np.radians(v); C,S=np.cos(a),np.sin(a); m=np.tile(np.eye(3),(F,1,1)); x='XYZ'.index(k[0]); u,w=(x+1)%3,(x+2)%3; m[:,u,u]=C; m[:,w,w]=C; m[:,u,w]=-S; m[:,w,u]=S; r=r@m
        if q['p']<0: R[:,j]=r; P[:,j]=t
        else: R[:,j]=R[:,q['p']]@r; P[:,j]=P[:,q['p']]+np.einsum('fij,fj->fi',R[:,q['p']],t)
    return {q['n']:i for i,q in enumerate(J)},P,R,dt
