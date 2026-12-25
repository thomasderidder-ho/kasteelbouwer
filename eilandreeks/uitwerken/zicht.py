"""bovenaanzicht met schaduw, hoogtelijnen en raster van 100 m: python3 zicht.py <map> [x0 z0 x1 z1]"""
import sys,json,os,numpy as np
from scipy import ndimage as nd
from PIL import Image,ImageDraw
m=sys.argv[1];q=np.load(m+'/land.npz');h=q['h'].astype(float);X0,Z0=int(q['X0']),int(q['Z0']);M=q['M'];gz,gx=np.gradient(h);n=1/np.sqrt(1+gx**2+gz**2);l=np.clip((gx*.6+gz*.45+.75)*n*1.35,.15,1.6)[...,None];st=np.hypot(gx,gz)
k=np.where((st>.75)[...,None],[.66,.62,.57],np.where((q['strand']>.4)[...,None]&(h<3)[...,None],[.85,.78,.6],[.47,.52,.33]));A=q['A'];k=np.where((A>9000)[...,None]&M[...,None],[.25,.45,.6],k);c=(np.floor(h/10)!=np.floor(nd.minimum_filter(h,3)/10))&M;k=np.where(c[...,None],k*.75,k)
im=np.where(M[...,None],k*l,np.array([.3,.5,.58])*(1+np.clip(h,-14,0)[...,None]/24));im=Image.fromarray(np.clip(im*255,0,255).astype(np.uint8));d=ImageDraw.Draw(im)
for x in range(-600,601,100):
    if 0<x-X0<h.shape[1]: d.line((x-X0,0,x-X0,h.shape[0]),fill=(255,255,255,40) if x else (255,200,0));d.text((x-X0+2,2),str(x),fill='white')
for z in range(-500,501,100):
    if 0<z-Z0<h.shape[0]: d.line((0,z-Z0,h.shape[1],z-Z0),fill=(255,255,255) if z else (255,200,0));d.text((2,z-Z0+2),str(z),fill='white')
if os.path.exists(m+'/plek.json'):
    J=json.load(open(m+'/plek.json'));p=lambda x,z:(x-X0,z-Z0);d.line([p(b[0],b[1]) for b in J['beek']],fill=(60,170,255),width=3)
    for b in J['bron']: x,y=p(*b);d.ellipse((x-4,y-4,x+4,y+4),fill=(60,170,240),outline='white')
    for a,v in J['aanleg'].items():
        x,y=p(v['x'],v['z']);d.text((x,y),a,fill='yellow',stroke_width=2,stroke_fill='black')
        for i,b in enumerate(v['kamp']): x,y=p(b['x'],b['z']);d.text((x-6,y-6),a+str(i+1),fill='white',stroke_width=2,stroke_fill='black')
if len(sys.argv)>3: a=[int(v) for v in sys.argv[2:6]];im=im.crop((a[0]-X0,a[1]-Z0,a[2]-X0,a[3]-Z0))
s=1600/im.width;im.resize((1600,int(im.height*s)),Image.LANCZOS).save(m+'/zicht.jpg',quality=88)
