import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.setViewport({ width: 1180, height: 820 });
p.on('pageerror', e => console.log('pageerror', e.message));
await p.goto('http://localhost:8125/?level=o05&kind=oliver&stil', { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 4000));
console.log(await p.evaluate(() => { const L = KB.G.lv; const out = []; for (const [x, y] of [[5, 3], [4, 3], [6, 3]]) { const c = KB.cell(x, y); out.push([x, y, c, KB.view.pick(c.x, c.y), y * L.W + x]); } return JSON.stringify(out); }));
await b.close();
