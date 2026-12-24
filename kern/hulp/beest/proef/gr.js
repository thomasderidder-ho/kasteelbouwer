const {R,B,land,KERN}=L; L.kamp('eik',0); const uit=[],k=R.kamp,y=land.hoogte(k.x,k.z);const c={p:[k.x+14,y+9,k.z+16],k:[k.x,y,k.z],fov:36};R.fase='uitvoeren';
for(const [s,t,n] of __R){R.sz=s;R.t=t;for(let i=0;i<n;i++)L.licht(.1);uit.push(L.zie(c,.001))} return uit;
