import json,base64,numpy as np
J=json.load(open('/home/user/kasteelbouwer/kern/mens/mens.json')); b=lambda s,t: np.frombuffer(base64.b64decode(s),t)
i16=lambda o: b(o['d'],'<i2').astype(float)*o['m']/32767
P=i16(J['P']).reshape(-1,3); UV=b(J['uv'],'<u2').reshape(-1,2)/65535; B=b(J['B'],np.uint8).reshape(-1,4); W=b(J['W'],np.uint8).reshape(-1,4)
DEEL={k:b(v,'<u2').reshape(-1,3) for k,v in J['deel'].items()}; LICHT={k:b(v,'<u2').reshape(-1,3) for k,v in J['licht'].items()}; VORM={k:i16(v).reshape(-1,3) for k,v in J['vorm'].items()}; BOT=J['bot']
