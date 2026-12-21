import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.setViewport({ width: 800, height: 600 });
await p.goto('http://localhost:8123/?style=illu', { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 5000));
console.log(await p.evaluate(() => { const w = window.__proef.world; const g = w.water.geometry; return [g.attributes.position.count, w.water.visible, w.water.material.type, w.water.position.y, JSON.stringify([...g.attributes.position.array.slice(0, 12)]), w.water.parent === w.root]; }));
await b.close();
