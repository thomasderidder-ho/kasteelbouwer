"""plat beeld van boven en doorsneden, om te ontwerpen"""
import sys,numpy as np
from PIL import Image,ImageDraw
from schuin import *
q=np.load(sys.argv[1]);h=q['h'];V=q['V'];c=C if h.shape[0]==nz else 1.;gz,gx=np.gradient(h,c);n=1/np.sqrt(1+gx**2+gz**2);l=np.clip((gx*.55+gz*.35+.75)*n,.12,1.2)   # zon uit het noordwesten
kl=np.array([[0,0,0],[214,206,178],[120,142,84],[196,178,140],[150,150,128]])[laagvan(h-V)].astype(float);st=np.hypot(gx,gz);gras=np.array([142,150,92.]);kl=np.where(((laagvan(h-V)==1)&(st<.35))[...,None],gras*1.05,kl)
im=np.where((h>0)[...,None],kl*l[...,None]*1.05,np.array([70,120,130.])*(1+np.clip(h,-20,0)[...,None]/40));o=Image.fromarray(np.clip(im,0,255).astype(np.uint8)).resize((1640,1010));d=ImageDraw.Draw(o)
for y in range(10,60,10): pass
P=Image.new('RGB',(1640,1010+330),(24,34,40));P.paste(o,(0,0));d=ImageDraw.Draw(P)
for k,zz in enumerate((-110,30,150)):
    j=int((zz-Z0)/c);b=1010+100+k*110;d.line([(0,b),(1640,b)],fill=(70,110,130))
    for g_,kleur in zip([0]+GRENS,[(230,220,190),(110,150,80),(200,170,120),(120,120,100)]): d.line([(x*1.5015,b-(vlak(np.array(x+X0*1.),np.array(zz*1.))+g_)*1.5) for x in range(0,NX,8)],fill=kleur)
    d.line([(i*c*1.5015,b-max(h[j,i],-10)*1.5) for i in range(h.shape[1])],fill=(255,255,255),width=2);d.text((4,b-90),f'z={zz}',fill=(255,255,255))
P.save(sys.argv[2])
