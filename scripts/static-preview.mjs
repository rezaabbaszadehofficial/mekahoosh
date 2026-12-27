import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const root=path.resolve("dist");
const base="/mekahoosh/";
const port=Number(process.env.PORT||4321);
const types={
  ".html":"text/html; charset=utf-8",
  ".css":"text/css; charset=utf-8",
  ".js":"text/javascript; charset=utf-8",
  ".json":"application/json; charset=utf-8",
  ".svg":"image/svg+xml",
  ".xml":"application/xml; charset=utf-8",
  ".txt":"text/plain; charset=utf-8",
  ".csv":"text/csv; charset=utf-8",
  ".webp":"image/webp",
  ".png":"image/png",
  ".jpg":"image/jpeg",
  ".jpeg":"image/jpeg",
  ".woff2":"font/woff2",
  ".ico":"image/x-icon"
};

const server=http.createServer((req,res)=>{
  let pathname;
  try{pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);}
  catch{res.writeHead(400).end("Bad request");return;}
  if(!pathname.startsWith(base)){res.writeHead(404).end("Not found");return;}
  const relative=pathname.slice(base.length);
  let target=path.resolve(root,relative||"index.html");
  if(target!==root&&!target.startsWith(root+path.sep)){res.writeHead(403).end("Forbidden");return;}
  try{
    if(fs.existsSync(target)&&fs.statSync(target).isDirectory())target=path.join(target,"index.html");
    if(!path.extname(target)&&fs.existsSync(target+".html"))target+=".html";
    if(!fs.existsSync(target)||!fs.statSync(target).isFile()){res.writeHead(404).end("Not found");return;}
    const ext=path.extname(target).toLowerCase();
    res.writeHead(200,{"Content-Type":types[ext]||"application/octet-stream","Cache-Control":"no-store"});
    fs.createReadStream(target).pipe(res);
  }catch{res.writeHead(500).end("Internal server error");}
});
server.listen(port,"127.0.0.1",()=>process.stdout.write(`Static GitHub Pages preview: http://127.0.0.1:${port}${base}\n`));
