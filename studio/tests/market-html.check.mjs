import test from "node:test";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { scriptBlocks, checkStructure, maxBytes } from "../lib/market-html.ts";
import { listings, readHtml } from "../lib/public-listings.ts";
import { discover } from "../lib/discovery.ts";

const page = (text) =>
  new Response(text, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
const query = { market: "Shopee công khai", keyword: "tai nghe", ceiling: "" };
const product = {
  "@type": "Product",
  name: "Tai nghe",
  url: "https://shopee.vn/product/12/34",
  image: "https://down-vn.img.susercontent.com/test",
  offers: { priceCurrency: "VND", price: 200000 },
};
const block = (data) =>
  '<script type="application/ld+json">' + JSON.stringify(data) + "</script>";

test("Giới hạn trước và sau giải nén, kể cả khi kích thước khai báo nhỏ", async () => {
  const small = new Response("x", {
    headers: { "content-length": String(maxBytes + 1) },
  });
  await assert.rejects(
    readHtml(() => Promise.resolve(small)),
    /tooLarge/,
  );
  const compressed = gzipSync(Buffer.alloc(maxBytes + 1, 32));
  const stream = new Response(compressed).body.pipeThrough(
    new DecompressionStream("gzip"),
  );
  await assert.rejects(
    readHtml(
      async () =>
        new Response(stream, {
          headers: {
            "content-length": String(compressed.length),
            "content-type": "text/html",
          },
        }),
    ),
    /tooLarge/,
  );
  assert.equal(scriptBlocks(" ".repeat(maxBytes)).length, 0);
  assert.throws(() => scriptBlocks(" ".repeat(maxBytes + 1)), /tooLarge/);
});

test("Giới hạn sự kiện HTML, độ sâu JSON và trường, bỏ qua ký tự trong chuỗi", () => {
  assert.doesNotThrow(() => scriptBlocks("<div>".repeat(128)));
  for (const s of [
    "<div>".repeat(129),
    "<br>".repeat(50001),
    "<script></script>".repeat(513),
    "<div " + "a='1' ".repeat(129) + ">",
  ])
    assert.throws(() => scriptBlocks(s), /tooLarge/);
  assert.doesNotThrow(() =>
    checkStructure(JSON.stringify({ name: '"[]\\,'.repeat(256) })),
  );
  assert.throws(
    () => checkStructure("[".repeat(97) + "]".repeat(97)),
    /tooLarge/,
  );
  assert.throws(
    () => checkStructure(JSON.stringify(Array(150002).fill(0))),
    /tooLarge/,
  );
});

test("Không chấp nhận MIME khác, trang trống, luồng ngắt hoặc chuyển hướng", async () => {
  for (const type of [
    "application/json",
    "image/png",
    "application/javascript",
  ]) {
    await assert.rejects(
      discover(
        query,
        "",
        async () =>
          new Response(block(product), { headers: { "content-type": type } }),
      ),
      /invalidSource/,
    );
  }
  await assert.rejects(
    discover(query, "", async () => page("")),
    /noStructuredData/,
  );
  await assert.rejects(
    discover(query, "", async () =>
      page(
        new ReadableStream({
          start(c) {
            c.error(new Error("interrupted"));
          },
        }),
      ),
    ),
    /interrupted/,
  );
  await assert.rejects(
    discover(query, "", async () => new Response(null, { status: 302 })),
    /redirected/,
  );
});

test("Bỏ khối sai, không chạy script, loại bản trùng và giữ dữ liệu hợp lệ", async () => {
  const html =
    '<script>throw Error("không chạy")</script><script type="application/ld+json">{</script>' +
    block([product, product, { ...product, name: null }]);
  const result = await discover(query, "", async () => page(html));
  assert.deepEqual(
    result.items.map((i) => [i.code, i.name, i.price, i.link]),
    [["SH-12-34", "Tai nghe", "200000", product.url]],
  );
  assert.equal(
    listings(block(Array(101).fill(product)), query.market).length,
    100,
  );
});

test("Tối đa bốn lượt tải HTML, trả lại chỗ sau lỗi", async () => {
  const gate = Promise.withResolvers();
  const pending = Array.from({ length: 4 }, () => readHtml(() => gate.promise));
  await assert.rejects(
    readHtml(() => assert.fail()),
    /limited/,
  );
  gate.reject(Error("offline"));
  for (const result of await Promise.allSettled(pending))
    assert.equal(result.status, "rejected");
  assert.equal(await readHtml(async () => page("<p>OK</p>")), "<p>OK</p>");
});
