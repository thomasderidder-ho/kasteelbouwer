"""De vast ontworpen gezichten. Elk gezicht is een gekozen mengsel van de gemeten vormen; m0 loopt van man (min) naar vrouw (plus)."""
from vorm import *
e=lambda **k:np.array([k.get(f'm{i}',0) for i in range(100)],float);ZG=(np.arange(100)>0)
v=lambda k,s,g:hoofd(toeval(k,s)*ZG+e(m0=g))
KOPPEN={'vrouw':lambda:hoofd(toeval(6,.75)+e(m0=.8)),'kind':lambda:kind(hoofd(toeval(2,.6)+e(m0=1.8)),.75,oog=1.05),
 'vrouw2':lambda:v(5,.7,1.4),'man':lambda:v(9,.75,-1.1),'man2':lambda:v(2,.7,-1.0),'man3':lambda:v(5,.85,-1.3),
 'oudvrouw':lambda:oud(v(18,.75,1.1),.85),'oudman':lambda:oud(v(4,.8,-1.0),1.25),'oudman2':lambda:oud(v(16,.75,-.9),1.15),
 'meisje':lambda:kind(v(5,.6,1.8),.75,oog=1.05),'meisje2':lambda:kind(v(12,.6,1.8),.65,oog=1.05),'kind2':lambda:kind(v(10,.6,1.3),.62,oog=1.05)}
