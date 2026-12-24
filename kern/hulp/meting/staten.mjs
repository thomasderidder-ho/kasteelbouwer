/* Speelt een braaf jaar zonder beeld en bewaart de standen waarmee de meetpagina werkt.   node kern/hulp/meting/staten.mjs   (±20 s)
   Opnieuw doen als de regels zo veranderen dat een oude stand niet meer opent */
import { registerHooks } from 'node:module'; import fs from 'fs';
import {fileURLToPath} from 'node:url';
const H=fileURLToPath(new URL('.',import.meta.url)),W=fileURLToPath(new URL('../../../',import.meta.url)), uit=H+'staten.json', plek=process.argv[2]||'eik';
globalThis.__jaar1=globalThis.__corsica=true;registerHooks({resolve(s,c,v){const r=v(s,c);return r.url.endsWith('/ronde/js/land.js')?{...r,url:'file://'+W+'kern/js/jaar1/land.js'}:r;}});
const Q=await import(W+'ronde/js/jaar.js'),RT=await import(W+'ronde/js/ritme.js'),SP=await import('../vooruit/speler.mjs');await SP.klaar(W+'ronde/js/');
const R=Q.nieuw(3),S={};let n0=0;while(R.fase!=='kiezen'&&n0++<20000)Q.stap(R,.1);Q.kiesKamp(R,plek);
const bew=n=>{S[n]=JSON.parse(JSON.stringify(Q.inpakken(R)));console.log(n,R.fase,'sz',R.sz,'t',R.t.toFixed(2),R.plannen.map(p=>p.soort+(p.klaar!=null?'+':p.vernield?'x':'-')).join(' '),'wie',R.wie.filter(w=>!w.uit).length);};
for(let s=0;s<6;s++){SP.speel(Q,R);/* het zomerveld staat er zeker: het is het zwaarste veld van het jaar */if(s===0)for(const p of R.plannen)if(p.soort==='moes')p.gezet=p.delen.map(()=>true);for(let i=0;i<60;i++)Q.stap(R,.1);if(s===0)bew('plan0');if(s===2)bew('plan2');Q.begin(R);let n=0,a=0,b=0;while(R.fase!=='avond'&&n++<6000){Q.stap(R,.1);if(R.wacht&&n%50===0)RT.antwoord(R,0);R.nieuws.length=0;if(!a&&R.fase==='uitvoeren'&&R.t>.5){a=1;bew('werk'+s);}if(!b&&R.fase==='storm'&&R.st>20){b=1;bew('storm');}}
 for(let i=0;i<100;i++)Q.stap(R,.1);bew('avond'+s);Q.verder(R);}
for(const k in S)if(!/^(werk\d|storm|avond5)$/.test(k))delete S[k];fs.writeFileSync(uit,JSON.stringify(S));
