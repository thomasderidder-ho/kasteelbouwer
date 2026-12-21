import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();await p.setContent('<canvas id=c></canvas>');
console.log(await p.evaluate(()=>{const g=document.getElementById('c').getContext('webgl2');return g?g.getParameter(g.VERSION)+' '+g.getParameter(g.MAX_TEXTURE_SIZE):'none'}));
await b.close();
