import math,os,urllib.request,numpy as np
from PIL import Image
from scipy import ndimage as nd
from concurrent.futures import ThreadPoolExecutor
R={'Giannutri':(42.253,11.102),'Pianosa':(42.585,10.078),'Capraia':(43.045,9.82),'Gorgona':(43.43,9.90),'Ventotene':(40.795,13.425),'Zannone':(40.97,13.053),'Ponza':(40.90,12.96),'Lavezzu':(41.338,9.257),'Cavallo':(41.366,9.265),'Port-Cros':(43.005,6.395),'Porquerolles':(43.0,6.205),'Linosa':(35.865,12.87),'Marettimo':(37.97,12.055),'Levanzo':(38.0,12.335),'Panarea':(38.637,15.065),'Alicudi':(38.545,14.353),'Stromboli':(38.793,15.212),'Tavolara':(40.905,9.71),'Lampedusa':(35.51,12.59),'Ustica':(38.705,13.18)}
z=14
def tile(x,y):
    f=f'dem/{z}_{x}_{y}.png'
    if not os.path.exists(f): urllib.request.urlretrieve(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',f)
    a=np.asarray(Image.open(f).convert('RGB')).astype(np.float32); return a[...,0]*256+a[...,1]+a[...,2]/256-32768
def doe(kv):
    n,(la,lo)=kv; X=(lo+180)/360*2**z; r=math.radians(la); Y=(1-math.asinh(math.tan(r))/math.pi)/2*2**z; X0,Y0=int(X)-2,int(Y)-2
    A=np.vstack([np.hstack([tile(X0+i,Y0+j) for i in range(5)]) for j in range(5)]); m=40075016.7*math.cos(r)/2**z/256
    L,k=nd.label(A>1); cx,cy=int((X-X0)*256),int((Y-Y0)*256); D=nd.distance_transform_edt(L==0,return_indices=True)[1]; i=L[D[0][cy,cx],D[1][cy,cx]]; M=L==i
    ys,xs=np.nonzero(M); P=np.stack([xs,ys]).astype(float)*m; best=0;br=1e9
    for t in np.arange(0,np.pi,.05):
        p=P[0]*np.cos(t)+P[1]*np.sin(t); w=np.ptp(p); best=max(best,w); br=min(br,w)
    H=A[M]; gy,gx=np.gradient(nd.gaussian_filter(A,.7),m); s=np.hypot(gx,gy)[M]; opp=M.sum()*m*m
    np.savez_compressed(f'dem/{n}.npz',H=np.where(M,A,-5)[max(0,ys.min()-20):ys.max()+20,max(0,xs.min()-20):xs.max()+20],m=m)
    return n,best,br,opp/1e6,H.max(),H.max()/math.sqrt(opp),np.mean(H),*(100*np.mean(s<t) for t in(.1,.25)),100*np.mean(s>.6)
with ThreadPoolExecutor(6) as e:
    print('naam lengte breedte km2 top top/wortelopp gemH %<10 %<25 %>60')
    for r in e.map(doe,R.items()): print(r[0],*[f'{v:.2f}' if v<10 else f'{v:.0f}' for v in r[1:]])
