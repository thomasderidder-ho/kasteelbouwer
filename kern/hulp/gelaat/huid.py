"""Zet de vrije huidbeelden van MakeHuman (CC0) over op het gemeten hoofd: per beeldpunt van de nieuwe huidkaart de plaats op het hoofd, en daar de oude huid."""
import numpy as np, trimesh, sys
from PIL import Image
from scipy.ndimage import map_coordinates
from vorm import *
AB,AH=1536,1024
Mn=Z['M'];gez=Mn=='M_Face';ach=Mn=='M_BackHead';uvA=Z['uv'].copy()
def atlas(uv,achter): 
    u=uv.astype(float).copy()
    if achter: u[:,0]=(u[:,0]-np.floor(u[:,0].mean()))/3+2/3;u[:,1]=.5+u[:,1]*.5
    else: u[:,0]*=2/3
    return u
def rooster():
    """per beeldpunt: driehoek van ICT (3 punten) en gewichten"""
    I3=np.full((AH,AB,3),-1);W3=np.zeros((AH,AB,3),np.float32)
    for sel,ac in((gez,0),(ach,1)):
        Fq,Tq=Z['F'][sel],Z['T'][sel];t=Z['uv'][Tq].reshape(-1,2);q=atlas(t,ac).reshape(-1,4,2)*[AB,AH];q[...,1]=AH-q[...,1]
        for a in((0,1,2),(0,2,3)):
            for f,c in zip(Fq[:,a],q[:,a]):
                x0,y0=np.floor(c.min(0)-1.5).astype(int);x1,y1=np.ceil(c.max(0)+1.5).astype(int);x0,y0=max(0,x0),max(0,y0);x1,y1=min(AB-1,x1),min(AH-1,y1)
                if x1<x0 or y1<y0: continue
                X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);d=(c[1,0]-c[0,0])*(c[2,1]-c[0,1])-(c[2,0]-c[0,0])*(c[1,1]-c[0,1])
                if abs(d)<1e-9: continue
                w1=((X-c[0,0])*(c[2,1]-c[0,1])-(c[2,0]-c[0,0])*(Y-c[0,1]))/d;w2=((c[1,0]-c[0,0])*(Y-c[0,1])-(X-c[0,0])*(c[1,1]-c[0,1]))/d;w=np.stack([1-w1-w2,w1,w2],-1);bin_=w.min(-1);sub=I3[y0:y1+1,x0:x1+1];ws=W3[y0:y1+1,x0:x1+1];oud=np.where(sub[...,0]<0,-9,ws.min(-1));m=(bin_>-.6)&(bin_>oud)
                sub[m]=f;ws[m]=w[m]
    return I3,W3
if __name__=='__main__':
    p=np.load('pas.npz');M=np.load('mh.npz');I3,W3=rooster();m=I3[...,0]>=0;np.savez('rooster.npz',I3=I3,W3=W3);print(m.mean())
    A=(P0[:,[2,1,0]]*[1,1,-1])*p['k']+p['t'];pt=(A[I3[m]]*W3[m][...,None]).sum(1);K=p['K'];na,r=p['na'],p['r'];kop=M['kop'];kk=r[na[kop]];ok=(kk[:,0]!=kk[:,1])&(kk[:,1]!=kk[:,2])&(kk[:,0]!=kk[:,2]);kop=kop[ok]
    # mondholte en oogkas van MakeHuman niet: enkel vlakken die naar buiten kijken en dicht bij het gemeten hoofd liggen
    d=p['d'];go=(d[K]<.25).all(1);me=trimesh.Trimesh(p['Y'],K[go],process=False);kop=kop[go];cp,dd,ti=trimesh.proximity.closest_point(me,pt);bw=trimesh.triangles.points_to_barycentric(me.triangles[ti],cp);uv=(M['uv'][kop[ti]]*bw[...,None]).sum(1)
    su=.632+uv[:,0]*1024/560*(1.-.632);sv=.175+uv[:,1]*(.855-.175);np.savez('koppel.npz',m=m,su=su,sv=sv)
    S='/home/user/mhdeb/x/usr/share/makehuman/data/skins/textures/'
    for n in('young_lightskinned_female_diffuse2','middleage_lightskinned_female_diffuse2','young_lightskinned_male_diffuse2','middleage_lightskinned_male_diffuse2','old_lightskinned_female_diffuse2','old_lightskinned_male_diffuse2','young_lightskinned_female_diffuse','young_lightskinned_female_diffuse3','young_lightskinned_male_diffuse','young_lightskinned_male_diffuse3'):
        im=np.asarray(Image.open(S+n+'.png').convert('RGB')).astype(np.float32);h=im.shape[0];o=np.zeros((AH,AB,3),np.float32)
        for c in range(3): o[m,c]=map_coordinates(im[...,c],[sv*h-.5,su*h-.5],order=1,mode='nearest')
        Image.fromarray(o.clip(0,255).astype(np.uint8)).save(f'ruw-{n}.png')
