// Lokale server: serveert het project en wijst three.js naar node_modules (geen internet nodig).
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve(process.argv[2] || '.'), port = +process.argv[3] || 8123;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png' };
http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
  let f = u.startsWith('/node_modules/') ? path.join('/home/user/kasteel', u) : path.join(root, u);
  fs.readFile(f, (e, d) => {
    if (e) { r.writeHead(404); r.end('nee'); return; }
    if (f.endsWith('.html')) d = Buffer.from(d.toString().replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\//g, '/node_modules/three/').replace(/<link[^>]*fonts\.googleapis[^>]*>/g, ''));
    r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d);
  });
}).listen(port, () => console.log('server op', port, root));
