from maak import *
H=np.fromfile('/tmp/lava.bin','<f4').reshape(421,421);h=nd.map_coordinates(H,[Z+210,X+210],order=1,cval=-12)
Lb,k=nd.label(h>.3);M=Lb==1+int(np.argmax(nd.sum(np.ones_like(h),Lb,range(1,k+1))));zee=~M;D=nd.distance_transform_edt(M)*C;h=np.where(zee,-.6-np.minimum(26,nd.distance_transform_edt(zee)*C*.12),np.maximum(h,.5))
print(cijfers(dict(id='nu',steen='lava'),STEEN['lava'],h,zee,M,0*h,D,5))
