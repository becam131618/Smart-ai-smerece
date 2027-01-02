import test from "node:test";
import assert from "node:assert/strict";
import { checkMarkets } from "../lib/market-check.ts";

test("Kiểm tra độc lập ba nguồn công khai, chỉ trả liên kết khi đối chiếu được", async () => {
  const inputs = [];
  const rows = await checkMarkets(async query => {
    inputs.push(query);
    if (query.market === "Shopee công khai") throw Error("private");
    if (query.market === "Lazada") return {ok:false,phase:"Tìm kiếm",error:"Truy cập bị từ chối"};
    return {ok:true,code:"TK-37",price:"300000",link:"https://tiki.vn/test-p37.html",size:"64×64",available:false};
  });
  assert.deepEqual(inputs.map(i => i.market),["Shopee công khai","Lazada","Tiki"]);
  assert.ok(inputs.every(i => i.keyword === "tai nghe" && i.ceiling === ""));
  assert.ok(!JSON.stringify(rows).includes("private"));
  assert.equal(rows[1].message,"Tìm kiếm · Truy cập bị từ chối");
  assert.equal(rows[1].link,undefined);
  assert.match(rows[2].message,/TK-37.*300.000.*64×64.*Chưa xác nhận tồn kho/);
  assert.equal(rows[2].link,"https://tiki.vn/test-p37.html");
});
