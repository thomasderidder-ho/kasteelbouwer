import sys; sys.path.insert(0,'/home/user/meet/mc'); import numpy as np, glob, json; from bvh import lees
N0=64; TMIN=.7; NM=['bh','bz','bx','byaw','brol','bnik','tyaw','trol','tnik','kop','sch','el','abd','ax','ay','ak','voet','knie','heup']
def hoek(v,f,u): return np.arctan2((v*f).sum(-1),(v*u).sum(-1))
def analyse(fn, helling=False):
    N,P,R,dt=lees(fn); P=P[1:]*.056444; R=R[1:]; U=np.array([0,1.,0]); h=P[:,N['Hips']]
    s=int(.12/dt); F=np.zeros_like(h); w=int(.5/dt); 
    d=h[-1]-h[0]; d[1]=0; d/=np.linalg.norm(d); F=np.tile(d,(len(h),1)); Z=np.cross(F,U)  # Z = rechts
    def p(n): return P[:,N[n]]
    LL=np.linalg.norm(p('LeftUpLeg')[0]-p('LeftLeg')[0])+np.linalg.norm(p('LeftLeg')[0]-p('LeftFoot')[0])
    hc=(p('LeftUpLeg')+p('RightUpLeg'))/2
    ev={}
    for k in ['Left','Right']:
        r=((p(k+'Foot')-hc)*F).sum(1); r=np.convolve(np.pad(r,6,'edge'),np.ones(13)/13,'valid'); ev[k]=[i for i in range(20,len(r)-20) if r[i]==r[i-20:i+21].max() and r[i]>.25*LL]
    out=[]
    for k,o,sg in [('Left','Right',1),('Right','Left',-1)]:
        for a,b in zip(ev[k],ev[k][1:]):
            T=(b-a)*dt
            if not TMIN<T<1.9: continue
            q=np.linspace(a,b,N0,endpoint=False); I=lambda v:np.array([np.interp(q,np.arange(len(v)),v[:,c]) for c in range(v.shape[1])]).T if v.ndim>1 else np.interp(q,np.arange(len(v)),v)
            c={}; fw=lambda v:(v*F).sum(1); zz=lambda v:(v*Z).sum(1)*sg
            L=((hc[b]-hc[a])*F[a]).sum(); stijg=(p(k+'Foot')[b,1]-p(k+'Foot')[a,1])/L
            u=np.arange(N0)/N0; y=I(hc[:,1]); y0=I(p(k+'Foot')[:,1]); 
            grond=p(k+'Foot')[a,1]+ (stijg*L)*u  # vlak door enkel
            c['bh']=(y-grond)/LL; x=I(fw(hc)); c['bx']=(x-x[0]-L*u)/LL; c['bx']-=c['bx'].mean(); z=I(zz(hc)); z2=np.linspace(z[0],np.interp(b,np.arange(len(hc)),zz(hc)),N0,endpoint=False); c['bz']=(z-z2)/LL; c['bz']-=c['bz'].mean()
            bek=(p('LeftUpLeg')-p('RightUpLeg')); sc=(p('LeftArm')-p('RightArm'))
            yaw=lambda v:np.arctan2(fw(v),-(v*Z).sum(1))*sg; rol=lambda v:np.arcsin((v[:,1])/np.linalg.norm(v,axis=1))*sg
            c['byaw']=I(yaw(bek)); c['brol']=I(rol(bek)); c['tyaw']=I(yaw(sc)); c['trol']=I(rol(sc))
            rug=p('Neck')-hc; c['tnik']=I(hoek(rug,F,U)); c['bnik']=I(hoek(p('Spine1')-p('LowerBack') if np.linalg.norm(p('Spine1')[0]-p('LowerBack')[0])>1e-3 else p('Spine1')-hc,F,U)); c['kop']=I(hoek(p('Head')-p('Neck'),F,U))
            for i in 'x': pass
            ba=p(k+'ForeArm')-p(k+'Arm'); oa=p(k+'Hand')-p(k+'ForeArm'); c['sch']=I(np.arctan2(fw(ba),-ba[:,1])); c['el']=I(np.arccos(np.clip((ba*oa).sum(1)/np.linalg.norm(ba,axis=1)/np.linalg.norm(oa,axis=1),-1,1))); c['abd']=I(np.arctan2(-zz(ba),-ba[:,1]))
            en=p(k+'Foot'); hp=p(k+'UpLeg'); kn=p(k+'Leg'); c['ax']=I(fw(en-hp))/LL; c['ay']=(I(en[:,1])-grond)/LL; c['ak']=(I(fw(en))-I(fw(en))[0])/L
            t=p(k+'ToeBase')-en; ang=np.arctan2(t[:,1],fw(t)); c['voet']=I(ang)
            d1=kn-hp; d2=en-kn; c['heup']=I(np.arctan2(fw(d1),-d1[:,1])); c['knie']=I(np.arccos(np.clip((d1*d2).sum(1)/np.linalg.norm(d1,axis=1)/np.linalg.norm(d2,axis=1),-1,1)))
            out.append((L/T,L/LL,stijg,T,LL,np.array([c[n] for n in NM])))
    return out
if __name__=='__main__':
    for f in sys.argv[1:]:
        for v,l,s,T,LL,c in analyse('/tmp/mc/%s.bvh'%f): 
            k=NM.index; print(f,'v %.2f L/been %.2f stijg %.2f T %.2f'%(v,l,s,T),'heuph %.3f..%.3f'%(c[k('bh')].min(),c[k('bh')].max()),'romp %.0f'%np.degrees(c[k('tnik')].mean()),'knie0 %.0f max %.0f'%tuple(np.degrees([c[k('knie')][0],c[k('knie')].max()])),'voet %.0f..%.0f'%tuple(np.degrees([c[k('voet')].min(),c[k('voet')].max()])),'arm %.0f'%np.degrees(np.ptp(c[k('sch')])))
