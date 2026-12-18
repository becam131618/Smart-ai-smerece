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
  path = "/api/rewrite",
) {
  const req = Readable.from([Buffer.from(JSON.stringify(data))]);
  Object.assign(req, {
    method: "POST",
    url: path,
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

import { createHash } from "node:crypto";
import { shopeeOffers } from "./shopee.mjs";

test("Shopee chỉ ký nội dung truy vấn đọc, giữ bí mật ở máy chủ", async () => {
  const secret = "test-only";
  const keyword = 'tai nghe "xanh" }) {';
  let count = 0;
  const result = await shopeeOffers(
    keyword,
    { SHOPEE_APP_ID: "456", SHOPEE_APP_SECRET: secret },
    async (url, init) => {
      count++;
      assert.equal(url, "https://open-api.affiliate.shopee.vn/graphql");
      assert.equal(init.redirect, "error");
      const { query } = JSON.parse(init.body);
      assert.ok(query.includes("productOfferV2("));
      assert.ok(query.includes("keyword: " + JSON.stringify(keyword)));
      assert.ok(!query.includes(secret));
      const [, stamp, hash] = init.headers.authorization.match(
        /^SHA256 Credential=456, Timestamp=(\d+), Signature=([a-f0-9]{64})$/,
      );
      assert.equal(
        hash,
        createHash("sha256")
          .update("456" + stamp + init.body + secret)
          .digest("hex"),
      );
      return Response.json({
        data: {
          productOfferV2: { nodes: [{ shopId: 1, itemId: 2, debug: secret }] },
        },
      });
    },
  );
  assert.equal(count, 1);
  assert.deepEqual(result, { nodes: [{ shopId: 1, itemId: 2 }] });
});

test("Không gọi khi thiếu khóa, không trả lỗi thô từ Shopee", async () => {
  let calls = 0;
  const send = async () => {
    calls++;
    return Response.json({
      errors: [{ message: "PRIVATE", extensions: { code: 10035 } }],
    });
  };
  assert.deepEqual(await shopeeOffers("", {}, send), {
    error: "not_configured",
  });
  assert.equal(calls, 0);
  const env = { SHOPEE_APP_ID: "456", SHOPEE_APP_SECRET: "test-only" };
  assert.deepEqual(await shopeeOffers("", env, send), { error: "denied" });
  assert.equal(calls, 1);
  assert.deepEqual(
    await shopeeOffers(
      "",
      env,
      async () => new Response(null, { status: 429 }),
    ),
    { error: "limited" },
  );
});

test("Điểm đọc Shopee kiểm tra nguồn, mã và giới hạn đầu vào", async () => {
  const phone = { host: "demo.test.ts.net", token: "pair" };
  const local = "http://127.0.0.1:4317";
  let calls = 0;
  async function search(input, origin = local, mobile = false, authorization) {
    const req = Readable.from([Buffer.from(JSON.stringify(input))]);
    Object.assign(req, {
      method: "POST",
      url: "/api/shopee/offers",
      headers: {
        origin,
        host: "127.0.0.1:4317",
        authorization,
        "content-type": "application/json",
      },
    });
    const res = {
      setHeader() {},
      end(v) {
        this.payload = JSON.parse(v);
      },
    };
    await api(undefined, mobile ? phone : undefined, async (keyword) => {
      calls++;
      return { nodes: [{ productName: keyword }] };
    })(req, res);
    return res;
  }
  assert.equal((await search({ keyword: "", secret: "X" })).statusCode, 400);
  assert.equal((await search({ keyword: "x".repeat(141) })).statusCode, 400);
  assert.equal(
    (await search({ keyword: "" }, "https://example.org")).statusCode,
    403,
  );
  const origin = "https://" + phone.host;
  assert.equal(
    (await search({ keyword: "" }, origin, true, "Bearer wrong")).statusCode,
    403,
  );
  assert.equal(calls, 0);
  assert.equal(
    (await search({ keyword: "" }, origin, true, "Bearer pair")).statusCode,
    200,
  );
  assert.deepEqual((await search({ keyword: "Quạt" })).payload.nodes, [
    { productName: "Quạt" },
  ]);
  assert.equal(calls, 2);
});
test("Trợ lý nhóm kiểm tra mã trước khi chuyển tới mô hình", async () => {
  const phone = { host: "pc.test.ts.net", token: "mock" };
  let count = 0;
  const run = (code) =>
    request(
      { body: "Đánh giá" },
      "https://pc.test.ts.net",
      async (text, team) => {
        count++;
        assert.equal(team, true);
        return text + " xong";
      },
      phone,
      code,
      "/api/team",
    );
  assert.equal((await run("Bearer wrong")).statusCode, 403);
  assert.equal(count, 0);
  assert.equal((await run("Bearer mock")).data.body, "Đánh giá xong");
  assert.equal(count, 1);
});
