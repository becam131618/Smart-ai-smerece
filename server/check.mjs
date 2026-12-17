import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { api } from "./api.mjs";
async function request(
  data,
  origin = "http://127.0.0.1:4317",
  generate = async (text) => text + " mới",
  phone,
  authorization,
) {
  const req = Readable.from([Buffer.from(JSON.stringify(data))]);
  Object.assign(req, {
    method: "POST",
    url: "/api/rewrite",
    headers: {
      origin,
      authorization,
      host: "127.0.0.1:4317",
      "content-type": "application/json",
    },
  });
  const res = {
    setHeader() {},
    end(value) {
      this.data = JSON.parse(value);
    },
  };
  await api(generate, phone)(req, res);
  return res;
}
test("Chỉ nhận văn bản từ ứng dụng cục bộ", async () => {
  assert.equal((await request({ body: "Bài" })).data.body, "Bài mới");
  assert.equal(
    (await request({ body: "Bài" }, "https://example.org")).statusCode,
    403,
  );
  assert.equal((await request({ body: "Bài", orders: [] })).statusCode, 400);
  assert.equal((await request({ body: "a".repeat(33000) })).statusCode, 413);
});
test("Chặn phản hồi chứa URL và xử lý mất mô hình", async () => {
  for (const generate of [
    async () => "https://example.org",
    async () => {
      throw Error();
    },
  ])
    assert.equal(
      (await request({ body: "Bài" }, undefined, generate)).statusCode,
      502,
    );
});
test("Điện thoại cần đúng nguồn và mã, kể cả sau proxy", async () => {
  const phone = { host: "pc.test.ts.net", token: "mock" };
  const run = (origin, code) =>
    request({ body: "Thử" }, origin, undefined, phone, code);
  const origin = "https://" + phone.host;
  assert.equal((await run(origin, "Bearer mock")).statusCode, 200);
  for (const url of [
    origin,
    "https://other.test.ts.net",
    "http://127.0.0.1:4317",
  ]) {
    assert.equal((await run(url, "Bearer wrong")).statusCode, 403);
    if (url !== origin)
      assert.equal((await run(url, "Bearer mock")).statusCode, 403);
  }
});
