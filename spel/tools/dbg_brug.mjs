import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.setViewport({ width: 1180, height: 820 });
p.on('pageerror', e => console.log('pageerror', e.message));
await p.goto('http://localhost:8125/?level=o05&kind=oliver&stil', { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 4000));
console.log(await p.evaluate(() => { for (const [op, x, y] of KB.G.meta.solution) if (op !== 'brug') KB.act(op, x, y); const L = KB.G.lv, i = KB.K.idx(L, 5, 3), c = KB.cell(5, 3); const pk = KB.view.pick(c.x, c.y); return JSON.stringify({ c, pk, can: KB.K.can(KB.G.s, 'brug', i), canPk: pk >= 0 ? KB.K.can(KB.G.s, 'brug', pk) : null, terr: L.terrain[i], bz: L.bridgeZone[i], zone: L.zone[i] }); }));
await b.close();
