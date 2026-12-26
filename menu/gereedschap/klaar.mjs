/* zet de scène klaar voor een kader en geef de modulewaarden terug */
import fs from 'fs';
export async function klaar(p,naam,anders={}){const m=await import('./scene.mjs?'+Date.now());const v={...m[naam],...anders};await p.evaluate(fs.readFileSync('zet.js','utf8'));await p.setViewportSize({width:v.maat[0],height:v.maat[1]});
await p.evaluate(async o=>{await S(o);if(!window.kleed){window.kleed=1;const c=CAM;window.CAM=[c[0],40,.5];loop(20,.5);await S(o);}await rijp(12);loop(9);beeldje(.03);beeldje(.03);window.PR=o.PR;window.LA=o.LA;},{sz:3,wie:m.WIE,hond:m.HOND,PR:m.PRAAT,LA:m.LACH,...v});return m;}
