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

import { vault } from "./vault.mjs";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("Bản chung cần mã ghép nối và đúng nguồn", async () => {
  const phone = { host: "pc.test.ts.net", token: "mock" };
  for (const [origin, code] of [
    ["https://pc.test.ts.net", "Bearer wrong"],
    ["https://example.org", "Bearer mock"],
  ])
    assert.equal(
      (
        await request(
          { read: true },
          origin,
          undefined,
          phone,
          code,
          "/api/sync",
        )
      ).statusCode,
      403,
    );
  assert.equal(
    (
      await request(
        { read: true },
        undefined,
        undefined,
        undefined,
        undefined,
        "/api/sync",
      )
    ).statusCode,
    403,
  );
});
test("Chặn ghi đè bản mới, phục hồi phiên bản trước trên ổ đĩa", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "smart-sync-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const call = (input) =>
    vault(dir)(input, (status, result) => ({ status, result }));
  const snapshot = {
    version: 1,
    iv: "A".repeat(16),
    salt: "B".repeat(24),
    box: "C".repeat(24),
  };
  assert.equal(call({ read: true }).result.revision, 0);
  assert.equal(call({ revision: 0, snapshot }).status, 200);
  assert.equal(call({ revision: 0, snapshot }).status, 409);
  assert.equal(call({ revision: 1, snapshot }).status, 200);
  assert.equal(call({ read: true }).result.revision, 2);
  assert.equal(
    JSON.parse(readFileSync(join(dir, "previous.json"), "utf8")).revision,
    1,
  );
  assert.throws(() => call({ revision: 2, snapshot: { products: [] } }));
});
test("Kiểm tra quyền chỉ đọc tối đa một mục, không chuyển từ khóa", async () => {
  const env = { SHOPEE_APP_ID: "123", SHOPEE_APP_SECRET: "only-for-test" };
  const run = (nodes) =>
    shopeeOffers(
      "private",
      env,
      async (_, opts) => {
        const { query } = JSON.parse(opts.body);
        assert.match(query, /limit: 1,/);
        assert.doesNotMatch(query, /keyword|private/);
        return Response.json({ data: { productOfferV2: { nodes } } });
      },
      true,
    );
  assert.deepEqual(await run([]), { nodes: [] });
  assert.deepEqual(await run([{}, {}]), { error: "unavailable" });
});

import { gateway } from "./gateway.mjs";
import { randomBytes } from "node:crypto";

test("Máy chủ Shopee riêng chỉ cho phép đúng giao diện, mã và thao tác đọc", async (t) => {
  const origin = "https://shop.example.org";
  const token = randomBytes(32).toString("base64url");
  assert.throws(() => gateway({ origin, token: "" }));
  assert.throws(() => gateway({ origin: origin + "/app", token }));
  const calls = [];
  const server = gateway(
    { origin, token },
    async (keyword, _env, _send, check) => {
      calls.push({ keyword, check });
      return { nodes: [] };
    },
  );
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  const path = "/api/shopee/offers";
  function read(data, headers = {}, url = path) {
    return fetch(base + url, {
      method: "POST",
      headers: {
        origin,
        authorization: "Bearer " + token,
        "content-type": "application/json",
        ...headers,
      },
      body: JSON.stringify(data),
    });
  }
  const pre = await fetch(base + path, {
    method: "OPTIONS",
    headers: { origin },
  });
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get("access-control-allow-origin"), origin);
  const blocked = await read({ check: true }, { origin: origin + ".invalid" });
  assert.equal(blocked.status, 403);
  assert.equal(blocked.headers.get("access-control-allow-origin"), null);
  assert.equal(
    (
      await read(
        { check: true },
        { authorization: "Bearer " + token.split("").reverse().join("") },
      )
    ).status,
    403,
  );
  for (const url of ["/api/sync", "/api/team", "/api/rewrite", path + "?x=1"])
    assert.equal((await read({ check: true }, {}, url)).status, 404);
  assert.equal((await read({ check: true, keyword: "x" })).status, 400);
  assert.equal((await read({ keyword: "x".repeat(2100) })).status, 413);
  assert.equal(calls.length, 0);
  const ok = await read({ check: true });
  assert.equal(ok.headers.get("cache-control"), "no-store");
  assert.deepEqual(await ok.json(), { nodes: [] });
  assert.equal((await read({ keyword: "tai nghe" })).status, 200);
  assert.deepEqual(calls, [
    { keyword: "", check: true },
    { keyword: "tai nghe", check: false },
  ]);
  for (let i = 4; i < 30; i++)
    assert.equal((await read({ check: true })).status, 200);
  assert.equal((await read({ check: true })).status, 429);
});

test("Đọc đúng một sản phẩm theo hai mã số, bỏ kết quả khác cửa hàng", async () => {
  const { searchRequest } = await import("./shopee.mjs");
  const ids = { shopId: "12", itemId: "34" };
  for (const bad of [
    { ...ids, keyword: "a" },
    { ...ids, shopId: "0" },
    { ...ids, itemId: "9223372036854775808" },
    { ...ids, itemId: "1, limit: 99" },
  ])
    assert.equal(searchRequest.safeParse(bad).success, false);
  const request = searchRequest.parse(ids).keyword;
  const env = { SHOPEE_APP_ID: "123", SHOPEE_APP_SECRET: "test-only" };
  const call = (shopId) =>
    shopeeOffers(request, env, async (_, init) => {
      const { query } = JSON.parse(init.body);
      assert.match(query, /limit: 1,/);
      assert.match(query, /shopId: 12, itemId: 34/);
      assert.ok(!query.includes("keyword"));
      return Response.json({
        data: { productOfferV2: { nodes: [{ shopId, itemId: 34 }] } },
      });
    });
  assert.deepEqual(await call(12), { nodes: [{ shopId: 12, itemId: 34 }] });
  assert.deepEqual(await call(99), { error: "mismatch" });
});
