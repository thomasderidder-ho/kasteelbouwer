// node gang.mjs uit.jpg "zaai:overzicht" "0,.25,.5,.75,1" [query] [maat] : reeks van een overgang
import {open} from './corsbeeld.mjs'; import {execSync} from 'child_process';
const [,,uit,wat,ts,q='k=midden',m='960x540']=process.argv,[w,h]=m.split('x').map(Number);const {b,p,fout}=await open(w,h,q);await p.addStyleTag({content:'#balk,#kop{display:none!important}'});
const [s,k]=wat.split(':');const T=ts.split(',').map(Number);
console.log(await p.evaluate(([s,k])=>{K.kijk(k,true);K.zetSfeer(s);const a=performance.now();let n=0;while(!K.volgt()){K.bereid(0);n++;}return JSON.stringify({klaarzetten:Math.round(performance.now()-a),stappen:n,prog:K.ren.info.programs.length})},[s,k]));
const F=[];for(const t of T){const i=await p.evaluate(t=>{K.zetT(t);K.vuil=true;let u=performance.now();for(let i=0;i<3;i++)K.stap(u+=40);return [K.ren.info.render.triangles,K.ren.info.render.calls]},t);const f=`/tmp/g-${s}-${k}-${t}.png`;await p.screenshot({path:f});F.push(f);console.log(t,i.join(' '));}
console.log('fouten',fout.length);await b.close();execSync(`python3 -c "
from PIL import Image;import sys
I=[Image.open(f).convert('RGB') for f in sys.argv[2:]];w,h=I[0].size;c=2;W=Image.new('RGB',(w*c,h*((len(I)+c-1)//c)))
for i,x in enumerate(I): W.paste(x,(i%c*w,i//c*h))
W.save(sys.argv[1],quality=88)" ${uit} ${F.join(' ')}`);
