import test from "node:test";
import assert from "node:assert/strict";
import { checkOllama } from "../lib/ollama-check.ts";

const env = { OLLAMA_MODEL: "local:test" };
const info = () => Response.json({ details:{ family:"test" } });

test("Không phát sinh yêu cầu khi thiếu cấu hình hoặc chọn mô hình đám mây", async () => {
  assert.equal(await checkOllama({},assert.fail),"missing");
  assert.equal(await checkOllama({OLLAMA_MODEL:"qwen:cloud"},assert.fail),"invalid");
});

test("Chặn mô hình từ xa trước khi tạo phản hồi", async () => {
  const calls = [];
  assert.equal(await checkOllama(env,async url => {
    calls.push(url);
    return Response.json({remote_host:"https://example.org",details:{family:"test"}});
  }),"remote");
  assert.deepEqual(calls,["http://127.0.0.1:11434/api/show"]);
});

test("Phân biệt mất kết nối, hết giờ và chưa cài mô hình", async () => {
  assert.equal(await checkOllama(env,async () => {throw new TypeError();}),"offline");
  assert.equal(await checkOllama(env,async () => {throw new DOMException("", "TimeoutError");}),"timeout");
  assert.equal(await checkOllama(env,async () => new Response(null,{status:404})),"absent");
});

test("Chỉ xác nhận khi Ollama tạo được nội dung", async () => {
  for (const response of ["","Có"]) {
    const result = await checkOllama(env,async (url,options) => {
      assert.equal(options.redirect,"error");
      if (url.endsWith("/show")) return info();
      assert.equal(url,"http://127.0.0.1:11434/api/generate");
      assert.equal(JSON.parse(options.body).model,env.OLLAMA_MODEL);
      return Response.json({done:true,response});
    });
    assert.equal(result,response ? "ready" : "failed");
  }
});
