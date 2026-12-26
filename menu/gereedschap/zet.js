window.__warm=.27;
window.BASIS=a=>{let t=Math.max(0,Math.min(1,(a-5)/90));t=t*t*(3-2*t);return .2+.62*t;};window.__oog=.6;
/* in de pagina: zet de scène klaar */
window.S = async (o={})=>{
  const {R,Q}=PROEF, be=PROEF.beeld; const L=await import('/kern/js/jaar1/licht.js');
  if(!window.__st){ window.__T=5; be.teken(R,.01,1); const reken=(s,dt=.05)=>{for(let i=0;i<s/dt;i++)Q.stap(R,dt);R.nieuws.length=0;}; while(R.fase!=='kiezen')reken(1); Q.kiesKamp(R,'eik'); reken(20); window.__st=be.kern.stap; window.__pn=performance.now.bind(performance); window.__klok=__pn(); performance.now=()=>__klok; }
  if(o.sz!=null){R.sz=o.sz;R.nu=o.sz;}
  window.__licht='raad'; L.proefLicht('raad',o.licht||{});
  const V=R.vuur; if(o.vuur){V.x=o.vuur[0];V.z=o.vuur[1];}
  for(const w of [...R.wie,...R.kinderen]){w.uit=true;w.zit=false;w.x=w.z=4000;w.praat=0;w.kijk=null;w.doet=null;w.last=null;w.draagt=false;w.taak=null;w.kring=null;w.avond=false;w.tegen=null;w.praatje=null;w.halt=0;w.deken=null;w.bed=null;w.binnen=false;w.stil=true;}
  R.geiten.forEach((g,i)=>{g.x=g.z=4000;}); R.ezel.x=R.ezel.z=4000; R.honden.forEach(h=>{h.x=h.z=4000});
  const yaw=o.cam[0], rx=Math.cos(yaw), rz=-Math.sin(yaw), dx=-Math.sin(yaw), dz=-Math.cos(yaw); // rechts en diep, gezien door de camera
  const plek=(r,d)=>({x:V.x+rx*r+dx*d,z:V.z+rz*r+dz*d}); window.P=plek;
  window.W={}; for(const q of o.wie){const w=q.k!=null?R.kinderen[q.k]:R.wie[q.i]; Object.assign(w,{uit:false,zit:true,stil:true,...plek(q.r,q.d),houding:q.h,bezig:q.b||null}); const n=q.naar?plek(...q.naar):V; w.hoek=Math.atan2(n.x-w.x,n.z-w.z)+(q.dr||0); W[q.n]=w; w.a0=w.hoek;}
  for(const q of o.wie) if(q.tegen){W[q.n].tegen=W[q.tegen];W[q.n].avond=true;}
  if(o.hond){const h=R.honden[0];Object.assign(h,plek(o.hond[0],o.hond[1]),{stil:true,lig:true,zit:false,hoek:Math.atan2(V.x-h.x,V.z-h.z)+(o.hond[2]||0)});}
  /* de kudde graast verderop in de mist */
  window.VAST=[...(o.geiten||[]).map((q,i)=>[R.geiten[i],q]),...(o.ezel?[[R.ezel,o.ezel]]:[])].map(([g,[r,d,h]])=>{const q=plek(r,d);return [g,{...q,nx:q.x,nz:q.z,dx:0,dz:0,heen:[q.x,q.z],stil:true,hoek:h}];});houVast();
  window.CAM=o.cam; be.meteen=true; return JSON.stringify({V,kamp:R.kamp,hond:Object.keys(R.honden[0])});
};
window.houVast=()=>{for(const [g,q] of window.VAST||[])Object.assign(g,q);};
window.zetCam=()=>{const {R}=PROEF,be=PROEF.beeld,[yaw,afst,el,r=0,d=0,hoog=0]=CAM,kantel=el-BASIS(afst),q=P(r,d);Object.assign(be.K,{x:q.x,z:q.z,dx:q.x,dz:q.z,afst,dafst:afst,yaw,dyaw:yaw,kantel,dkantel:kantel,volg:null,hoog,dhoog:hoog});};
window.beeldje=(dt,echt=true)=>{const {R}=PROEF,be=PROEF.beeld;window.__klok+=dt*1000;zetCam();houVast();be.kern.stap=echt?__st:()=>{};if(echt)be.kern.vuil=true;be.teken(R,dt,__T+=dt);};
window.rijp=async(n=24)=>{const be=PROEF.beeld,o=__klok;for(let k=0;k<n;k++){window.__klok+=3000;beeldje(.04,k%8===0);await new Promise(r=>setTimeout(r,k<8?50:5));}be.meteen=false;beeldje(.02);beeldje(.02);};
window.loop=(s,dt=.05)=>{const be=PROEF.beeld;for(let i=0;i<s/dt;i++)beeldje(dt,false);};

/* het gesprek op tijd u (s) in de lus: praten, naar wie men kijkt (elk met een eigen vertraging) en lachen */
window.spel=(u,PR,LA)=>{const na={carlu:.0,anto:.25,bianca:.7,kind:.5,vannina:1.3,ilaria:.9},werk={vannina:2.2,ilaria:1.8};
 for(const n in W){const w=W[n];w.praat=0;w.kijk=null;w.lacht=0;for(const [s,a,b,t] of PR){if(n===s&&u>a&&u<b)w.praat=1.45;if(n===s&&u>a-.4&&u<b+.7)w.kijk=W[t];else if(n===t&&u>a+.15&&u<b+.6)w.kijk=W[s];else if(n!==s&&u>a+na[n]&&u<b+.2+na[n]*.4&&!(werk[n]&&u>a+na[n]+werk[n]))w.kijk=W[s];}
 for(const [s,a,b] of LA)if(n===s)w.lacht=Math.max(0,Math.min(1,(u-a)/.35,(b-u)/.6));}};

/* enkel een venster tekenen [x0,y0,x1,y1] in beeldpunten van boven links: mensen en vuur bewegen snel en krijgen elk beeld; de rest (blad, gras, mist) enkel elk derde beeld (film.py vult aan) */
window.raam=null;{const ren=PROEF.beeld.kern.ren,teken=ren.render.bind(ren),zet=ren.setRenderTarget.bind(ren);
ren.render=(s,c)=>{const t=ren.getRenderTarget(),cv=ren.domElement;if(!window.raam||(t&&(t.width===t.height))){if(!window.raam&&t?.__r){t.scissor.set(0,0,t.width,t.height);t.scissorTest=false;t.__r=0;zet(t);}if(!t)ren.setScissorTest(false);return teken(s,c);}
 const b=t?t.width:cv.width,h=t?t.height:cv.height,k=b/cv.width,m=16,[x0,y0,x1,y1]=window.raam,x=Math.max(0,Math.floor((x0-m)*k)),y=Math.max(0,Math.floor(h-(y1+m)*k)),w=Math.min(b-x,Math.ceil((x1-x0+2*m)*k)),q=Math.min(h-y,Math.ceil((y1-y0+2*m)*k));
 if(t){t.scissor.set(x,y,w,q);t.scissorTest=true;t.__r=1;zet(t);}else{const p=ren.getPixelRatio();ren.setScissor(x/p,y/p,w/p,q/p);ren.setScissorTest(true);}teken(s,c);};}
window.uit=(r,q=.95)=>{const cv=document.querySelector('canvas');if(!r)return cv.toDataURL('image/jpeg',q);const c=window.__uit??=document.createElement('canvas');c.width=r[2]-r[0];c.height=r[3]-r[1];c.getContext('2d').drawImage(cv,-r[0],-r[1]);return c.toDataURL('image/jpeg',q);};
