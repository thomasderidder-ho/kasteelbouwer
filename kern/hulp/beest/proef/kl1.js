window.__dicht=true;
const {R,B,land,KERN}=L; L.kamp('eik',1); L.leeg(); B.klein.stap=()=>{}; L.licht(0);
const V=await import('/kern/js/jaar1/klein/vorm.js'), S=await import('/kern/js/jaar1/klein/stof.js'), THREE=await import('three');
const kei=B.klein, uit=[]; const g=new THREE.Mesh(new THREE.PlaneGeometry(.9,.9).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:'#8d8069'})); const z=KERN.zon.position.clone().sub(KERN.zon.target.position), az=Math.atan2(z.x,z.z);
const px=k=>k; let k=[86,88]; const y=land.hoogte(...k)+1.2; g.position.set(k[0],y,k[1]); KERN.sc.add(g);
const N={hagedis:[[-.14,0,[0,0,.6,.7]],[.12,-.1,[1.2,1,.2,.3]]],kikker:[[-.05,.12,[0,0,0,.3]],[.04,.12,[0,0,1,.6]],[.13,.13,[0,1,0,.2]]],vlinder:[[-.05,.22,[0,0,.1,1]],[.03,.22,[0,0,.85,1]],[.11,.22,[0,1,.4,.4]]],bij:[[-.12,.17,[0,0,0,0]],[-.16,.12,[1,1,0,0]]],vis:[[-.14,.25,[0,.3,0,.2]],[-.20,.21,[2,.6,0,.7]]]};
const kl=['#e08a1e','#5f7fc4','#c9531c']; for(const s in N){const T=S.maakTroep(V[s](1),s,6); N[s].forEach(([x,zz,S4],i)=>{T.m.setMatrixAt(i,new THREE.Matrix4().makeRotationY(s==='vis'?.3:.5).setPosition(k[0]+x,y+(s==='vis'?.012:.001),k[1]+zz-.1));T.S.setXYZW(i,...S4);const c=new THREE.Color(kl[i%3]);T.K.setXYZ(i,c.r,c.g,c.b)}); T.m.count=N[s].length;T.m.visible=true;KERN.sc.add(T.m); console.log(s,T.m.geometry.index.count/3)}
const f=(x,zz,d,el,fov=30)=>uit.push(L.zie({p:[k[0]+x+Math.sin(.5)*d*Math.cos(el),y+d*Math.sin(el),k[1]+zz-.1+Math.cos(.5)*d*Math.cos(el)],k:[k[0]+x,y+.008,k[1]+zz-.1],fov},.01));
f(0,0,.6,.9);f(0,0,.6,.9); f(-.12,0,.5,.9,26); f(.04,.12,.34,.4,30); f(.03,.22,.34,.6,30); f(-.16,.2,.34,.6,30); uit.shift(); return uit;
