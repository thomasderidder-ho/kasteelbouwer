from beeld import *;from vorm import *
e=lambda **k:np.array([k.get(f'm{i}',0) for i in range(100)],float)
w1=toeval(6);w2=toeval(6,.75)+e(m0=.8);w3=toeval(6,.5)+toeval(13,.35)+e(m0=1.1);w4=toeval(1,.3)+toeval(6,.6)+e(m0=1)
k1=kind(hoofd(toeval(6,.4)+e(m0=1.3)),.75);k2=kind(hoofd(toeval(2,.6)+e(m0=1.8)),.75);k3=kind(hoofd(toeval(5,.6)+e(m0=1.5)),1);k4=kind(hoofd(toeval(10,.6)+e(m0=1.6)),.9)
teken([hoofd(w) for w in(w1,w2,w3,w4)]+[k1,k2,k3,k4],'/tmp/i3.jpg',yaw=(0,.75),kol=8,px=250,spp=12)
