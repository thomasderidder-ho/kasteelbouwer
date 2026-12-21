// Test met de stapklok: node tools/runtest.mjs <level> [leeg]  → uitslag van KB.test() zonder wachten
import puppeteer from 'puppeteer-core';
const [id = 'o02', leeg] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.setViewport({ width: 1000, height: 700 });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) console.log('console', m.text()); });
await p.goto(`http://localhost:8125/?level=${id}&stil&klok=stap`, { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 3000));
const r = await p.evaluate(async leeg => { if (!leeg) KB.solve(); const pr = KB.test(); let done = null; pr.then(v => done = v); for (let k = 0; k < 4000 && !done; k++) { KB.step(6); await new Promise(r => setTimeout(r, 0)); } return { done, t: KB.clock.t }; }, !!leeg);
console.log(JSON.stringify(r));
await b.close();
