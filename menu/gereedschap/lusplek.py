import sys,glob,numpy as np
from PIL import Image
n=sys.argv[1];F=sorted(glob.glob(f'f-{n}/*.jpg'))[:-1] if n=='LIG' else sorted(glob.glob(f'f-{n}/*.jpg'))
box=(520,450,1500,870) if n=='LIG' else (0,780,720,1040)
A=[]
for f in F:
    im=Image.open(f).convert('L').crop(box);A.append(np.asarray(im.resize((im.width//4,im.height//4),Image.BOX),dtype=np.float32))
A=np.array(A)
h,w=A.shape[1:]
# vuur uitsluiten
m=np.ones((h,w),bool)
if n=='LIG': m[30:80,90:125]=False
else: m[20:50,70:100]=False
B=A[:,m];N=len(B);O=24
# afstand i..i+O tegen j..j+O, gemeten op 3 plaatsen
s=(B**2).sum(1);D=(s[:,None]+s[None]-2*B@B.T)/B.shape[1]
P=[]
for i in range(0,N-O):
  for j in range(i+192,N-O):
    P.append((max(D[i,j],D[i+12,j+12],D[i+O-1,j+O-1]),i,j))
P.sort();print(n,N,'buren',D[10,22].round(1))
seen=[]
for d,i,j in P:
    if all(abs(i-a)+abs(j-b)>20 for a,b in seen): seen.append((i,j));print(round(float(d),1),i,j,(j-i)/24)
    if len(seen)>9:break
# langste met goede afstand
for L in (240,288,336,384,432):
    q=[p for p in P if p[2]-p[1]>=L];print(L/24,[(round(float(a),1),i,j) for a,i,j in q[:1]])
print('huidig',D[0,min(480,N-1)])
