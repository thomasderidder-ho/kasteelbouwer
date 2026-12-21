// Lange proef: loopt alles door (nacht, wachten, dragers), zonder fouten? Ook iPhone-formaat.
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.setViewport({ width: 393, height: 852, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
p.on('pageerror', e => console.log('pageerror', e.message));
const sleep = ms => new Promise(r => setTimeout(r, ms));
await p.goto(`http://localhost:8125/?level=o05&klok=stap&stil`, { waitUntil: 'load' }); await sleep(2500);
for (let k = 0; k < 6; k++) { await p.evaluate(() => KB.step(300)); console.log(await p.evaluate(() => KB.leven.people.map(q => `${q.job}${q.wacht ? '!' : ''}@${q.path[Math.round(q.k)] ?? '?'}`).join(' '))); }
await p.screenshot({ path: '/tmp/l-o05.png' });
await p.evaluate(() => KB.solve()); await p.evaluate(() => KB.step(200));
console.log('na oplossing', await p.evaluate(() => KB.leven.people.filter(q => q.wacht).length + ' wachten'));
await p.evaluate(() => { KB.view.nightTarget = 1; KB.step(600); });
console.log('nacht zichtbaar', await p.evaluate(() => KB.leven.people.filter(q => q.f.visible).length + '/' + KB.leven.people.length));
await p.screenshot({ path: '/tmp/l-o05n.png' });
await b.close();
