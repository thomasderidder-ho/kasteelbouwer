import { generateWorld, resourceMap } from '/mnt/project-files/kasteel/wereld/js/world.js';
import { plekken, verrijk } from '/home/user/kasteel/eco/plekken.js';
const w = generateWorld(8, { natuur: true }), r = resourceMap(w); verrijk(w, r);
const c = plekken(w, r)[0][1];
for (const M of [1,2,3,4,6]) { const seen=new Uint8Array(r.N), q=[c]; seen[c]=1; for (let k=0;k<q.length;k++){const i=q[k]; for(const j of w.nb[i]) if(!seen[j]&&!r.zee[j]&&Math.abs(r.lev[j]-r.lev[i])<=M){seen[j]=1;q.push(j);} } console.log('dh<=',M,'bereik',q.length,'uitgang', r.uitgang.filter(u=>seen[u]).length); }
const h=new Array(12).fill(0); for(let i=0;i<r.N;i++) if(!r.zee[i]) h[Math.min(11,r.helling[i])]++; console.log('helling histogram',h.join(' '));
import * as WG from '/home/user/kasteel/eco/wegen.js';
const W = WG.wegenStaat(r); const f = WG.reisveld(r, w.nb, W, c, 'voet', 400); let n=0; for (let i=0;i<r.N;i++) n+= f.d[i]<Infinity; console.log('dijkstra voet bereik', n);
const j = w.nb[c][0]; console.log('stap', WG.stap(r, W, c, j, 'voet'), r.lev[c], r.lev[j], r.rivier[j], r.zee[j]);
{ let inf=0, cnt=0; const reach = new Set(); for (let i=0;i<r.N;i++) if (f.d[i]<Infinity) reach.add(i);
  for (const i of reach) for (const j of w.nb[i]) if (!reach.has(j)) { cnt++; const s = WG.stap(r, W, i, j, 'voet'); if (cnt<6) console.log('rand', i, j, s, r.lev[i], r.lev[j], r.rivier[j], r.zee[j], f.d[i]); } }
