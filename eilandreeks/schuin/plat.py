from beeld import *
q=dict(np.load('schuin.npz'));k=kleuren(q);h=q['h'];gz,gx=np.gradient(nd.gaussian_filter(h,.6));n=1/np.sqrt(1+gx**2+gz**2);l=np.clip((gx*.6+gz*.35+.75)*n*1.35,.2,1.6)[...,None]
im=np.where(q['M'][...,None],k**(1/1.6)*l,np.array([.36,.56,.6])*(1+np.clip(h,-13,0)[...,None]/22));Image.fromarray(np.clip(im*255,0,255).astype(np.uint8)).resize((1640,1010)).save('plat.png')
import json,os
from PIL import ImageDraw,ImageFont
if os.path.exists('schuin.json'):
    J=json.load(open('schuin.json'));im=Image.open('plat.png');d=ImageDraw.Draw(im);f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20);p=lambda x,z:((x-X0)*1.5,(z-Z0)*1.5)
    d.line([p(x,z) for x,z,y,a in J['beek'] if a>5000],fill=(70,150,200),width=3)
    for b in J['bron']: x,y=p(*b);d.ellipse((x-5,y-5,x+5,y+5),fill=(60,170,240),outline='white')
    for a,v in J['aanleg'].items():
        x,y=p(v['x'],v['z']);d.text((x-8,y-12),a,fill='yellow',font=f,stroke_width=3,stroke_fill='black')
        for i,k in enumerate(v['kamp']): x,y=p(k['x'],k['z']);d.text((x-12,y-10),a+str(i+1),fill='white',font=f,stroke_width=3,stroke_fill='black')
    im.save('plat.png')
