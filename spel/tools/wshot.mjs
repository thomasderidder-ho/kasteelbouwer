// Schermafdruk van de wereldproef na het uitbouwen van alle brokken: node tools/wshot.mjs <query> <uit.png> [b] [h]
import puppeteer from 'puppeteer-core';
const [qs, out, w = 1280, h = 800] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport({ width: +w, height: +h });
const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://localhost:8124/?shot=1&' + qs, { waitUntil: 'load' });
await p.waitForFunction(() => window.__view, { timeout: 60000 });
const t0 = Date.now();
const k = await p.evaluate(() => { window.__stop = true; document.getElementById('panel').hidden = true; return window.__settle(400); });
const info = await p.evaluate(() => ({ tris: __view.stats.tris, built: __view.stats.built }));
await p.screenshot({ path: out });
console.log('stappen', k, 'tijd', Date.now() - t0, 'ms', JSON.stringify(info), errs.slice(0, 5).join(' | ') || 'geen fouten');
await b.close();
