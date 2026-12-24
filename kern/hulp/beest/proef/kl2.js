/* in het landschap, vanaf de dichtste spelcamera (5 m) en dichterbij */
const {R,B,land,KERN}=L; L.kamp('eik',0); L.leeg(); L.licht(0); const K=B.klein, D=K.dieren, uit=[]; const THREE=await import('three');
B.dag; const ga=(x,z,n=30)=>{const y=land.hoogte(x,z);const v={p:[x+3,y+3,z+4],k:[x,y,z],fov:34};L.zie(v);for(let i=0;i<n;i++)L.licht(.1);return y};
const foto=(q,d,f)=>{uit.push(L.zie({p:[q.x+d*.62,q.y+d*.6,q.z+d*.5],k:[q.x,q.y,q.z],fov:f},.02))};
console.log('dag',JSON.stringify(B.dag),JSON.stringify(B.weer));
const pl=JSON.parse(localStorage.kl||'null')||null; const zoekt=(s,ps)=>{for(const [x,z] of ps){ga(x,z);if(D[s].length)return D[s][0]}return null};
const kp=[];for(let i=-60;i<60;i+=9)for(let j=-60;j<90;j+=9)if(land.hoogte(i,j)>.5)kp.push([i,j]);
const wat=__wat; let q; if(wat==='vis'){ga(92,90,10);const s=K.school;console.log('school',!!s,s&&[s.x,s.z]);if(s){q={x:s.x,y:.05,z:s.z};L.zie({p:[q.x+3,3.2,q.z+3],k:[q.x,0,q.z],fov:34});for(let i=0;i<10;i++)L.licht(.05);foto({x:K.school.x,y:0,z:K.school.z},5,34);foto({x:K.school.x,y:0,z:K.school.z},3,22)}}
else{ const ps=wat==='kikker'?land.OEVER.length?land.OEVER.map(o=>[o.x??o[0],o.z??o[1]]):kp:kp; if(wat==='kikker'){R.sz=5;R.t=.9} let n=0;for(const p of ps){ga(...p,3);if(D[wat].length){q=D[wat][0];break}if(++n>60)break} console.log(wat,!!q,n,D[wat].length,JSON.stringify(q&&[q.x,q.y,q.z])); if(q){for(let i=0;i<12;i++)L.licht(.08);if(q.water!==undefined||1){}foto(q,5,34);foto(q,2.2,20)} }
console.log('getekend',K.aantal); return uit;
