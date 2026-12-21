import {parseLevel,newState,place,runAll} from '../src/core.js';
import {SITE} from '../src/site.js';
SITE.map.forEach((r,i)=>{if(r.length!==20)console.log('row',i,r.length)});
const lv=parseLevel(SITE),s=newState(lv);
for(const [t,x,y,r] of SITE.build){const q=place(s,t,x,y,r||0);if(!q.ok)console.log('FAIL',t,x,y,r,q.why);}
const R=runAll(s);for(const r of R.res)console.log(r.g.t,r.ok,r.why);
let out='';for(let y=0;y<lv.H;y++){for(let x=0;x<lv.W;x++){const i=y*lv.W+x;out+=s.height[i]?String(s.height[i]):s.dug[i]?'=':lv.terrain[i][0];}out+='\n';}console.log(out);
