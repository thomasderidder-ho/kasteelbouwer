import json,base64,numpy as np
j=json.load(open('/home/user/kasteelbouwer/kern/mens/mens.json'));b=lambda s,t:np.frombuffer(base64.b64decode(s),t);i16=lambda o:b(o['d'],np.int16)*o['m']/32767
P=i16(j['P']).reshape(-1,3);kop=b(j['deel']['kop'],np.uint16).reshape(-1,3);V={k:i16(v).reshape(-1,3) for k,v in j['vorm'].items()};uv=b(j['uv'],np.uint16).reshape(-1,2)/65535
G={}
for k,g in j['gezicht'].items(): d=np.zeros_like(P);d[b(g['i'],np.uint16)]=b(g['d'],np.int8).reshape(-1,3)*g['m']/127;G[k]=d
oog={k:v for k,v in j['oog'].items()}
np.savez('mh.npz',P=P,kop=kop,uv=uv,fY=V['fY'],B=b(j['B'],np.uint8).reshape(-1,4),W=b(j['W'],np.uint8).reshape(-1,4),oogL=np.array(list(oog.values())[0]),oogR=np.array(list(oog.values())[1]),oog=b(j['deel']['oog'],np.uint16).reshape(-1,3),wimper=b(j['deel']['wimper'],np.uint16).reshape(-1,3),**{'g_'+k:v for k,v in G.items()},**{'v_'+k:v for k,v in V.items()})
print(list(oog),j['bot'][:20],j['n'],j['huid'],len(np.unique(kop)),len(kop),len(b(j['licht']['kop'],np.uint16))//3)
Q=P+V['fY'];q=Q[np.unique(kop)];print(q.min(0),q.max(0));u=np.unique(kop)
for k in('mondhoek','ooghoek','neuspunt','oogver','oor','kinvoor','mondbreed','ooggroot'):
    m=np.linalg.norm(G[k],axis=1);i=np.argsort(-m)[:6];print(k,i,(Q[i]*100).round(1).tolist()[:4])
for k in oog: print(k,(Q[oog[k]].mean(0)*100).round(2))
