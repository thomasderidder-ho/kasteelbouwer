const {R,B,land,KERN}=L; L.kamp('eik',0); L.leeg(); const uit=[],K=B.klein,D=K.dieren,P=KERN.planten.P,S=KERN.planten.S;
R.zaad=7;const Z=await import('./kern/js/jaar1/zeldzaam.js');R.sz=0;for(let z=1;z<60;z++){R.zaad=z;R.sz=0;if(Z.erIs('vlinder',R)&&Z.erIs('bij',R))break}R.t=.3;
let kand=P.filter(p=>/lavendel/.test(S[p.s].naam)&&Math.hypot(p.x-R.kamp.x,p.z-R.kamp.z)<70);console.log('T kand',kand.length,R.zaad);
let gevonden=null;for(const p of kand.slice(0,12)){L.zie({p:[p.x+2,p.y+1.6,p.z+2],k:[p.x,p.y+.4,p.z],fov:34});for(let i=0;i<20;i++)L.licht(.1);if(D.vlinder.length){gevonden=p;break}}
console.log('T',D.vlinder.length,D.bij.length);if(!D.vlinder.length)return [];
const kr=[];KERN.sc.traverse(o=>{if(o.geometry?.attributes?.hk)kr.push(o)});kr.forEach(o=>{Object.defineProperty(o,'visible',{get:()=>false,set(){}})});const q=D.vlinder[0],soort=q.s;const alle=[['#e08a1e',0,1],['#e6e3d4',1,1.08],['#5f7fc4',2,.68],['#c9531c',3,1.05],['#dcc45a',4,1.4]];
for(let i=0;i<5;i++){const s=q.s.slice();s[0]=soort[0].clone().set(alle[i][0]);s[1]=i;s[2]=alle[i][2];q.s=s;q.zit=9;q.vl=0;q.fase0=1.57-0;L.licht(.02);const h=-q.yaw+.9;for(const [d,o] of [[.22,.1]]){q.zit=9;/* open stand afdwingen */Object.defineProperty(q,'open',{get:()=>.22,set(){},configurable:true});uit.push(L.zie({p:[q.x+Math.cos(h)*d*.45,q.y+d,q.z+Math.sin(h)*d*.45],k:[q.x,q.y,q.z],fov:24},.02))}}
Object.defineProperty(q,'open',{get:()=>.95,set(){},configurable:true});uit.push(L.zie({p:[q.x+Math.cos(-q.yaw+1.5)*.3,q.y+.08,q.z+Math.sin(-q.yaw+1.5)*.3],k:[q.x,q.y,q.z],fov:24},.02));
uit.push(L.zie({p:[q.x+1,q.y+.6,q.z+1],k:[q.x,q.y,q.z],fov:28},.02));const b=D.bij[0];if(b){b.zit=9;uit.push(L.zie({p:[b.x+.25,b.y+.18,b.z+.2],k:[b.x,b.y,b.z],fov:24},.02))}return uit;
