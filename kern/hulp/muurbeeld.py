# naadloos maken (snede langs de voegen) en verkleinen; wand 1024, kern 512
import numpy as np
from PIL import Image
def laad(n,s): return np.asarray(Image.open(n).convert('RGB').resize((s,s),Image.LANCZOS)).astype('float32')
def naad(A,ov): # A: h,w,c; maakt horizontaal naadloos: eerste ov kolommen overlappen met laatste ov
    h,w,_=A.shape; a=A[:,:ov]; b=A[:,w-ov:]; e=((a-b)**2).sum(2); C=e.copy()
    for y in range(1,h):
        p=C[y-1]; m=np.minimum(np.minimum(p,np.r_[p[1:],1e12]),np.r_[1e12,p[:-1]]); C[y]+=m
    x=int(C[-1].argmin()); S=np.zeros(h,int)
    for y in range(h-1,-1,-1):
        S[y]=x
        if y: l=max(0,x-1); x=l+int(C[y-1,l:x+2].argmin())
    X=np.arange(ov)[None]; k=np.clip((X-S[:,None])/3+.5,0,1)[...,None]
    R=A[:,:w-ov].copy(); R[:,:ov]=a*k+b*(1-k); return R
def beide(L,ov): # L: gestapelde kanalen
    A=naad(L,ov); return naad(A.transpose(1,0,2),ov).transpose(1,0,2)
for n,s,uit in (('m1',1180,1024),('k1',600,512)):
    k='m' if n=='m1' else 'k'; kl=laad(f't_{n}.png',s); no=laad(f'{k}n.png',s); ho=laad(f'{k}h.png',s)[...,:1]
    L=beide(np.concatenate([kl,no,ho],2),s//8); print(L.shape)
    f=lambda a:Image.fromarray(np.clip(a,0,255).astype('uint8')).resize((uit,uit),Image.LANCZOS)
    K=f(L[...,:3]); N=f(np.concatenate([L[...,3:5],L[...,6:7]],2)); K.save(f'{k}_kleur.webp',quality=82,method=6); N.save(f'{k}_vorm.webp',quality=84,method=6)
    W=Image.new('RGB',(uit*2,uit)); W.paste(K,(uit//2,0)); W.paste(K,(-uit//2,0)); W.paste(K,(3*uit//2,0)); W.save(f'{k}_naad.jpg'); a=np.asarray(K)/255; print(k,a.mean((0,1)))
