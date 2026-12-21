// Schermafdruk als iPhone (aanraken, 393×852, pixelratio 3→1 voor snelheid): node tools/mshot.mjs <url> <uit> [js]
import puppeteer from 'puppeteer-core';
const [url, out, js = ''] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1');
await p.setViewport({ width: 393, height: 852, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
p.on('pageerror', e => console.log('pageerror', e.message));
await p.goto(url, { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 4500));
if (js) { await p.evaluate(js); await new Promise(r => setTimeout(r, 1500)); }
await p.screenshot({ path: out }); await b.close();
