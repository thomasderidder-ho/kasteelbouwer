/* node kring.mjs uit : de kring in de studio op vier tijdstippen */
import { open } from './open.mjs'; const uit = process.argv[2];
const { p, stop, fout } = await open(1000, 560, `s=rust`, 'stap.html'); await p.addStyleTag({ content: '#balk,#kop{display:none!important}' }); await p.waitForFunction(() => ST.Fi.nabij.klaar, null, { timeout: 90000 });
for (let k = 0; k < 4; k++) { await p.evaluate(k => { window.requestAnimationFrame = () => 0; Object.assign(ST.C, { x: -.9, z: 0, y: .45, az: 1.2, el: .3, r: 5.2 }); const rd = ST.ren.render; ST.ren.render = () => {}; for (let q = 0; q < (k ? 180 : 80); q++) ST.beeld(1 / 20); ST.ren.render = rd; ST.beeld(.001); }, k); await p.screenshot({ path: `/tmp/${uit}-${k}.jpg`, type: 'jpeg', quality: 88 }); }
console.log('fouten', fout.length); await stop();
