/* Een heel jaar op de regels alleen, zonder beeld, in enkele seconden: node ronde/hulp/jaarsnel.mjs <map van de versie> [eik|den|kurk] [zaad] [seconden plannen] [tempo]
   lp = % dat loopt, per tien seconden (eerst het plannen, dan na Begin). klaar = wanneer het laatste werk af was. av = de avond: hoeveel mensen bezig zijn, praten, en hoe vaak iemand ergens anders naar kijkt */
import fs from 'fs'; import os from 'os'; import path from 'path'; import { pathToFileURL } from 'url';
const [,, V, boom = 'eik', zaad = '7', PT = '60', TE = '.55'] = process.argv, map = fs.mkdtempSync(path.join(os.tmpdir(), 'jaarsnel-')); process.on('exit', () => fs.rmSync(map, { recursive: true, force: true }));
for (const d of ['ronde/js', 'kern/js']) fs.cpSync(path.join(V, d), path.join(map, d), { recursive: true }); fs.copyFileSync(path.join(V, 'kern/hulp/vooruit/speler.mjs'), path.join(map, 'speler.mjs')); fs.writeFileSync(path.join(map, 'package.json'), '{"type":"module"}');
const B = pathToFileURL(map + '/ronde/js/').href;
const Q=await import(B+'jaar.js'),SM=await import(B+'samen.js'); const SP=await import(pathToFileURL(map + '/speler.mjs').href); await SP.klaar(B);
const R=Q.nieuw(+zaad); R.ontdekt=['eik','den','kurk']; Q.kiesKamp(R,boom); const T=+TE,e=.1; R.tempo=T; const u={V,boom,zaad,lp:{},klaar:[],belofte:[],eten:[],av:[]};
const al=()=>[...R.wie,...R.kinderen].filter(w=>!w.uit&&!w.binnen); let was=new Map();
const loopt=()=>{let n=0,k=0;for(const w of al()){const q=was.get(w);if(q){k++;if(Math.hypot(w.x-q[0],w.z-q[1])/e>.12)n++;}was.set(w,[w.x,w.z]);}return [n,k];};
let g=null; const doe=(s)=>{for(let t=0;t<s;t+=e){Q.stap(R,e*R.tempo);R.nieuws.length=0;if(R.wacht)R.wacht=null;const [n,k]=loopt();g?.(t,n,k);}};
const DOE=new Set(['eten','reiken','scheppen','vuur','kleren','snijden','vlechten','aaien','kloppen','rekken']);
for(let s=0;s<6&&R.fase==='plannen';s++){ const pl=[];SP.speel(Q,R); let a=[]; g=(t,n,k)=>a.push(n/k); doe(+PT); pl.push(...[0,1,2,3,4,5].map(i=>a.slice(i*100,i*100+100)).map(q=>q.length?Math.round(100*q.reduce((x,y)=>x+y,0)/q.length):'')); 
 Q.begin(R); a=[]; doe(60); u.lp['s'+s]='plan '+pl.join(' ')+' | begin '+[0,1,2,3,4,5].map(i=>a.slice(i*100,i*100+100)).map(q=>Math.round(100*q.reduce((x,y)=>x+y,0)/q.length)).join(' ');
 g=null; R.tempo=1; let laatst=0,vol=R.plannen.filter(p=>p.klaar!=null).length; const bel=R.plannen.filter(p=>p.belofte===R.nu),nu=R.nu; let n=0; while(['uitvoeren','storm'].includes(R.fase)&&n++<4000){ Q.stap(R,e);R.nieuws.length=0;if(R.wacht)R.wacht=null; const k=R.plannen.filter(p=>p.klaar!=null).length;if(k>vol){vol=k;laatst=R.t;} } R.tempo=T;
 u.klaar.push(+laatst.toFixed(2)); u.eten.push(+R.eten.toFixed(2)); u.belofte.push(bel.filter(p=>p.klaar!=null).length+'/'+bel.length);
 if(R.fase==='avond'){ doe(45); const h={doet:0,twee:0,praat:0,eet:0,lk:0,n:0,max:0,ge:0}; const kw=new Map(); const m=[]; const per=new Set(); for(let t=0;t<120;t+=e){Q.stap(R,e*T);R.nieuws.length=0; const l=al(),d=l.filter(w=>DOE.has(w.bezig)&&w.zit),pr=l.filter(w=>w.praat>.3); let c=0; for(const w of l){const o=kw.get(w); if(o!==undefined&&o!==w.kijk)c++; kw.set(w,w.kijk);} for(const w of d) if(w.bezig==='eten')per.add(w); h.n++;h.doet+=d.length;h.praat+=pr.length;h.lk+=c;h.max=Math.max(h.max,c); m.push(d.length+pr.filter(w=>!d.includes(w)).length);} m.sort((a,b)=>a-b); u.av.push(`bezig ${(h.doet/h.n).toFixed(1)} praat ${(h.praat/h.n).toFixed(1)} samen mediaan ${m[m.length>>1]} p95 ${m[m.length*.95|0]} blikwissels/s ${(h.lk/120).toFixed(2)} max tegelijk ${h.max} aten ${per.size}`); }
 Q.verder(R); }
u.eind=R.fase+R.nu; u.klaarN=R.plannen.filter(p=>p.klaar!=null&&!p.vernield).length; u.moed=R.moed;u.weg=R.welzijn.weg.length;u.nan=al().filter(w=>!Number.isFinite(w.x)).length; console.log(JSON.stringify(u,null,1));
