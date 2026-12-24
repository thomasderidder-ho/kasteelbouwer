const {R,B,land,KERN}=L; L.kamp('eik',0); L.leeg(); R.sz=5; R.t=.3; L.licht(0); for(const w of [...R.wie,...R.kinderen,...R.honden])w.uit=true; const W=B.wild,uit=[]; const P=KERN.planten.P,S=KERN.planten.S;
let best=null,bs=0;for(let x=-70;x<60;x+=3)for(let z=-50;z<50;z+=3){if(land.hoogte(x,z)<2||land.helling(x,z).s>.25||land.totBeek(x,z)<6)continue;let m=1e9;for(const p of P){if(p.weg||S[p.s].h*p.sy<.35)continue;const d=Math.hypot(p.x-x,p.z-z)-(S[p.s].r||1)*p.sx;if(d<m)m=d}if(m>bs){bs=m;best={x,z}}}
console.log('open',JSON.stringify(best),bs); W.zetPlek(best); const wat=__wat; const b=W.zwijnen(wat); console.log(!!b,W.dieren.length); for(let i=0;i<40;i++)L.licht(.1);
const f=(h,D,o,fo)=>{const y=land.hoogte(b.x,b.z);uit.push(L.zie({p:[b.x+Math.cos(b.a+h)*D,y+o,b.z+Math.sin(b.a+h)*D],k:[b.x-Math.cos(b.a)*.2,y+.35,b.z-Math.sin(b.a)*.2],fov:fo},.01))};
f(1.3,3.2,.9,34);f(.5,3,.8,34);f(1.9,9,6,34); b.vlucht={v:4.6,a:b.a,t:0};for(let i=0;i<9;i++)L.licht(.1);f(1.4,5,1.2,34);return uit;
