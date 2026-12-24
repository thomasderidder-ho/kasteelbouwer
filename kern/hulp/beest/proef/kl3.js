const {R,B,land,KERN}=L; L.kamp('eik',0); L.leeg(); L.licht(0); const K=B.klein, D=K.dieren, uit=[]; const w=R.wie[2];
const wat=__wat; let q; const ga=(x,z,n)=>{const y=land.hoogte(x,z);L.zie({p:[x+3,y+3,z+4],k:[x,y,z],fov:34});for(let i=0;i<n;i++)L.licht(.1)};
if(wat==='kikker'){R.sz=5;R.t=.99} const kp=[];if(wat==='kikker')kp.push(...land.OEVER.map(o=>[o.x??o[0],o.z??o[1]]));for(let i=-60;i<60;i+=9)for(let j=-60;j<90;j+=9)if(land.hoogte(i,j)>.5)kp.push([i,j]);
for(const p of kp){ga(...p,2);if(D[wat].length){q=D[wat][0];break}} if(!q)return []; const o={x:q.x,y:q.y,z:q.z}; const a=q.water??0; w.uit=false; 
const cam={p:[o.x+1.2,o.y+1.1,o.z+1],k:[o.x+(wat==='kikker'?Math.cos(a)*.5:0),o.y-.05,o.z-(wat==='kikker'?Math.sin(a)*.5:0)],fov:32}; L.zie(cam,.01); uit.push(L.zie(cam,.01));
Object.assign(w,{x:o.x-Math.cos(a)*2.2,z:o.z+Math.sin(a)*2.2,stil:true}); const n=wat==='kikker'?[.18,.08,.08,.08,.08,.1,.1]:[.1,.1,.1,.12,.12,.12,.15]; for(const d of n){L.licht(d/2);uit.push(L.zie(cam,d/2))} console.log(wat,JSON.stringify([q.act,q.s,q.sprong,q.klaar,q.vlucht?.length,q.plons])); return uit;
