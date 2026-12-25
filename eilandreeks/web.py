import json,shutil,os
from reeks import REEKS,STEEN
c=json.load(open('uit/cijfers.json'));L=[]
for e in REEKS:
    st=STEEN[e['steen']]['naam'];L.append(dict(id=e['id'],naam=e['naam'],steen=st+(' en '+e['tweede'].lower() if e.get('tweede') else ''),groep=e['steen'],soort=e['soort'],tekst=e['tekst'],**{k:c[e['id']][k] for k in('lengte','breedte','top','ha','vlak','bos')}))
if any(e['id']=='m2' for e in REEKS):
    for l in L:
        if l['id']=='m2': l['steen']='Kalk op leisteen'
P=json.load(open('uit/plekken.json'))
for l in L: q=P[l['id']];l['aanleg']=q['aanleg'];l['dorp']=q['dorp'];l['bereik']=q['landklim'];l['mis']=q['mis']
json.dump(L,open('web/lijst.json','w'),ensure_ascii=False,indent=0)
shutil.copy('../kern/js/gebaren.js','web/gebaren.js') # zelfde vingerbesturing als het spel
