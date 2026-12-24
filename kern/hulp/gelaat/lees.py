"""ICT-FaceKit (MIT) -> ict.npz : punten, vierhoeken, uv, 100 vormen, uitdrukkingen. Eenheid blijft die van het model (cm)."""
import numpy as np, glob, os, re
from concurrent.futures import ProcessPoolExecutor
D='/home/user/usc-ict/ict-facekit/FaceXModel/'
def pts(n): return np.array([l.split()[1:4] for l in open(D+n+'.obj') if l.startswith('v ')],np.float32)
if __name__=='__main__':
    n0=pts('generic_neutral_mesh');uv=[];F=[];T=[];M=[];m=''
    for l in open(D+'generic_neutral_mesh.obj'):
        if l.startswith('vt '): uv.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('usemtl'): m=l.split()[1]
        elif l.startswith('f '):
            q=[x.split('/') for x in l.split()[1:]];a=[int(x[0])-1 for x in q];b=[int(x[1])-1 for x in q]
            if len(a)==3: a.append(a[2]);b.append(b[2])
            F.append(a[:4]);T.append(b[:4]);M.append(m)
    N=sorted(os.path.basename(f)[:-4] for f in glob.glob(D+'*.obj'));I=[n for n in N if n.startswith('identity')];E=[n for n in N if not n.startswith('identity') and n!='generic_neutral_mesh']
    with ProcessPoolExecutor(4) as ex: P=dict(zip(I+E,ex.map(pts,I+E)))
    np.savez('ict.npz',P=n0,uv=np.array(uv,np.float32),F=np.array(F),T=np.array(T),M=np.array(M),I=np.stack([P[n]-n0 for n in I]),E=np.stack([P[n]-n0 for n in E]),en=np.array(E))
    print(n0.shape,n0.min(0),n0.max(0),len(F),sorted(set(M)),E)
