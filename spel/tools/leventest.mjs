// Proef van het leven rond de burcht: bewoners, dragers, kijkers, groei na een gelukte proef, en in vrij bouwen.
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.setViewport({ width: 1180, height: 800 });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) console.log('console', m.text()); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const lvl = process.argv[2] || 'o02';
await p.goto(`http://localhost:8125/?level=${lvl}&klok=stap&stil`, { waitUntil: 'load' }); await sleep(2500);
const info = () => p.evaluate(() => ({ mensen: KB.leven.people.map(q => q.job + (q.wacht ? '!' : '')).join(','), dragers: KB.leven.dragers.length, schapen: KB.leven.sheep.length, huizen: KB.leven.mem.huizen, plein: KB.leven.mem.plein, kraam: KB.leven.mem.kraam }));
await p.evaluate(() => KB.step(120)); console.log('start', await info());
await p.screenshot({ path: `/tmp/l-${lvl}-0.png` });
await p.evaluate(() => KB.solve()); await p.evaluate(() => KB.step(90)); console.log('opgelost', await info());
await p.screenshot({ path: `/tmp/l-${lvl}-1.png` });
const r = p.evaluate(() => KB.test()); for (let k = 0; k < 40; k++) await p.evaluate(() => KB.step(30));
console.log('test', await r, await info());
await p.evaluate(() => document.querySelector('.kaart button:last-child')?.click());
await p.evaluate(() => KB.step(200)); await p.screenshot({ path: `/tmp/l-${lvl}-2.png` });
// vrij bouwen: kasteelheer
await p.evaluate(() => { localStorage.clear(); KB.vrij('heer'); }); await p.evaluate(() => KB.step(60)); console.log('heer', await info());
const t0 = Date.now();
await p.evaluate(() => { for (let x = 3; x <= 12; x++) KB.act('optrekken', x, 6); });
console.log('muur dwars, ms', Date.now() - t0, await info());
await p.evaluate(() => KB.act('poort', 7, 6)); console.log('met poort', await info());
await p.evaluate(() => { for (let y = 2; y <= 5; y++) { KB.act('optrekken', 3, y); KB.act('optrekken', 12, y); } });
await p.evaluate(() => KB.step(240)); console.log('meer', await info());
await p.screenshot({ path: `/tmp/l-heer.png` });
console.log('bewaard', await p.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage)[0]) || '{}').vrijGroei));
await b.close();
