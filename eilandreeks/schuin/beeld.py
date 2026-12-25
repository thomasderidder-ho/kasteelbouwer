"""snelle schets in perspectief: straal per beeldpunt over de hoogtekaart, zon met schaduw, hemellicht"""
import sys,math,numpy as np
from numba import njit,prange
from PIL import Image
from schuin import *
@njit
def hh_(h,x,z,x0,z0):
    n=h.shape[1];m=h.shape[0];a=min(max(x-x0,0.),n-1.001);b=min(max(z-z0,0.),m-1.001);i=int(a);j=int(b);p=a-i;q=b-j
    return (h[j,i]*(1-p)+h[j,i+1]*p)*(1-q)+(h[j+1,i]*(1-p)+h[j+1,i+1]*p)*q
@njit(parallel=True)
def straal(h,kl,ao,cam,f,r,u,W,H,fx,zon,x0,z0):
    n=h.shape[1];m=h.shape[0];o=np.zeros((H,W,3),np.float32)
    for y in prange(H):
        for x in range(W):
            a=(x-W/2)/fx;b=(H/2-y)/fx;dx=f[0]+a*r[0]+b*u[0];dy=f[1]+a*r[1]+b*u[1];dz=f[2]+a*r[2]+b*u[2];l=math.sqrt(dx*dx+dy*dy+dz*dz);dx/=l;dy/=l;dz/=l
            t=1. if cam[1]<62 else max(1.,(cam[1]-62)/max(1e-6,-dy)) if dy<0 else 1e9;hit=0
            while t<3000:
                px=cam[0]+t*dx;py=cam[1]+t*dy;pz=cam[2]+t*dz
                if py>62 and dy>=0: break
                g=max(hh_(h,px,pz,x0,z0),0.) if x0<=px<=x0+n-1 and z0<=pz<=z0+m-1 else 0.
                if py<=g: hit=1;break
                t+=max(.25+t*.0006,(py-g)*.28)
            if not hit: o[y,x,0]=.50+.25*math.exp(-dy*9);o[y,x,1]=.68+.14*math.exp(-dy*9);o[y,x,2]=.95-.03*math.exp(-dy*9);continue
            bin_=x0+1<px<x0+n-2 and z0+1<pz<z0+m-2;hh=hh_(h,px,pz,x0,z0) if bin_ else -13.
            if hh<=0:
                d=min(1.,-hh/9);c0=.42*(1-d)+.13*d;c1=.62*(1-d)+.30*d;c2=.60*(1-d)+.38*d;fr=(1-max(0.,-dy))**4*.5;c0=c0*(1-fr)+.75*fr;c1=c1*(1-fr)+.83*fr;c2=c2*(1-fr)+.90*fr
                if hh>-.25: c0+=.25;c1+=.22;c2+=.2
                sch=1.
            else:
                e=.7;nx_=hh_(h,px-e,pz,x0,z0)-hh_(h,px+e,pz,x0,z0);nz_=hh_(h,px,pz-e,x0,z0)-hh_(h,px,pz+e,x0,z0);ny=2*e;q=1/math.sqrt(nx_*nx_+ny*ny+nz_*nz_);nx_*=q;ny*=q;nz_*=q;s=max(0.,nx_*zon[0]+ny*zon[1]+nz_*zon[2]);sch=1.;t2=.6
                while t2<220 and s>0:
                    q2=hh_(h,px+zon[0]*t2,pz+zon[2]*t2,x0,z0)-(hh+.15+zon[1]*t2)
                    if q2>0: sch=0.;break
                    t2+=max(.7,-q2*.6)
                A=hh_(ao,px,pz,x0,z0);li=1.25*s*sch;am=(.42+.2*ny)*A;c0=hh_(kl[:,:,0],px,pz,x0,z0)*(li*1.05+am*.86);c1=hh_(kl[:,:,1],px,pz,x0,z0)*(li*.98+am*.95);c2=hh_(kl[:,:,2],px,pz,x0,z0)*(li*.84+am*1.1)
            mi=1-math.exp(-t/6500);o[y,x,0]=c0*(1-mi)+.76*mi;o[y,x,1]=c1*(1-mi)+.83*mi;o[y,x,2]=c2*(1-mi)+.90*mi
    return o
def kleuren(q):
    h=q['h'];La=q['laag'];X,Z=np.meshgrid(X0+np.arange(NX)*1.,Z0+np.arange(NZ)*1.);r=lambda s,sc,n=3:ruis(s,sc,n,X,Z);g=np.hypot(*np.gradient(nd.gaussian_filter(h,.8)));c=lambda *k:np.array(k)/255.;mx=lambda a,b,t:a+(b-a)*np.clip(t,0,1)[...,None];s=h-q['V']
    band=.84+.3*glad(.3,.7,np.modf(np.abs(s)/1.45+r(3,40)*.6)[0]);kalk=c(222,211,186)*(band*(.82+.36*r(4,9)))[...,None];klei=c(168,164,142)*(.85+.3*r(5,14))[...,None];merg=c(206,190,152)*(.85+.3*r(6,20))[...,None]
    gras=mx(np.broadcast_to(c(150,146,92),h.shape+(3,)),c(112,122,68),glad(.35,.65,r(7,38)));rots=np.where((La==1)[...,None]|(La==3)[...,None],kalk,np.where((La==2)[...,None],klei,merg))
    vocht=np.exp(-(nd.distance_transform_edt(q['A']<2500)/14)**2);kleig=mx(np.broadcast_to(c(138,146,84),h.shape+(3,)),c(84,112,56),np.maximum(vocht,glad(.5,.7,r(8,30))*.7));gr=np.where((La==2)[...,None],kleig,gras);gr=mx(gr,c(82,112,54),vocht*.8)
    kaal=np.where((La==1)|(La==3),glad(.38,.7,g+(r(9,12)-.5)*.35),glad(.42,.75,g+(r(9,16)-.5)*.5));kaal=np.maximum(kaal,glad(.60,.74,r(10,17,4))*.75*(La==1));k=mx(gr,rots,kaal);k=mx(k,c(232,214,176) if 0 else np.where((X<-250)[...,None],c(214,204,184),c(230,206,160)),q['strand']*glad(24,8,q['D']+r(11,9)*8));k=np.where(q['blok'][...,None],kalk,k);return k**1.6
def ao_(h): return np.clip(1-.055*np.maximum(0,nd.gaussian_filter(h,6)-h)-.02*np.maximum(0,nd.gaussian_filter(h,25)-h),.35,1.1)
ZON=np.array([-.52,.60,.52]);ZON/=np.linalg.norm(ZON)
def foto(q,cam,naar,uit,W=1500,H=844,brand=1.25,k=None):
    cam=np.array(cam,float);f=np.array(naar,float)-cam;f/=np.linalg.norm(f);r=np.cross(f,[0,1,0]);r/=np.linalg.norm(r);u=np.cross(r,f);o=straal(q['h'].astype(np.float64),k if k is not None else kleuren(q),ao_(q['h']).astype(np.float64),cam,f,r,u,W,H,W*brand/1.6,ZON,float(X0),float(Z0));im=Image.fromarray((np.clip(1-np.exp(-o*1.7),0,1)**(1/1.45)*255).astype(np.uint8));im.save(uit,quality=88);return im
STAND=dict(zuid=((60,240,820),(-10,0,20)),west=((-800,95,250),(-420,15,20)),oost=((860,110,190),(330,0,-20)),kom=((130,42,330),(-10,14,60)),bres=((-560,16,90),(-440,24,40)),kap=((-330,75,-40),(-60,22,60)))
if __name__=='__main__':
    q=dict(np.load('schuin.npz'));k=kleuren(q);ims=[foto(q,*STAND[s],f'schets_{s}.jpg',k=k) for s in (sys.argv[1:] or STAND)];o=Image.new('RGB',(1500,(len(ims)+1)//2*422))
    for i,m in enumerate(ims): o.paste(m.resize((750,422)),(i%2*750,i//2*422))
    o.save('schets.jpg')
