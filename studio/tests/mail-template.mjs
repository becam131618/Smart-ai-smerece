import {createServer} from "node:http";
createServer((_,res)=>{
  res.setHeader("Content-Type","text/html");
  res.end('<a href="http://127.0.0.1:3211/storefront?auth=login#token={{ .TokenHash }}">Xác nhận tại Studio</a>');
}).listen(58333,"127.0.0.1");
