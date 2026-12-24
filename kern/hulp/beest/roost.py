import sys,importlib,numpy as np
from skimage.measure import marching_cubes
from vorm import *
soort=sys.argv[1]; cel=float(sys.argv[2]) if len(sys.argv)>2 else .005; M=importlib.import_module(soort)
lo,hi=getattr(M,'DOOS',(A(-.70,-.02,-.02),A(1.06,1.42,.26)))
ax=[np.arange(lo[i],hi[i],cel) for i in range(3)]; ax[2]=np.arange(-3,int(hi[2]/cel))*cel
from concurrent.futures import ProcessPoolExecutor
def stuk(X): return M.veld(np.stack(np.meshgrid(X,ax[1],ax[2],indexing='ij'),-1)).astype(np.float32)
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex: D=np.concatenate(list(ex.map(stuk,np.array_split(ax[0],16))))
    D=np.concatenate([D[:,:,:3:-1],D[:,:,3:]],2); z0=-(len(ax[2])-4)*cel   # spiegelen
    v,f,n,_=marching_cubes(D,0,spacing=(cel,)*3); v+=A(ax[0][0],ax[1][0],z0)
    import trimesh; m=trimesh.Trimesh(v,f[:,::-1],process=False); L=m.split(only_watertight=False); m=max(L,key=lambda q:len(q.vertices)); print(len(L),len(m.vertices),m.bounds.round(3).tolist(),m.volume)
    np.savez(f'/home/user/beest/{soort}-hoog.npz',v=m.vertices,f=m.faces)
