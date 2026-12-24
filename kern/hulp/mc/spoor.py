# Maakt kern/js/kamp/opname.js: python3 kern/hulp/mc/spoor.py kern/js/kamp/opname.js
import sys; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import numpy as np; from gesprek import lichaam
A,B,C=lichaam('18_08'),lichaam('19_08'),lichaam('18_09')
def stuk(u,a,b,yaw=1):
    r=[]; med=lambda k:np.median(u[k][a:b])
    for k in (0,1):
        c=u[f'c{k}'][a:b].copy(); y=c[:,1]; c[:,1]=np.where(y>.46,.46+(y-.46)*.38,y); h=np.maximum(0,np.abs(c[:,2])-.38); c[:,2]-=np.sign(c[:,2])*h*.5; r+=[c,u[f'fd{k}'][a:b],u[f'pd{k}'][a:b],u[f'pool{k}'][a:b]]
    kd=u['kopD'][a:b]
    r.append(np.stack([(u['nik'][a:b]-med('nik')),u['rol'][a:b]-med('rol'),yaw*np.clip(u['yaw'][a:b]-med('yaw'),-.3,.3),np.clip(u['kopK'][a:b]-med('kopK'),-.3,.35)*.8,np.clip(kd-np.median(kd),-.35,.35)*.8],1)); return np.concatenate(r,1)
def rijg(L,n=6):
    uit=L[0]
    for s in L[1:]:
        w=((np.arange(n)+1)/(n+1))[:,None]; w=w*w*(3-2*w); uit=np.concatenate([uit[:-n],uit[-n:]*(1-w)+s[:n]*w,s[n:]])
    n=8; w=((np.arange(n)+1)/(n+1))[:,None]; w=w*w*(3-2*w); uit[:n]=uit[-n:]*(1-w)+uit[:n]*w; return uit[:-n]   # rondlopend
S=rijg([stuk(B,3,205),stuk(A,119,168),stuk(C,0,24)]); T=rijg([stuk(A,4,112)])
print(S.shape,T.shape,'c-bereik',S[:,:3].min(0).round(2),S[:,:3].max(0).round(2),S[:,12:15].min(0).round(2),S[:,12:15].max(0).round(2),'lijf graden',np.degrees(np.abs(S[:,24:]).max(0)).round())
T=T[:,24:]
import base64; assert np.abs(S).max()<=1.27 and np.isfinite(S).all(); js=lambda M:"'"+base64.b64encode(np.round(M*100).astype(np.int8).tobytes()).decode()+"'"
open(sys.argv[1],'w').write('''/* Kamp: hoe mensen praten en luisteren, uit echte bewegingsopnames van twee mensen in gesprek. Gemaakt met kern/hulp/mc/spoor.py (niet met de hand wijzigen).
   Bron: CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu, opnames 18_08, 19_08 en 18_09 (vrij te gebruiken, met vermelding; gemaakt met steun van NSF EIA-0196217), BVH-omzetting van B. Hahne.
   Twaalf beelden per seconde, in honderdsten, één byte per getal. PRAAT: per hand plek, vingers, handpalm en elleboog in het assenstelsel van de borst (24 getallen), dan vijf hoeken van het lijf. LUISTER: enkel die vijf hoeken.
   Handen boven de borst en ver opzij zijn getemperd: de opname was wat toneelmatig. */
const HZ = 12, los = s => new Int8Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer), PRAAT = los('''+js(S)+'''), LUISTER = los('''+js(T)+''');
const lees = (A, n, id, t, uit) => { const N = A.length / n, x = ((t * HZ + id * 61.7) % N + N) % N, i = Math.floor(x), w = x - i, a = i * n, b = (i + 1) % N * n; for (let k = 0; k < n; k++) uit[k] = (A[a + k] * (1 - w) + A[b + k] * w) / 100; return uit; }, bufP = new Float32Array(29), bufL = new Float32Array(5);
/* wie spreekt: { hand: [links, rechts], lijf: { buig, zij, draai, kopK, kopD } }; id kiest waar in de opname hij begint en of hij links- of rechtshandig praat */
export function praatOpname(id, t) { const v = lees(PRAAT, 29, id, t, bufP), om = id % 3 === 1, H = o => { const s = om ? -1 : 1, d = q => [v[o + q], v[o + q + 1], v[o + q + 2] * s]; return { c: d(0), fd: d(3), pd: d(6), pool: d(9) }; }; return { hand: om ? [H(12), H(0)] : [H(0), H(12)], lijf: lijfVan(v, 24, om) }; }
export const luisterOpname = (id, t) => lijfVan(lees(LUISTER, 5, id, t, bufL), 0, id % 3 === 1);
const lijfVan = (v, o, om) => { const s = om ? -1 : 1; return { buig: v[o], zij: v[o + 1] * s, draai: -v[o + 2] * s, kopK: v[o + 3], kopD: -v[o + 4] * s }; };
''')
