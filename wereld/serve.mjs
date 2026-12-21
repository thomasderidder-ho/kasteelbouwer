// Testserver: serveert /home/user/wereld, met three.js lokaal in plaats van de CDN.
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = '/home/user/wereld', NM = '/home/user/wtest/node_modules/three';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json' };
http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]); if (u === '/') u = '/index.html';
  let f = u.startsWith('/three/') ? path.join(NM, u.slice(7)) : path.join(ROOT, u);
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  let body = fs.readFileSync(f);
  if (u === '/index.html') body = body.toString().replace('https://cdn.jsdelivr.net/npm/three@0.186.0/build/three.module.js', '/three/build/three.module.js').replace('https://cdn.jsdelivr.net/npm/three@0.186.0/examples/jsm/', '/three/examples/jsm/').replace(/<link[^>]*fonts[^>]*>/g, '');
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(body);
}).listen(8131);
