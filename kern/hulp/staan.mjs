/* BRON=/pad/kern/ node staan.mjs uit : aankomen, wachten, praten, vertrekken in de studio; beeldjes HZ per seconde */
import fs from 'fs'; import { open } from './open.mjs'; const uit = process.argv[2], HZ = +(process.env.HZ || 12), T1 = +(process.env.T1 || 13), P = (process.env.C || '.6,.85,0,.1,.1,6.4').split(',').map(Number);
const { p, stop, fout } = await open(+(process.env.W || 1100), +(process.env.H || 480), 's=rust&staan', 'stap.html'); await p.addStyleTag({ content: '#balk,#kop{display:none!important}' }); await p.waitForFunction(() => ST.Fi.nabij.klaar, null, { timeout: 90000 }); fs.rmSync(`/tmp/${uit}`, { recursive: true, force: true }); fs.mkdirSync(`/tmp/${uit}`);
await p.evaluate(P => { window.requestAnimationFrame = () => 0; const [x, y, z, az, el, r] = P; Object.assign(ST.C, { x, y, z, az, el, r }); }, P);
for (let i = 0; i < T1 * HZ; i++) { await p.evaluate(HZ => ST.beeld(1 / HZ), HZ); await p.screenshot({ path: `/tmp/${uit}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 88 }); }
console.log('fouten', fout.length); await stop();
