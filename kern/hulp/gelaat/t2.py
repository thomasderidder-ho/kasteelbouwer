from beeld import *
P,I=Z['P'],Z['I'];teken([P+s*2*I[k] for k in range(8) for s in(-1,1)],'/tmp/i2.jpg',kol=8,px=250,spp=12)
