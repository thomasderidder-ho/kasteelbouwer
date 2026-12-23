// Kleine lokale server: node ronde/serve.mjs [poort]
import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const D = path.dirname(fileURLToPath(import.meta.url)), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
http.createServer((q, a) => { const p = path.join(D, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!p.startsWith(D) || !fs.existsSync(p)) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': T[path.extname(p)] || 'text/plain' }); fs.createReadStream(p).pipe(a); }).listen(+process.argv[2] || 8160);
