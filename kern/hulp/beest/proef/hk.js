const {R,B,land,KERN}=L; L.kamp('eik',0); L.leeg(); R.fase='uitvoeren';const W=B.wild,o=[];const f=W.stap;let m=0;W.stap=(...a)=>{const t=performance.now();f(...a);m=Math.max(m,performance.now()-t)};
for(const [z,s] of [[1,3],[4,4],[1,5],[4,3],[2,4]]){R.zaad=z;R.sz=s;m=0;const u=[];for(let i=0;i<30;i++){R.t=.02+i*.004;L.licht(.05)}o.push(s+': dieren '+W.dieren.length+' piek '+m.toFixed(1)+' ms')}console.log('T',o.join(' | '));
let tri=0;W.groep.traverse(q=>{if(q.isMesh&&q.geometry.index)tri=Math.max(tri,q.geometry.index.count/3)});console.log('T driehoeken per dier hoogstens',tri);return [];
