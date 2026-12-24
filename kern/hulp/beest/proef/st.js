/* studio: de twee dieren naast elkaar op een open plek, van opzij, schuin voor en kop */
const {R,B,land,KERN}=L; L.kamp('eik',0); L.leeg(); R.sz=3; R.t=.45; R.fase='uitvoeren'; L.licht(0); for(const w of [...R.wie,...R.kinderen,...R.honden])w.uit=true; const W=B.wild,uit=[];
let best=null,bs=-1;for(let x=-60;x<70;x+=4)for(let z=-60;z<60;z+=4){if(land.hoogte(x,z)<2||land.helling(x,z).s>.18||land.totBeek(x,z)<5)continue;let m=20;for(const p of KERN.planten.P){if(p.weg)continue;const d=Math.hypot(p.x-x,p.z-z)-(KERN.planten.S[p.s].r||1)*p.sx;if(d<m)m=d}if(m>bs){bs=m;best={x,z}}} W.zetPlek(best);
for(const [w,D,h] of [['zeug',2.1,.5],['vos',1.25,.3]]){W.stop();const b=w==='vos'?W.vos():W.zwijnen('zeug');if(!b){console.log('T geen',w);continue}
 b.x=best.x;b.z=best.z;b.a=.6;if(w==='vos')b.plan=[['kijkx',99,0]];else{b.w=1e9;b.op=true;b.doel=[b.x,b.z]}for(let i=0;i<9;i++)L.licht(.1);const y=land.hoogte(b.x,b.z);
 const f=(a,d,o,k,fo)=>uit.push(L.zie({p:[b.x+Math.cos(b.a+a)*d,y+o,b.z+Math.sin(b.a+a)*d],k:[b.x+Math.cos(b.a)*k[0],y+k[1],b.z+Math.sin(b.a)*k[0]],fov:fo},.001));
 f(1.35,D*1.15,h*1.5,[w==='vos'?-.08:.05,h*.85],34);f(.55,D,h*1.5,[.1,h*.9],32);f(.9,D,h*1.45,[w==='vos'?.33:.55,w==='vos'?.36:.46],w==='vos'?14:19)}
{W.stop();const b=W.zwijnen('groot');b.x=best.x;b.z=best.z;b.a=.6;b.w=1e9;b.op=false;b.doel=[b.x+6,b.z+4];for(let i=0;i<14;i++)L.licht(.1);const y=land.hoogte(b.x,b.z);uit.push(L.zie({p:[b.x+Math.cos(b.a+1.1)*3,y+.9,b.z+Math.sin(b.a+1.1)*3],k:[b.x,y+.4,b.z],fov:32},.001));
W.stop();const m=W.zwijnen('zeug');for(let i=0;i<30;i++)L.licht(.1);const q=W.dieren[2],h=land.hoogte(q.x,q.z);uit.push(L.zie({p:[q.x+Math.cos(q.a+1.1)*1.1,h+.45,q.z+Math.sin(q.a+1.1)*1.1],k:[q.x,h+.15,q.z],fov:34},.001));}
return uit;