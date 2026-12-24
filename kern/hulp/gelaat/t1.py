from beeld import *;import sys
R=np.random.RandomState(3);P,I=Z['P'],Z['I'];L=[P]+[P+np.tensordot(R.randn(100),I,1) for _ in range(15)]
teken(L,'/tmp/i1.jpg',kol=8,px=250)
