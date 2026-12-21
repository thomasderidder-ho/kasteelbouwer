// Schermafdruk van een pagina: node tools/shot.mjs <url> <uit.png> [b] [h] [wachtms] [js-na-laden]
import puppeteer from 'puppeteer-core';
const [url, out, w = 1280, h = 800, wait = 2500, js = ''] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport({ width: +w, height: +h, deviceScaleFactor: 1 });
const errs = []; p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); }); p.on('pageerror', e => errs.push('pageerror: ' + e.message));
await p.goto(url, { waitUntil: 'load' }); await new Promise(r => setTimeout(r, +wait));
if (js) { await p.evaluate(js); await new Promise(r => setTimeout(r, 800)); }
await p.screenshot({ path: out });
console.log(errs.slice(0, 12).join('\n') || 'geen fouten');
await b.close();
