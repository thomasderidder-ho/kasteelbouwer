import sys
from PIL import Image
u,c,*L=sys.argv[1:];c=int(c);w=1800//c;h=w*72//100;W=Image.new('RGB',(w*c,h*((len(L)+c-1)//c)))
for i,f in enumerate(L):
    try: W.paste(Image.open(f).resize((w,h)),(i%c*w,i//c*h))
    except Exception as e: print(f,e)
W.save(u,quality=88)
