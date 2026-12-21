import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const shots = JSON.parse(process.argv[2]);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +(process.env.VW||1280), height: +(process.env.VH||800) } });
const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
await p.goto('http://localhost:8131/' + (process.argv[3] || ''), { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, { timeout: 120000 });
await p.evaluate(() => { document.getElementById('panel').hidden = true; });
for (const [name, js] of shots) { await p.evaluate(js); await p.waitForTimeout(1800); const i = await p.evaluate(() => { const x = window.__info(); return x.tris; }); await p.screenshot({ path: `/tmp/${name}.png` }); console.log(name, i); }
console.log(errs.filter(e => !/GPU stall|404/.test(e)).slice(0, 5).join(' | ') || 'geen fouten');
await b.close();
