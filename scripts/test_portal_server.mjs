import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
export default http.createServer((req,res)=>{
const u=new URL(req.url,'http://localhost').pathname;
if(u==='/api/conta/status'){res.setHeader('Content-Type','application/json');res.end('{"enabled":false,"google":false}');return}
let f='.'+u;
if(u.endsWith('/'))f+='index.html';else if(!path.extname(f))f+='.html';
if(!/^\.\/(assets|js|img|css|servicos|clima|minha-conta|guias|conteudo|index|favicon|site|sw|offline|apple-touch)/.test(f)||!fs.existsSync(f)){res.writeHead(404);res.end();return}
res.setHeader('Content-Type',({'.js':'application/javascript','.css':'text/css','.html':'text/html','.webmanifest':'application/manifest+json','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'})[path.extname(f)]||'text/plain');
fs.createReadStream(f).pipe(res)
}).listen(8813,'127.0.0.1');
