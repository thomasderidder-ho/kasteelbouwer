/* node houd.mjs uit v|m : elke zithouding op de grond van dichtbij, vooraan en opzij */
import { open } from './open.mjs'; const uit = process.argv[2], v = process.argv[3] || 'v', nrs = (process.env.NR || '0,1,2,3,4,8').split(',').map(Number);
const { p, stop, fout } = await open(420, 400, `s=rust&houding=${v}`, 'stap.html'); await p.addStyleTag({ content: '#balk,#kop{display:none!important}' }); await p.waitForFunction(() => ST.Fi.nabij.klaar, null, { timeout: 90000 });
await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
for (const i of nrs) for (const [j, az] of [.7, -.9].entries()) { await p.evaluate(([i, az]) => { Object.assign(ST.C, { x: (i % 5 - 2) * 1.75, z: (i / 5 | 0) * 2.4 - 1.2 + .15, y: .38, az, el: .28, r: 2.3 }); const rd = ST.ren.render; ST.ren.render = () => {}; for (let q = 0; q < 50; q++) ST.beeld(1 / 20); ST.ren.render = rd; ST.beeld(.001); ST.beeld(.001); }, [i, az]); await p.screenshot({ path: `/tmp/${uit}-${j}-${i}.jpg`, type: 'jpeg', quality: 90 }); }
console.log('fouten', fout.length); await stop();
