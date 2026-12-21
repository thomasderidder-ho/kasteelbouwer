// Proef van de vrije modi: God vormt het land, kasteelheer bouwt, dorpeling wandelt.
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.setViewport({ width: 1180, height: 800 });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) console.log('console', m.text()); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
await p.goto('http://localhost:8125/', { waitUntil: 'load' }); await sleep(1500);
await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: 'load' }); await sleep(1500);
await p.evaluate(() => [...document.querySelectorAll('.profiel')][2].click()); await sleep(400);
await p.evaluate(() => [...document.querySelectorAll('.profiel')][0].click()); await sleep(4000); // God
const c = await p.evaluate(() => [KB.cell(10, 8), KB.cell(12, 8), KB.cell(13, 9)]);
await p.mouse.move(c[0].x, c[0].y); await p.mouse.down(); for (const k of [1, 2]) { await p.mouse.move(c[k].x, c[k].y, { steps: 6 }); } await p.mouse.up(); await sleep(3000);
console.log('na ophogen', await p.evaluate(() => KB.G.lv.lev[8 * KB.G.lv.W + 12]));
await p.evaluate(() => { document.querySelector('#gSeizoen [data-s=herfst]').click(); document.querySelector('#gRegen').click(); const u = document.querySelector('#gUur'); u.value = .75; u.dispatchEvent(new Event('input')); });
await sleep(2500); await p.screenshot({ path: '/tmp/v-god.png' });
await p.evaluate(() => document.querySelector('#gHeer').click()); await sleep(3000);
await p.evaluate(() => { for (const [x, y] of [[4, 2], [5, 2], [6, 2], [7, 2], [8, 2], [9, 2]]) for (let k = 0; k < 2; k++) KB.act('optrekken', x, y); KB.act('optrekken', 4, 2); });
await sleep(1500); await p.screenshot({ path: '/tmp/v-heer.png' });
await p.evaluate(() => document.querySelector('#wandelknop').click()); await sleep(3500);
await p.keyboard.down('w'); await sleep(1500); await p.keyboard.up('w'); await sleep(500);
await p.screenshot({ path: '/tmp/v-dorp.png' });
console.log('fp', await p.evaluate(() => JSON.stringify(KB.view.fp)));
await b.close();
