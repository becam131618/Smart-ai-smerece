// One lab process. The upstream has no TCP listener.
import http from "node:http";
import https from "node:https";
import {readFileSync} from "node:fs";
import {randomUUID} from "node:crypto";
import next from "next";
import {once} from "node:events";
const dir=process.env.LAB_DIR;
const socketPath=dir+"/web-"+process.env.PHASE;
const host="127.0.0.1:54443", origin="https://"+host;
const proof=randomUUID();
const app=next({dev:false,hostname:"127.0.0.1",port:54443});
await app.prepare();
const handler=app.getRequestHandler();
const upstream=http.createServer((req,res)=>{
  if(req.headers["x-lab-proof"]!==proof) return res.writeHead(403).end();
  delete req.headers["x-lab-proof"];
  return handler(req,res);
});
upstream.listen(socketPath);
await once(upstream,"listening");
https.createServer({key:readFileSync(dir+"/key"),cert:readFileSync(dir+"/cert")},(req,res)=>{
  if(req.headers.host!==host || Object.keys(req.headers).some(k=>/^(forwarded$|x-forwarded-|x-lab-proof)/.test(k)))
    return res.writeHead(400).end();
  if(!["HEAD","GET"].includes(req.method) && req.headers.origin!==origin)
    return res.writeHead(403).end();
  const headers={...req.headers,"x-forwarded-host":host,"x-forwarded-proto":"https","x-forwarded-for":"127.0.0.1","x-lab-proof":proof};
  const proxy=http.request({socketPath,method:req.method,path:req.url,headers},response=>{
    res.writeHead(response.statusCode,{...response.headers,"cache-control":"private, no-store"});
    response.pipe(res);
  });
  proxy.on("error",()=>res.writeHead(502).end());
  req.pipe(proxy);
}).listen(54443,"127.0.0.1");
