import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { api } from "./api.mjs";
async function request(
  data,
  origin = "http://127.0.0.1:4317",
  generate = async (text) => text + " mới",
) {
  const req = Readable.from([Buffer.from(JSON.stringify(data))]);
  Object.assign(req, {
    method: "POST",
    url: "/api/rewrite",
    headers: {
      origin,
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
  await api(generate)(req, res);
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
