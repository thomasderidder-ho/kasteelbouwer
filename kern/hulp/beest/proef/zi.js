/* vanuit het kamp, zoals een speler kijkt: zie je vos en zwijnen? telt beeldpunten door ze even felroze te kleuren is niet nodig: we kijken zelf */
const {R,B,land,KERN}=L; L.kamp('__k',0); L.leeg(); R.fase='uitvoeren'; const W=B.wild,uit=[],k=R.kamp;for(const w of [...R.wie,...R.kinderen,...R.honden])w.uit=true;
const zicht=(b,D,fo)=>{const y=land.hoogte(b.x,b.z),a=Math.atan2(k.z-b.z,k.x-b.x);uit.push(L.zie({p:[b.x+Math.cos(a)*D,y+D*.42,b.z+Math.sin(a)*D],k:[b.x,y+.3,b.z],fov:fo},.001))};
R.zaad=__z;R.sz=5;R.t=.2;for(let i=0;i<8;i++)L.licht(.1);W.stop();const t0=performance.now();let b=W.vos();console.log('T vos ms',(performance.now()-t0).toFixed(1),b&&[b.x|0,b.z|0]);for(let i=0;i<30;i++)L.licht(.1);if(b){zicht(b,16,34);b.plan=[['kijk',9,0]];b.t=0;for(let i=0;i<12;i++)L.licht(.1);zicht(b,6,34)}
R.sz=3;R.t=.1;R.zaad=__z;const J=await 0;for(let i=0;i<10;i++)L.licht(.1);console.log('T plek',JSON.stringify(W.plek),W.geulen.length,k.x|0,k.z|0);for(const w of ['zeug','groot']){W.stop();b=W.zwijnen(w);if(!b){console.log('T geen');continue}for(let i=0;i<30;i++)L.licht(.1);zicht(b,16,34);zicht(b,6,34)}
return uit;
