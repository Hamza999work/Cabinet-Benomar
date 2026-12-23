const http=require('http'),fs=require('fs'),path=require('path');
const root=__dirname,config=JSON.parse(fs.readFileSync(path.join(root,'data','site-config.json'),'utf8').replace(/^\uFEFF/,'')),basePath=`/${String(config.basePath||'').replace(/^\/+|\/+$/g,'')}`.replace(/^\/$/,''),port=Number(process.env.PORT||8765),types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8'};
http.createServer((req,res)=>{
  let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400).end('Bad request');return}
  const underBase=!!basePath&&(pathname===basePath||pathname.startsWith(`${basePath}/`)),prefix=underBase?basePath:'';
  if(underBase)pathname=pathname.slice(basePath.length)||'/';
  const clean=path.posix.normalize(pathname).replace(/^\/+/,''),parts=clean.split('/').filter(Boolean),lang=parts[0];
  if(pathname==='/'){res.writeHead(302,{Location:`${prefix}/fr/`}).end();return}
  if(parts.length>1&&['fr','ar','en'].includes(lang)){res.writeHead(302,{Location:`${prefix}/${lang}/`}).end();return}
  let file=path.resolve(root,clean);if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  if(!file.startsWith(root+path.sep)){res.writeHead(400).end('Bad request');return}
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()){
    if(['fr','ar','en'].includes(lang)){res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});fs.createReadStream(path.join(root,'404.html')).pipe(res);return}
    res.writeHead(302,{Location:`${prefix}/fr/`}).end();return;
  }
  res.writeHead(200,{'Content-Type':types[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-cache'});fs.createReadStream(file).pipe(res);
}).listen(port,'127.0.0.1',()=>console.log(`Cabinet BENOMAR local: http://127.0.0.1:${port}/ (Ctrl+C to stop)`));
