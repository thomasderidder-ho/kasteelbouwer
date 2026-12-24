const {R,B,land,KERN}=L; L.kamp('eik',0); L.leeg(); L.licht(0); const K=B.klein,D=K.dieren; let n=0,t=0; const dag={uur:19.8,op:5.5,onder:18.5}; const res={};
for(const o of land.OEVER){const x=o.x??o[0],z=o.z??o[1];t++;for(const sz of [0,5]){D.kikker.length=0;KERN.cam.position.set(x+3,land.hoogte(x,z)+3.5,z+4);for(let i=0;i<3;i++)K.kijk({...R,sz},dag,{wind:.2,regen:0});res[sz]=(res[sz]||0)+D.kikker.length}} console.log('oeverpunten',t,'kikkers samen',JSON.stringify(res));
const V=await import('/kern/js/jaar1/klein/vorm.js'); for(const s of ['hagedis','kikker','vlinder','bij','vis'])console.log(s,V[s](1).index.count/3,V[s](.5).index.count/3);
return [];
