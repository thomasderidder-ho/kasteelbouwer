"""python halster.py : legt de riemen van het halster op de huid van de ezelskop (punten in kopmaat u, v, z voor tuig.js)"""
import numpy as np, importlib, json
from vorm import *
M=importlib.import_module('ezel'); W=lambda u,v,z: np.stack([.640+(.6*u+.8*v)*1.17,1.318+(-.8*u+.6*v)*1.17,np.abs(z)*1.17],-1); veld=lambda P: M.veld(P.reshape(-1,3)).reshape(P.shape[:-1])
def straal(o,d,op=.0065,ver=.2):   # van buiten naar binnen: eerste punt van de huid
    t=np.linspace(ver,0,500); o,d=np.array(o,float),np.array(d,float); q=o+d*t[:,None]; f=veld(W(*q.T)); i=np.argmax(f<0); return (o+d*(t[i]+op)).round(4).tolist()
hoek=lambda u,v0,a: straal((u,v0,0),(0,np.cos(a),np.sin(a)))
neus=[hoek(.285,-.09,a) for a in np.linspace(0,2*np.pi,21)]
wang=[straal((u,v,0),(0,0,1)) for u,v in((.285,-.088),(.235,-.098),(.19,-.106),(.14,-.112),(.095,-.112),(.055,-.10),(.025,-.085))]
nek=[[.022,-.085,.056]]+[straal((u,v,0),(0,0,1)) for u,v in((.004,-.072),(-.010,-.055),(-.014,-.035))]+[[-.014,-.014,0]]
for n in('neus','wang','nek'): print(n,json.dumps(globals()[n]).replace(' ',''))
