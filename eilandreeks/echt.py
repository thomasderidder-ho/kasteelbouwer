"""echte eilanden, verkleind tot 1 km lengte (hoogte even sterk), in dezelfde tekenstijl: voor de blinde vergelijking"""
import numpy as np,maak
from maak import *
for i,(nm,st) in enumerate([('Giannutri','kalk'),('Zannone','leisteen'),('Port-Cros','leisteen'),('Ventotene','tuf'),('Levanzo','kalk'),('Porquerolles','leisteen'),('Linosa','lava'),('Gorgona','leisteen')]):
    q=np.load(f'dem/{nm}.npz');H=q['H'];m=float(q['m']);ys,xs=np.nonzero(H>0);P=np.stack([xs,ys])*1.;L=max(np.ptp(P[0]*math.cos(t)+P[1]*math.sin(t)) for t in np.arange(0,3.14,.05));f=1000/(L*C);t=[max(range(60),key=lambda k:np.ptp(P[0]*math.cos(k/19)+P[1]*math.sin(k/19)))][0]/19
    cy,cx=ys.mean(),xs.mean();s_=1/f;u=X/C*s_;v=Z/C*s_;h=nd.map_coordinates(H,[cy+u*math.sin(t)+v*math.cos(t),cx+u*math.cos(t)-v*math.sin(t)],order=1,cval=-5)*(1000/(L*m))
    zee=h<=.3;Lb,k=nd.label(~zee);M=Lb==1+int(np.argmax(nd.sum(np.ones_like(h),Lb,range(1,k+1))));zee=~M;D=nd.distance_transform_edt(M)*C;fr=nd.gaussian_filter(M*1.,11);bk=fr[tuple(nd.distance_transform_edt(M,return_indices=True)[1])];h=np.where(zee,-.6-np.minimum(26,nd.distance_transform_edt(zee)*C*.12),np.maximum(h,.5)+(ruis(i,20,3)-.5)*1.5)
    h=np.where(M,np.maximum(h,.4),h);print(nm,cijfers(dict(id=f'x{i}',steen=st),STEEN[st],h,zee,M,glad(.5,.61,bk),D,500+i))
