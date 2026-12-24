"""python omslag.py uit.npz : wollen omslagdoek, driehoekig gevouwen: punt op de rug, einden vooraan over elkaar geslagen en vastgespeld. Uitgewerkte vorm.
De stof hangt van nek en schouderpunt: daar ontstaan de plooien, die naar de zoom breder worden; over de borst lopen trekplooien naar de speld."""
import sys,numpy as np
from scipy.ndimage import gaussian_filter1d as gf
from mantel_net import dik
g=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); ip=lambda y,L: np.interp(-y,[-q[0] for q in L],[q[1] for q in L])
nu,nv=280,44; y_=np.linspace(1.47,.96,300); vl=lambda L,s=9: gf(ip(y_,L),s,mode='nearest')
BZ=vl([(1.462,.070),(1.447,.092),(1.425,.145),(1.40,.196),(1.36,.238),(1.30,.258),(1.15,.272),(.98,.272)]); BA=vl([(1.462,.074),(1.44,.094),(1.40,.118),(1.33,.140),(1.2,.152),(.98,.160)]); BV=vl([(1.462,.066),(1.44,.084),(1.40,.106),(1.33,.128),(1.2,.146),(.98,.158)])
OV=.62; u=np.linspace(-1,1,nu+1); s=np.linspace(0,1,nv+1); U,S=np.meshgrid(u,s); FI=(np.pi+.10+.78*S**.8)*U   # 0 = rug; voorbij pi liggen de einden over elkaar
af=np.abs(FI); hem=np.interp(af,[0,.35,.8,1.35,1.9,2.5,3.0,np.pi+.88],[1.035,1.075,1.145,1.185,1.175,1.130,1.105,1.150]); hem=gf(hem,5,axis=1,mode='nearest')
hals=1.462-.030*np.cos(FI+np.pi)*0-.052*g(2.0,3.0,af)   # vooraan zakt de halsrand in een V
Y=hals-(hals-hem)*(.08*S+.92*S**1.25); a=lambda T: np.interp(-Y,-y_,T); bz,ba,bv=a(BZ),a(BA),a(BV); c,sn=np.cos(FI),np.sin(FI); d=np.where(c>0,ba,bv); e=2.3; R=(np.abs(c/d)**e+np.abs(sn/bz)**e)**(-1/e)
def pl(n,z,k,st):
    q=np.random.default_rng(z); kn=np.sort(np.linspace(-1,1,n+1)+np.r_[0,q.uniform(-.3,.3,n-1)*2/n,0]); uu=np.clip(U+.05*np.sin(S*2+U*7)*S,-1,1); i=np.clip(np.searchsorted(kn,uu,side='right')-1,0,n-1); t=(uu-kn[i])/(kn[i+1]-kn[i]); A=q.uniform(.5,1.3,n); B=q.uniform(*st,n); return k*(np.sin(np.pi*np.clip(t,0,1))**.7-.55)*A[i]*(kn[i+1]-kn[i])*n/2*g(B[i],B[i]+.6,S)
D=pl(15,4,.036,(.05,.30))+pl(34,7,.011,(.0,.3)); vr=g(2.0,2.7,af)
# borst: plooien die schuin naar de speld trekken (onder de gewone plooien uit)
px,py=np.abs(np.abs(FI)-np.pi),Y-1.325; hk=np.arctan2(py,(px+.05)*.2); tr=.0055*np.sin(af*13+S*5.5+1)*vr*g(.10,.45,S); D=D*(1-.75*vr)+tr; D=gf(gf(D,1.2,axis=1,mode='nearest'),1.0,axis=0,mode='nearest')
R=R+D+np.where(FI>0,.011,0)*g(2.35,2.70,af)+.004*g(.9,1,S)   # links ligt boven rechts
R+=.010*np.exp(-((S-.05)/.05)**2)   # omgerolde halsrand
X=-.010-R*c; Z=R*sn; V=np.stack([X,Y,Z],-1).reshape(-1,3); ix=lambda j,i:j*(nu+1)+i; Q=np.array([[ix(j,i),ix(j,i+1),ix(j+1,i+1),ix(j+1,i)] for j in range(nv) for i in range(nu)])
V,F=dik(V,Q,nu,nv,.007); o=np.load('mantel.npz'); np.savez(sys.argv[1],v=V,f=F,nu=nu,nv=nv,bv=o['bv'],bf=o['bf']); print(len(V),len(F),V.min(0).round(2),V.max(0).round(2))
