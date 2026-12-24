"""python mantel2.py uit.npz : wollen mantel als uitgewerkte vorm, niet als toevallige val. Halve cirkel stof, speld op de borst, open vooraan.
De stof hangt vanaf de schouder in ronde buisplooien met een scherpe dalkant (zo valt zware wol); elke plooi begint op haar eigen hoogte, wordt naar onder breder en dieper, en de zoom loopt vloeiend door."""
import sys,numpy as np
g=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); ip=lambda y,L: np.interp(-y,[-q[0] for q in L],[q[1] for q in L])
from scipy.ndimage import gaussian_filter1d as gf
nu,nv=300,64; r=np.random.default_rng(9)
# doorsnede per hoogte: halve breedte (z), diepte achter en voor, hoekigheid
y_=np.linspace(1.452,.60,400); vloei=lambda L,s=14: gf(ip(y_,L),s,mode='nearest')
BZ=vloei([(1.452,.088),(1.44,.105),(1.42,.150),(1.395,.200),(1.36,.243),(1.30,.268),(1.1,.302),(.85,.352),(.60,.372)],8); BA=vloei([(1.452,.080),(1.42,.110),(1.36,.142),(1.25,.168),(1.05,.196),(.80,.240),(.60,.275)],10); BV=vloei([(1.452,.080),(1.42,.098),(1.36,.120),(1.25,.146),(1.05,.178),(.80,.215),(.60,.232)],10)
# u: -1 rechter voorrand .. 0 rug .. 1 linker voorrand ; de opening: speld op y 1.36, daaronder wijkt de rand
open_=lambda s: np.radians(ip(-s,[(0,2.),(-.10,3.),(-.17,20.),(-.30,38.),(-.55,46.),(-1.,54.)]))
s=np.linspace(0,1,nv+1); u=np.linspace(-1,1,nu+1); U,S=np.meshgrid(u,s)
sm=gf(np.array([open_(np.array(q)) for q in np.linspace(0,1,200)]).ravel(),7,mode='nearest'); O=np.interp(S,np.linspace(0,1,200),sm); FI=(np.pi-O)*U   # 0 = rug
yz=1.452-(1.452-.63)*(.10*S+.90*S**1.35); zoom=.018*np.cos(FI*1.3)+.012*np.sin(FI*2.1+.6)-.012; Y=yz+zoom*S**3
a=lambda T: np.interp(-Y,-y_,T); bz,ba,bv=a(BZ),a(BA),a(BV); c,sn=np.cos(FI),np.sin(FI); d=np.where(c>0,ba,bv); e=2.35; R=(np.abs(c/d)**e+np.abs(sn/bz)**e)**(-1/e)
# plooien: onregelmatig gespreide dalen
def plooien(n,zaad,kracht,start):
    q=np.random.default_rng(zaad); k=np.sort(np.linspace(-1,1,n+1)+np.r_[0,q.uniform(-.32,.32,n-1)*2/n,0]); i=np.clip(np.searchsorted(k,U,side='right')-1,0,n-1); t=(U-k[i])/(k[i+1]-k[i]); A=q.uniform(.55,1.25,n); B0=q.uniform(*start,n); b=k[i+1]-k[i]
    drift=.0; vorm=np.sin(np.pi*np.clip(t+drift,0,1))**.75; Am=gf(A,.6)[i]; return kracht*(vorm-.55)*Am*b*n/2*g(B0[i],B0[i]+.75,S)
D=plooien(11,3,.105,(.10,.30))+plooien(23,8,.024,(.05,.35)); D=gf(gf(D,1.1,axis=1,mode='nearest'),1.2,axis=0,mode='nearest')
D=np.where(np.abs(U)>.93,D*(1-.5*g(.93,1.,np.abs(U))),D); R=R+D
X=-.012-R*c; Z=R*sn
# trekplooien van de schouders naar de speld
tr=g(.02,.12,S)*g(.42,.18,S)*g(.55,.9,np.abs(U)); X+=tr*.006*np.sin(S*60+np.abs(U)*22)
V=np.stack([X,Y,Z],-1).reshape(-1,3); idx=lambda j,i:j*(nu+1)+i; Q=np.array([[idx(j,i),idx(j,i+1),idx(j+1,i+1),idx(j+1,i)] for j in range(nv) for i in range(nu)])
# zoom omgeslagen: dikte langs onderrand en voorranden
from mantel_net import dik
V,F=dik(V,Q,nu,nv,.009)
o=np.load('mantel.npz'); np.savez(sys.argv[1],v=V,f=F,nu=nu,nv=nv,bv=o['bv'],bf=o['bf']); print(len(V),len(F),V.min(0).round(2),V.max(0).round(2))
