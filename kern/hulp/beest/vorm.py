"""Gereedschap om een dier te boetseren als afstandsveld (elk punt weet hoe ver het van de huid ligt). x = vooruit, y = omhoog, z = rechts, in meter. Enkel de rechterhelft wordt gemaakt en dan gespiegeld."""
import numpy as np
A=lambda *q: np.array(q,float)
def nrm(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*h*k/6
def smax(a,b,k): return -smin(-a,-b,k)
def assen(d,op=(0,0,1)):   # d = lengteas; tweede as zo dicht mogelijk bij z
    d=nrm(A(*d)); z=A(*op); z=nrm(z-d*(z@d)); return np.stack([d,np.cross(z,d),z])
def ei(P,c,r,d=(1,0,0),op=(0,0,1)):   # ellipsoide: r = (langs d, dwars in het vlak, langs z)
    q=(P-A(*c))@assen(d,op).T; r=A(*r); k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1); return k0*(k0-1)/np.maximum(k1,1e-6)
def lid(P,a,b,ra,rb,op=(0,0,1)):   # been- of spierstuk van a naar b; ra, rb = (dwars in het vlak, langs z)
    a,b=A(*a),A(*b); l=np.linalg.norm(b-a); q=(P-a)@assen(b-a,op).T; t=np.clip(q[...,0]/l,0,1); s=t*t*(3-2*t)*.5+t*.5; r1=ra[0]+(rb[0]-ra[0])*s; r2=ra[1]+(rb[1]-ra[1])*s; e=(q[...,0]-t*l); k0=np.sqrt((q[...,1]/r1)**2+(q[...,2]/r2)**2+(e/np.minimum(r1,r2))**2); k1=np.sqrt((q[...,1]/r1**2)**2+(q[...,2]/r2**2)**2+(e/np.minimum(r1,r2)**2)**2); return k0*(k0-1)/np.maximum(k1,1e-6)
def glad(a,b,v): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
class Ruis:
    """zachte ruis in de ruimte, -1..1"""
    def __init__(s,z=1,n=48): 
        from scipy import ndimage as nd
        s.g=np.random.default_rng(z).standard_normal((n,n,n)).astype(np.float32); s.n=n; s.nd=nd
    def __call__(s,P,f): return s.nd.map_coordinates(s.g,(P*f).reshape(-1,3).T,order=1,mode='grid-wrap',prefilter=False).reshape(P.shape[:-1])
