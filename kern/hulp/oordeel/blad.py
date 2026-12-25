# blad.py uit.jpg kolommen beeld... : zet beelden met volgnummer naast elkaar, van links naar rechts in de tijd
import sys; from PIL import Image, ImageDraw
uit,k,*L=sys.argv[1:];k=int(k);I=[Image.open(f).convert('RGB') for f in L];w=min(I[0].width,1920//k);h=I[0].height*w//I[0].width
B=Image.new('RGB',(k*w,(len(I)+k-1)//k*h))
for i,q in enumerate(I):
    q=q.resize((w,h),Image.LANCZOS);ImageDraw.Draw(q).text((5,3),str(i+1),fill=(255,255,0),stroke_width=2,stroke_fill=(0,0,0),font_size=18);B.paste(q,(i%k*w,i//k*h))
B.save(uit,quality=88);print(uit,B.size)
