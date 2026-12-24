/* Welke bronnen en plaatsen liggen per kampplek van jaar 1 aan de overkant van de rivier? Rechte lijn, x = aantal keer over de rivier; oneven = overkant. Leest enkel, verandert niets. */
globalThis.__corsica=true;globalThis.__kust=true;
const L=await import('../kern/js/land.js');const P=await import('/home/user/wt/kern/js/jaar1/plekken.js');
const R=L.RIVIER.map(p=>Array.isArray(p)?p:[p.x,p.z]);
const X=(a,b,c,d)=>{const o=(p,q,r)=>Math.sign((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]));return o(a,b,c)!==o(a,b,d)&&o(c,d,a)!==o(c,d,b)};
const n=(a,b)=>{let k=0;for(let i=1;i<R.length;i++)if(X(a,b,R[i-1],R[i]))k++;return k};
const K={eik:[-22,-20],den:[66,120],kurk:[98,8]};
const G={strand:[86.5,95.5],weide:[44,60],dal:[-46,44],grot:[-54.5,-28],verder:[20,-20],ruine:[122,-36],visser:[100,48.5]};
for(const k in K){const B={...G};for(const[a,v]of Object.entries(P.BRONPLEK[k]))B[a]=Array.isArray(v[0])?v[0]:v;
 console.log('\n'+k,Object.entries(B).map(([a,b])=>`${a} ${Math.round(Math.hypot(b[0]-K[k][0],b[1]-K[k][1]))}m x${n(K[k],b)}`).join(' | '))}
