const {R,B,land,KERN,Q}=L; const GT=R.geiten.slice(); L.kamp('eik',0); L.leeg(); const uit=[]; L.licht(0);
/* zoek een plek met klimstenen */ let best=null; for(let x=-60;x<70&&!best;x+=6)for(let z=-60;z<90;z+=6){ if(land.hoogte(x,z)<.6)continue; __Ku.stap({geiten:GT.map((g,i)=>Object.assign(g,{x:x+Math.sin(i*1.3)*2.2,z:z+Math.cos(i*1.3)*2.2,stil:true,nx:null})),plannen:[],fase:'x'},7,g=>[g.x,g.z]); if(__Ku.stenen.length&&__Ku.stenen.some(s=>s.top>.45)){best=[x,z];break}}
console.log('stenen bij',best,JSON.stringify(__Ku.stenen.map(s=>[s.x.toFixed(1),s.z.toFixed(1),s.top.toFixed(2),s.R.toFixed(2)])));
R.geiten=GT; R.fase='uitvoeren'; R.zicht.fill(1);R.zichtV++; L.licht(.05); await new Promise(r=>setTimeout(r,900));
let q=null,n=0; for(;n<600;n++){L.licht(.1); q=[...__Ku.G.values()].find(q=>q.boven); if(q)break;} console.log('boven na',n); if(!q)return [];
for(let i=0;i<25;i++)L.licht(.1); const y=land.hoogte(q.x,q.z); for(const a of [.3,1.6,2.9,4.4])uit.push(L.zie({p:[q.x+Math.sin(a)*4,y+1.7,q.z+Math.cos(a)*4],k:[q.x,y+.8,q.z],fov:38})); return uit;
