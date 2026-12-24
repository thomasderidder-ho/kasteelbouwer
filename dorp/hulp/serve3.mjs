import http from 'http';import fs from 'fs';import path from 'path';
const D='/home/user/kasteelbouwer',T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.webp':'image/webp'};
http.createServer((q,a)=>{const u=decodeURIComponent(new URL(q.url,'http://x').pathname);let p=u.startsWith('/three/')?'/tmp/w/package/build/'+u.slice(7):u==='/proef.html'||u==='/kaal.html'?'/tmp'+u:path.join(D,u);
 const m={'/kern/js/landdata.js':0}; if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){a.writeHead(404);return a.end();}
 a.writeHead(200,{'content-type':T[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(a);}).listen(8162);
