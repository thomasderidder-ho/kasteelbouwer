const {R,B,land,KERN}=L; L.kamp('eik',0); L.leeg(); L.licht(0); const V=B.vogels,uit=[]; const b=V.arend(); if(!b)return [];
const p=[R.kamp.x+4,land.hoogte(R.kamp.x+4,R.kamp.z+22)+4,R.kamp.z+22]; for(let i=0;i<220;i++)L.licht(.1);
console.log('arend',b.x|0,b.y|0,b.z|0,'kamp',R.kamp.x,R.kamp.z); 
uit.push(L.zie({p,k:[b.x,b.y-14,b.z],fov:34})); for(const e of [0,30,30]){for(let i=0;i<e;i++)L.licht(.1);const q=[b.x+Math.cos(b.h.yaw)*3,b.y+(uit.length>2?1.5:-1.6),b.z+3.2];uit.push(L.zie({p:q,k:[b.x,b.y,b.z],fov:36},.001))}
const J={};for(let z=1;z<=300;z++){const {jaarplan}=await import('/kern/js/jaar1/zeldzaam.js').catch(()=>({}));if(!jaarplan)break;const w=Object.values(jaarplan(z,1));for(const s of ['vos','arend']){const n=w.filter(q=>q===s).length;J[s+n]=(J[s+n]||0)+1}}console.log(JSON.stringify(J)); return uit;
