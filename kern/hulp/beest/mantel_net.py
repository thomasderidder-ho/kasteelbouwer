import numpy as np
def dik(V,Q,nu,nv,d):
    """een omgeslagen rand van d meter langs zoom en voorranden"""
    G=V.reshape(nv+1,nu+1,3); gu=np.gradient(G,axis=1); gv=np.gradient(G,axis=0); N=np.cross(gu,gv); N/=np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1e-9)
    mid=G-np.array([-.012,0,0]); 
    if (N*mid)[...,[0,2]].sum()<0: N=-N
    rand=[(0,j) for j in range(nv+1)]+[(i,nv) for i in range(1,nu+1)]+[(nu,j) for j in range(nv-1,-1,-1)]; F=[t for q in Q for t in ((q[0],q[1],q[2]),(q[0],q[2],q[3]))]; id0=[j*(nu+1)+i for i,j in rand]; W=[V]; o=len(V); m=len(rand)
    a=np.array([G[j,i] for i,j in rand]); n=np.array([N[j,i] for i,j in rand]); binnen=[]
    for (i,j) in rand: binnen.append(G[max(j-2,0) if j==nv else j, 3 if i==0 else nu-3 if i==nu else i])
    b=np.array(binnen)-a; b/=np.maximum(np.linalg.norm(b,axis=1,keepdims=True),1e-9)
    W+=[a-n*d*.5-b*d*.35, a-n*d, a-n*d+b*.045]
    for k in range(3):
        A=id0 if k==0 else [o+(k-1)*m+q for q in range(m)]; B=[o+k*m+q for q in range(m)]
        for q in range(m-1): F+=[(A[q],B[q],B[q+1]),(A[q],B[q+1],A[q+1])]
    F=np.array(F); 
    # draai de hele rand juist om: vergelijk met de buitenkant
    return np.concatenate(W),F
