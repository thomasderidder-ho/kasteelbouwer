/* node neem.mjs LIG|STA [aantal beelden] : tekent de lus beeld per beeld naar f-<naam>/. In een werkmap naast node_modules/three@0.186.
   Elk derde beeld volledig (0000.jpg), de twee ertussen enkel het raam met mensen en vuur (0001r.jpg); film.py vult de rest aan. Omgeving: DS=1.5 K=vol MIST=1 */
import fs from 'fs'; import { klaar } from './klaar.mjs';
process.env.BRON ??= '/home/user/kasteelbouwer/'; process.env.DS ??= '1.5';
const { open } = await import('./open.mjs'), naam = process.argv[2], HZ = 24;
const { p, stop, fout } = await open(960, 540, 'test&k=' + (process.env.K || 'vol'), 'jaar1.html');
await p.waitForFunction(() => window.PROEF, null, { timeout: 300000 });
await p.addStyleTag({ content: 'body>*:not(canvas){display:none!important}' });
await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
const m = await klaar(p, naam), RAAM = m[naam].raam, N = +process.argv[3] || (m.DUUR + m.OVER) * HZ;
fs.mkdirSync('f-' + naam, { recursive: true });
for (let i = 0; i < N; i++) {
  const r = i % 3 ? RAAM : null;
  const d = await p.evaluate(([u, dt, r]) => { window.raam = r; spel(u % 20, PR, LA); beeldje(dt); return uit(r); }, [i / HZ, 1 / HZ, r]);
  fs.writeFileSync(`f-${naam}/${String(i).padStart(4, '0')}${r ? 'r' : ''}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
  if (i % 24 === 0) console.log(i, N, new Date().toISOString().slice(11, 19));
}
console.log('af', fout.length); await stop();
