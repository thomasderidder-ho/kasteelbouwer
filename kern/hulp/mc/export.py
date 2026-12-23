import numpy as np
U=np.load('/tmp/basis.npy',allow_pickle=True).item(); M=32; B=.62; N0=64
D={}
def harm(y,n=9):
    F=np.fft.rfft(y); F[n+1:]=0; return np.fft.irfft(F,len(y))
for g,u in U.items():
    if g=='op1': continue
    ph=np.arange(N0)/N0; r={}
    mid=lambda y:np.mean(y[int(.2*N0):int(.34*N0)]) if g!='ren' else np.mean(y[int(.2*N0):int(.4*N0)])
    r['knie']=np.degrees(u['knie']); r['voet']=np.degrees(u['voet']-mid(u['voet']))
    st=dict(traag=-7.2,gewoon=-3,vlot=0,ren=0,op2=-4,op3=-4)[g]; r['nik']=np.degrees(u['tnik'])-st
    for a in ['byaw','brol','tyaw','trol','kop','abd']: r[a]=np.degrees(u[a]-u[a].mean())
    r['sch']=np.degrees(u['sch'])+(0 if g[:2]!='op' else 8); r['el']=np.degrees(u['el'])
    r['bz']=(u['bz']-u['bz'].mean())*1000; r['bx']=(u['bx']-u['bx'].mean())*1000
    # zwaai: voortgang en hoogte van de enkel tussen teen los en hiel neer, 17 punten
    q=np.linspace(B,1,17); ak=np.interp(q,np.append(ph,1),np.append(u['ak'],1)); s=(ak-ak[0])/(1-ak[0]); ay=np.interp(q,np.append(ph,1),np.append(u['ay'],u['ay'][0])); lift=(ay-(ay[0]+(ay[-1]-ay[0])*s))
    ax=u['ax']; D[g]=dict(L=u['L'],h=u['h'],x0=(ax[0]+np.interp(B,ph,ax))/2,s=s*1000,lift=lift*1000,**{k:harm(v)[::2] for k,v in r.items()})
# bergaf: geen opname; afgeleid van traag stappen, met de verschillen die het onderzoek beschrijft (knie blijft gebogen en geeft mee, romp rechtop, korte pas)
t=D['traag']; ph=np.arange(M)/M; bult=lambda a,b,c:np.interp(ph,[0,a,b,c,1],[0,0,1,0,0])
af={k:(v.copy() if hasattr(v,'copy') else v) for k,v in t.items()}; af['h']=-.2; af['L']=1.35
af['knie']=harm(t['knie']+np.interp(ph,[0,.1,.35,.55,.7,.85,1],[3,12,17,32,6,-2,3])); v=af['voet']; af['voet']=harm(np.where(v<0,v*.55,v*.9)); af['nik']=af['nik']*0+ -5+3*np.cos(2*np.pi*(2*ph-.1)); af['x0']=.0; af['sch']=t['sch']*.6; af['el']=t['el']+14; af['brol']=t['brol']*1.2; D['af']=af
js=lambda v:'['+','.join(str(int(round(x*10)) if False else int(round(x))) for x in v)+']'
out='/* Kamp: hoe een mens stapt, uit echte bewegingsopnames. Gemaakt met meet/mc (niet met de hand wijzigen).\n   Bron: CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu (vrij te gebruiken, met vermelding; gemaakt met steun van NSF EIA-0196217), BVH-omzetting van B. Hahne.\n   Gemiddelde cyclus van teen tot teen per groep: traag 07/08, gewoon 35/16, vlot 39/08/07, ren 09/16/35, bergop 74 (18 % en 26 %). "af" is geen opname maar een afleiding van traag (knie geeft mee, romp rechtop).\n   Fase 0 = hiel neer, 0,62 = teen los. Hoeken in tienden van graden, lengtes in duizendsten van de beenlengte. s en lift: weg en hoogte van de enkel in de zwaai. */\nexport const STAND = .62, GANGDATA = {\n'
for g,d in D.items():
    out+=' %s: { L: %.2f, h: %.3f, x0: %.3f, '%(g,d['L'],d['h'],d['x0'])+', '.join(k+': '+js(np.array(v)*(1 if k in('s','lift','bz','bx') else 10)) for k,v in d.items() if k not in('L','h','x0'))+' },\n'
out+='};\n'; open('/home/user/kasteelbouwer/kern/js/kamp/gangdata.js','w').write(out); print(len(out)); 
for g,d in D.items(): print(g,'s',js(d['s']),'lift',js(d['lift']),'x0 %.3f'%d['x0'])
print(js(D['af']['knie'])); print(js(D['ren']['knie']),js(D['ren']['voet']),js(D['ren']['nik']))
