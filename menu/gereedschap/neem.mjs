/* node neem.mjs LIG|STA : tekent de lus beeld per beeld naar f-<naam>/0000.jpg */
import fs from 'fs'; import {klaar} from './klaar.mjs'; process.env.BRON='/home/user/kasteelbouwer/'; const {open}=await import('./open.mjs'); const n=process.argv[2],HZ=24;
const {p,stop,fout}=await open(960,540,'test&k=midden&fijn=1&sober=0','jaar1.html'); await p.waitForFunction(()=>window.PROEF,null,{timeout:300000}); await p.addStyleTag({content:'body>*:not(canvas){display:none!important}'}); await p.evaluate(()=>{window.requestAnimationFrame=()=>0;});
const m=await klaar(p,n); fs.mkdirSync('f-'+n,{recursive:true}); const N=+process.argv[3]||(m.DUUR+m.OVER)*HZ;
for(let i=0;i<N;i++){const d=await p.evaluate(([u,HZ])=>{spel(u%20,PR,LA);beeldje(1/HZ);return document.querySelector('canvas').toDataURL('image/jpeg',.95);},[i/HZ,HZ]);fs.writeFileSync(`f-${n}/${String(i).padStart(4,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64'));if(i%24===0)console.log(i,N);}
console.log('af',fout.length);await stop();
