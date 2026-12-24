const {R,B,land,KERN}=L; L.kamp('eik',0); L.leeg(); L.licht(0); const K=B.klein, D=K.dieren, uit=[];
const wat=__wat; const ga=(x,z,n)=>{const y=land.hoogte(x,z);L.zie({p:[x+3,y+3,z+4],k:[x,y,z],fov:34});for(let i=0;i<n;i++)L.licht(.1)};
if(wat==='kikker'){R.sz=5;R.t=.9} const kp=wat==='kikker'?land.OEVER.map(o=>[o.x??o[0],o.z??o[1]]):[];for(let i=-60;i<60;i+=9)for(let j=-60;j<90;j+=9)if(land.hoogte(i,j)>.5)kp.push([i,j]);
let n=0;for(const p of kp){ga(...p,3);if(D[wat].length)break;if(++n>40)break}
for(let i=0;i<8;i++)L.licht(.08);
const V=D[wat].slice(0,3);for(const q of V){for(const h of [.6,2.6]){const d=wat==='kikker'?.8:1;if(wat==='vlinder'){q.zit=9;for(let i=0;i<4;i++)L.licht(.05)}uit.push(L.zie({p:[q.x+Math.cos(-q.yaw+h)*d*.75,q.y+d*.55,q.z+Math.sin(-q.yaw+h)*d*.75],k:[q.x,q.y,q.z],fov:24},.02))}}
console.log(wat,D[wat].length,JSON.stringify(V.map(q=>[q.x,q.y,q.z,land.hoogte(q.x,q.z)])));return uit;
