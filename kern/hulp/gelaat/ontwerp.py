from vorm import *
e=lambda **k:np.array([k.get(f'm{i}',0) for i in range(100)],float)
KOPPEN={'vrouw':lambda:hoofd(toeval(6,.75)+e(m0=.8)),'kind':lambda:kind(hoofd(toeval(2,.6)+e(m0=1.8)),.75,oog=1.05)}
