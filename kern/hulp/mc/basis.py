import sys; sys.path.insert(0,'/home/user/meet/mc'); import numpy as np, json, gang; from gang import analyse,NM,N0
gang.TMIN=.5
G={'ren':['09_01','09_02','16_35','16_36','16_45','16_46','35_17','35_18','35_19','35_20','35_21','35_22','35_23','35_24'],'traag':['07_04','07_05','08_04'],'gewoon':['35_01','35_02','35_03','35_04','35_05','35_06','35_07','35_08','35_10','16_15','16_16'],'vlot':['39_01','39_02','39_03','39_04','08_01','08_02','07_01','07_02'],'op1':['74_14','74_15'],'op2':['74_16','74_17'],'op3':['74_18','74_19']}
k=NM.index; uit={}; M=32; B=.62
def harm(y,n):
    F=np.fft.rfft(y); F[n+1:]=0; return np.fft.irfft(F,len(y))
for g,L in G.items():
    C=[c for f in L for c in analyse('/tmp/mc/%s.bvh'%f)]; print(g,[round(float(c[0]),2) for c in C][:40]); ar=np.array([c[5] for c in C]); med=np.median(ar,0); d=np.abs(ar-med).mean((1,2)); C=[c for c,q in zip(C,d) if q<=np.median(d)*1.6+1e-9]; ar=np.array([c[5] for c in C]); m=ar.mean(0)
    lo,hi=(16,36) if g=='ren' else (24,52)
    # teen los: voethoek op zijn laagst
    to=np.array([np.argmin(a[k('voet')][lo:hi])+lo for a in ar])/N0; b=to.mean()
    if g=='ren':
        b=.28; r=5; ak0=m[k('ak')]; a2=np.append(ak0,ak0+1)[r:r+N0]; m=np.roll(m,-r,1); m[k('ak')]=a2-a2[0]; m[k('ay')]-=m[k('ay')][0]
    # herverdelen: teen los op B
    ph=np.arange(N0)/N0; src=np.where(ph<B,ph/B*b,b+(ph-B)/(1-B)*(1-b)); ip=lambda y,per=True:np.interp(src,np.append(ph,1),np.append(y,y[0] if per else 1))
    q={n:ip(m[k(n)]) for n in NM if n!='ak'}; ak=ip(m[k('ak')],False)
    v=np.mean([c[0] for c in C]); LL=np.mean([c[1] for c in C]); st=np.mean([c[2] for c in C]); print(g,len(C),'v %.2f L %.2f helling %.3f T %.2f b %.3f'%(v,LL,st,np.mean([c[3] for c in C]),b))
    for n in ['knie','voet','heup','ax','ay','bx','bz','bh','byaw','brol','tyaw','trol','tnik','kop','sch','el','abd']: 
        s=1 if n in('ax','ay','bx','bz','bh') else 57.3; print('  %5s'%n,' '.join(('%6.3f' if s==1 else '%6.1f')%(x*s) for x in q[n][::4]))
    print('     ak',' '.join('%6.3f'%x for x in ak[::4])); uit[g]=dict(L=LL,h=st,b=b,**{n:q[n] for n in q},ak=ak)
np.save('/tmp/basis.npy',uit,allow_pickle=True)
