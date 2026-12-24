const {R,B,land,KERN,Q}=L; const GT=R.geiten.slice(); L.kamp('eik',0); L.leeg(); R.geiten=GT; const w=R.wie[3]; w.uit=false; const uit=[], log=[];
const k=R.kamp; R.fase='uitvoeren'; R.zicht.fill(1);R.zichtV++; GT.forEach((q,i)=>Object.assign(q,{x:k.x-6+Math.sin(i*1.3)*2.2,z:k.z+5+Math.cos(i*1.3)*2.2,stil:true,nx:null}));
w.x=k.x-4;w.z=k.z+4;w.hoek=0; for(let i=0;i<5;i++)L.licht(.06); await new Promise(r=>setTimeout(r,900));
const doel=[k.x+16,k.z+16]; const foto=(d,h,f)=>{let mx=w.x,mz=w.z;for(const q of GT){mx+=q.x;mz+=q.z} mx/=6;mz/=6; const y=land.hoogte(mx,mz); uit.push(L.zie({p:[mx+d*.75,y+h,mz-d*.66],k:[mx,y+.4,mz],fov:f}))};
/* zoals de regels: herder stapt, geiten op vaste plaats achter hem */
const dt=.1; for(let n=0;n<150;n++){ const dx=doel[0]-w.x,dz=doel[1]-w.z,d=Math.hypot(dx,dz); if(d>.3&&n>15){w.x+=dx/d*1.1*dt;w.z+=dz/d*1.1*dt;w.hoek=Math.atan2(dx,dz);w.stil=false}else w.stil=true;
 GT.forEach((g,i)=>{const X=w.x-1.5-i*.5,Z=w.z+1+(i%2),a=X-g.x,b=Z-g.z,e=Math.hypot(a,b); if(n>15&&e>.6){const s=Math.min(e,1.65*dt);g.x+=a/e*s;g.z+=b/e*s;g.hoek=Math.atan2(a,b);g.stil=false}else g.stil=true});
 L.licht(dt); if([20,40,60,85,110,149].includes(n)){foto(9,3.2,40)} }
console.log('stenen',__Ku?.stenen?.length); return uit;
